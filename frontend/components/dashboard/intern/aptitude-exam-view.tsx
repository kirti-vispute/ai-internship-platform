"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Clock, Eraser, Flag, LayoutGrid } from "lucide-react";
import { AptitudeExamInsights } from "@/components/dashboard/intern/aptitude-exam-insights";
import { AppIcon } from "@/components/icons/app-icon";
import { APTITUDE_SECTIONS } from "@/lib/data/aptitude-tests";
import type { AptitudeExamSession } from "@/lib/aptitude-progress";
import { saveExamSession } from "@/lib/aptitude-progress";
import {
  formatDuration,
  getQuestionsForSection,
  getSectionMeta,
  MARKS,
  NEGATIVE_MARKS,
  type AptitudeSectionKey
} from "@/lib/aptitude-test-engine";
import type { AptitudeQuestion, AptitudeTestSet } from "@/lib/data/aptitude-tests";
import { useAptitudeProctor } from "@/lib/use-aptitude-proctor";
import { cn } from "@/lib/utils";

const SECTION_ORDER: AptitudeSectionKey[] = ["quantitative", "logical", "verbal", "dataInterpretation"];
const LOW_TIME_SECONDS = 300;

type SubmitOptions = {
  autoSubmitted?: boolean;
  fullscreenExit?: boolean;
};

type Props = {
  test: AptitudeTestSet;
  initialSession?: AptitudeExamSession | null;
  fullscreenMode?: boolean;
  examEnabled?: boolean;
  onSubmit: (
    answers: Record<string, number | null>,
    timeSpentSeconds: number,
    sectionTimeSpent: Record<AptitudeSectionKey, number>,
    options?: SubmitOptions
  ) => void;
  onSessionPersist?: (session: AptitudeExamSession) => void;
};

function defaultSectionRemaining(test: AptitudeTestSet) {
  return Object.fromEntries(
    APTITUDE_SECTIONS.map((s) => [s.key, test.sectionTimeMinutes[s.key] * 60])
  ) as Record<AptitudeSectionKey, number>;
}

function defaultSectionSpent() {
  return Object.fromEntries(SECTION_ORDER.map((k) => [k, 0])) as Record<AptitudeSectionKey, number>;
}

function buildFlatQuestions(test: AptitudeTestSet): AptitudeQuestion[] {
  return SECTION_ORDER.flatMap((section) => getQuestionsForSection(test, section));
}

function globalIndexFromSession(test: AptitudeTestSet, section: AptitudeSectionKey, localIndex: number): number {
  let offset = 0;
  for (const key of SECTION_ORDER) {
    if (key === section) return offset + localIndex;
    offset += getQuestionsForSection(test, key).length;
  }
  return 0;
}

function SummaryStat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-[var(--ds-border)] px-3 py-3">
      <dd className={cn("text-2xl font-semibold tabular-nums", warn ? "text-[var(--ds-warning)]" : "text-[var(--ds-text)]")}>
        {value}
      </dd>
      <dt className="mt-0.5 text-xs text-[var(--ds-muted)]">{label}</dt>
    </div>
  );
}

export function AptitudeExamView({
  test,
  initialSession,
  fullscreenMode = false,
  examEnabled = true,
  onSubmit,
  onSessionPersist
}: Props) {
  const examRootRef = useRef<HTMLDivElement>(null);
  const flatQuestions = useMemo(() => buildFlatQuestions(test), [test]);
  const totalQuestions = flatQuestions.length;

  const [answers, setAnswers] = useState<Record<string, number | null>>(() => initialSession?.answers ?? {});
  const [globalQuestionIndex, setGlobalQuestionIndex] = useState(() =>
    initialSession ? globalIndexFromSession(test, initialSession.currentSection, initialSession.currentIndex) : 0
  );
  const [markedIds, setMarkedIds] = useState<Set<string>>(() => new Set(initialSession?.markedQuestionIds ?? []));
  const [remainingSeconds, setRemainingSeconds] = useState(
    () => initialSession?.remainingSeconds ?? test.durationMinutes * 60
  );
  const [sectionSpent, setSectionSpent] = useState<Record<AptitudeSectionKey, number>>(
    () => initialSession?.sectionTimeSpentSeconds ?? defaultSectionSpent()
  );
  const [sectionRemaining, setSectionRemaining] = useState<Record<AptitudeSectionKey, number>>(
    () => initialSession?.sectionRemainingSeconds ?? defaultSectionRemaining(test)
  );
  const [submitted, setSubmitted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const answersRef = useRef(answers);
  const sectionSpentRef = useRef(sectionSpent);
  const globalIndexRef = useRef(globalQuestionIndex);
  const submittedRef = useRef(false);
  const onSubmitRef = useRef(onSubmit);
  const remainingSecondsRef = useRef(remainingSeconds);
  const lastTickRef = useRef(0);

  // Mirror state into refs so the timer, key handler and submit callback always read the latest values.
  useEffect(() => {
    remainingSecondsRef.current = remainingSeconds;
    answersRef.current = answers;
    sectionSpentRef.current = sectionSpent;
    globalIndexRef.current = globalQuestionIndex;
    onSubmitRef.current = onSubmit;
  });

  const { proctorLog, proctorRef } = useAptitudeProctor({
    enabled: !submitted && examEnabled,
    examRootRef,
    initialLog: initialSession?.proctorLog
  });

  const currentQuestion = flatQuestions[globalQuestionIndex];
  const currentSection = currentQuestion?.section ?? "quantitative";

  const answeredCount = flatQuestions.filter((q) => answers[q.id] != null).length;
  const markedCount = flatQuestions.filter((q) => markedIds.has(q.id)).length;

  const persistSession = useCallback(() => {
    const log = proctorRef.current;
    const section = flatQuestions[globalQuestionIndex]?.section ?? "quantitative";
    const localIndex = getQuestionsForSection(test, section).findIndex(
      (q) => q.id === flatQuestions[globalQuestionIndex]?.id
    );
    const session: AptitudeExamSession = {
      testActive: !submittedRef.current,
      fullscreenMode: initialSession?.fullscreenMode ?? true,
      isFullscreenLocked: initialSession?.isFullscreenLocked ?? true,
      testId: test.id,
      attemptNumber: initialSession?.attemptNumber ?? 1,
      startTime: initialSession?.startTime ?? new Date().toISOString(),
      fullscreenEnteredAt: initialSession?.fullscreenEnteredAt,
      answers: answersRef.current,
      currentSection: section,
      currentIndex: Math.max(0, localIndex),
      sectionStartedAt: initialSession?.sectionStartedAt ?? new Date().toISOString(),
      remainingSeconds,
      sectionRemainingSeconds: sectionRemaining,
      sectionTimeSpentSeconds: sectionSpentRef.current,
      unlockedSections: SECTION_ORDER,
      tabSwitchCount: log.tabSwitchCount,
      focusLossEvents: log.focusLossEvents,
      proctorLog: log,
      markedQuestionIds: Array.from(markedIds)
    };
    saveExamSession(session);
    onSessionPersist?.(session);
  }, [
    flatQuestions,
    globalQuestionIndex,
    initialSession,
    markedIds,
    onSessionPersist,
    proctorRef,
    remainingSeconds,
    sectionRemaining,
    test
  ]);

  useEffect(() => {
    persistSession();
  }, [persistSession, proctorLog, answers]);

  const finalizeSubmit = useCallback(
    (autoSubmitted = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitted(true);
      const spent = Math.max(1, test.durationMinutes * 60 - remainingSecondsRef.current);
      onSubmitRef.current(answersRef.current, spent, sectionSpentRef.current, { autoSubmitted });
    },
    [test.durationMinutes]
  );

  // Clock is wall-clock based: throttled background intervals cannot stretch the exam.
  useEffect(() => {
    if (submitted || !examEnabled) return;
    lastTickRef.current = Date.now();

    const timer = window.setInterval(() => {
      const delta = Math.floor((Date.now() - lastTickRef.current) / 1000);
      if (delta < 1) return;
      lastTickRef.current += delta * 1000;
      const section = flatQuestions[globalIndexRef.current]?.section ?? "quantitative";

      setRemainingSeconds((seconds) => Math.max(0, seconds - delta));
      setSectionRemaining((prev) => ({ ...prev, [section]: Math.max(0, prev[section] - delta) }));
      setSectionSpent((prev) => ({ ...prev, [section]: prev[section] + delta }));
    }, 250);

    return () => window.clearInterval(timer);
  }, [examEnabled, flatQuestions, submitted]);

  useEffect(() => {
    if (remainingSeconds <= 0) finalizeSubmit(true);
  }, [finalizeSubmit, remainingSeconds]);

  const locked = submitted || !examEnabled;

  const goTo = useCallback(
    (index: number) => setGlobalQuestionIndex(Math.min(totalQuestions - 1, Math.max(0, index))),
    [totalQuestions]
  );

  const selectOption = useCallback(
    (optionIndex: number) => {
      if (!currentQuestion || locked) return;
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));
    },
    [currentQuestion, locked]
  );

  const toggleMark = useCallback(() => {
    if (!currentQuestion || locked) return;
    setMarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestion.id)) next.delete(currentQuestion.id);
      else next.add(currentQuestion.id);
      return next;
    });
  }, [currentQuestion, locked]);

  const clearAnswer = useCallback(() => {
    if (!currentQuestion || locked) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: null }));
  }, [currentQuestion, locked]);

  useEffect(() => {
    if (locked || confirmOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;

      const key = event.key.toLowerCase();
      const optionIndex = "abcd".indexOf(key) >= 0 ? "abcd".indexOf(key) : "1234".indexOf(key);

      if (optionIndex >= 0 && currentQuestion && optionIndex < currentQuestion.options.length) selectOption(optionIndex);
      else if (key === "arrowright") goTo(globalQuestionIndex + 1);
      else if (key === "arrowleft") goTo(globalQuestionIndex - 1);
      else if (key === "m") toggleMark();
      else if (key === "backspace" || key === "delete") clearAnswer();
      else return;
      event.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clearAnswer, confirmOpen, currentQuestion, globalQuestionIndex, goTo, locked, selectOption, toggleMark]);

  if (!currentQuestion) return null;

  const sectionMeta = getSectionMeta(currentSection);
  const isMarked = markedIds.has(currentQuestion.id);
  const isLastQuestion = globalQuestionIndex >= totalQuestions - 1;
  const marks = currentQuestion.marks ?? MARKS[currentQuestion.difficulty];
  const penalty = NEGATIVE_MARKS[currentQuestion.difficulty];
  const lowTime = remainingSeconds < LOW_TIME_SECONDS;
  const sectionAllowed = Object.fromEntries(
    SECTION_ORDER.map((key) => [key, test.sectionTimeMinutes[key] * 60])
  ) as Record<AptitudeSectionKey, number>;

  return (
    <div
      ref={examRootRef}
      className={cn(
        "ds-test-ui relative flex flex-col overflow-hidden bg-[var(--ds-card)] lg:flex-row",
        fullscreenMode
          ? "h-full min-h-0"
          : "h-[min(680px,calc(100dvh-14rem))] min-h-[480px] rounded-xl border border-[var(--ds-border)]"
      )}
    >
      {!examEnabled ? (
        <div
          role="alert"
          className="absolute inset-0 z-20 flex items-center justify-center bg-[color:color-mix(in_srgb,var(--ds-card)_90%,transparent)]"
        >
          <p className="text-sm font-medium text-[var(--ds-text-secondary)]">Fullscreen required to continue</p>
        </div>
      ) : null}

      {confirmOpen ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[color:color-mix(in_srgb,var(--ds-bg)_78%,transparent)] p-4 backdrop-blur-sm">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="aptitude-submit-title"
            aria-describedby="aptitude-submit-desc"
            className="w-full max-w-md rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-6 shadow-xl"
          >
            <h2 id="aptitude-submit-title" className="text-lg font-semibold text-[var(--ds-text)]">
              Submit this test?
            </h2>
            <p id="aptitude-submit-desc" className="mt-1 text-sm text-[var(--ds-muted)]">
              Answers are final once submitted. {formatDuration(remainingSeconds)} still on the clock.
            </p>
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
              <SummaryStat label="Answered" value={answeredCount} />
              <SummaryStat label="Unanswered" value={totalQuestions - answeredCount} warn={answeredCount < totalQuestions} />
              <SummaryStat label="Marked" value={markedCount} />
            </dl>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-[var(--ds-border)] px-4 py-2 text-sm font-medium text-[var(--ds-text-secondary)] transition hover:bg-[var(--ds-surface-hover)]"
              >
                Keep working
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  finalizeSubmit(false);
                }}
                className="rounded-lg bg-[var(--ds-primary)] px-4 py-2 text-sm font-semibold text-[var(--ds-on-primary)] transition hover:brightness-110"
              >
                Submit test
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <span role="status" aria-live="polite" className="sr-only">
        {lowTime ? "Less than 5 minutes remaining." : ""}
      </span>

      <div
        aria-hidden={!examEnabled || confirmOpen}
        inert={!examEnabled || confirmOpen ? true : undefined}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        <header className="shrink-0 border-b border-[var(--ds-border)] bg-[var(--ds-card)] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--ds-text)]">{sectionMeta.label}</p>
              <p className="text-xs text-[var(--ds-muted)]">
                Question {globalQuestionIndex + 1} of {totalQuestions}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div
                role="timer"
                aria-label="Time remaining"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold tabular-nums",
                  lowTime
                    ? "bg-[var(--ds-danger-bg)] text-[var(--ds-danger)]"
                    : "bg-[var(--ds-surface-hover)] text-[var(--ds-text-secondary)]"
                )}
              >
                <AppIcon icon={Clock} size="xs" className={lowTime ? "!text-[var(--ds-danger)]" : undefined} />
                {formatDuration(remainingSeconds)}
              </div>
              <button
                type="button"
                onClick={() => setPaletteOpen((open) => !open)}
                aria-expanded={paletteOpen}
                aria-controls="aptitude-exam-palette"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ds-border)] px-3 py-2 text-sm font-semibold text-[var(--ds-text-secondary)] lg:hidden"
              >
                <AppIcon icon={LayoutGrid} size="xs" />
                Palette
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={locked}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ds-text)] px-3.5 py-2 text-sm font-semibold text-[var(--ds-bg)] transition hover:opacity-90 disabled:opacity-50"
              >
                <AppIcon icon={Flag} size="xs" className="!text-[var(--ds-bg)]" />
                Submit
              </button>
            </div>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--ds-surface-hover)]"
            role="progressbar"
            aria-label="Questions answered"
            aria-valuemin={0}
            aria-valuemax={totalQuestions}
            aria-valuenow={answeredCount}
          >
            <div
              className="h-full rounded-full bg-[var(--ds-primary)] transition-all duration-300"
              style={{ width: `${totalQuestions ? (answeredCount / totalQuestions) * 100 : 0}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-[var(--ds-muted)]">
            <span className="shrink-0">
              {answeredCount} of {totalQuestions} answered
            </span>
            <span className="truncate">
              {proctorLog.tabSwitchCount > 0
                ? `${proctorLog.tabSwitchCount} tab switch${proctorLog.tabSwitchCount === 1 ? "" : "es"} logged · `
                : ""}
              {fullscreenMode ? (
                <>
                  Fullscreen locked<span className="hidden sm:inline"> · Esc exits and auto-submits</span>
                </>
              ) : null}
            </span>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <article className="mx-auto max-w-3xl">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded bg-[var(--ds-surface-hover)] px-2 py-0.5 uppercase text-[var(--ds-text-secondary)]">
                {currentQuestion.difficulty}
              </span>
              <span className="tabular-nums text-[var(--ds-muted)]">
                +{marks} correct · −{penalty} wrong
              </span>
              {isMarked ? <span className="text-[var(--ds-warning)]">Marked for review</span> : null}
            </div>
            <p id="aptitude-question-text" className="text-xl font-semibold leading-relaxed text-[var(--ds-text)]">
              {currentQuestion.question}
            </p>
            <div className="mt-5 space-y-2.5" role="radiogroup" aria-labelledby="aptitude-question-text">
              {currentQuestion.options.map((option, idx) => {
                const selected = answers[currentQuestion.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => selectOption(idx)}
                    disabled={locked}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left text-base transition-all",
                      selected
                        ? "border-[var(--ds-primary)] bg-[rgba(var(--ds-primary-rgb),0.1)] shadow-sm"
                        : "border-[var(--ds-border)] hover:-translate-y-px hover:border-[color:color-mix(in_srgb,var(--ds-primary)_50%,transparent)] hover:bg-[var(--ds-surface-hover)]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors",
                        selected
                          ? "border-[var(--ds-primary)] bg-[var(--ds-primary)] text-[var(--ds-on-primary)]"
                          : "border-[var(--ds-border-strong)] text-[var(--ds-text-secondary)]"
                      )}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-[var(--ds-text)]">{option}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-5 hidden text-xs text-[var(--ds-muted)] sm:block">
              Keys: A–D or 1–4 select · ← → move · M mark · Backspace clear
            </p>
          </article>
        </div>

        <footer className="shrink-0 border-t border-[var(--ds-border)] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={globalQuestionIndex <= 0 || locked}
                onClick={() => goTo(globalQuestionIndex - 1)}
                className="rounded-lg border border-[var(--ds-border)] px-3 py-2 text-sm font-medium text-[var(--ds-text-secondary)] transition hover:bg-[var(--ds-surface-hover)] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={() => (isLastQuestion ? setConfirmOpen(true) : goTo(globalQuestionIndex + 1))}
                className="rounded-lg bg-[var(--ds-primary)] px-4 py-2 text-sm font-semibold text-[var(--ds-on-primary)] transition hover:brightness-110 disabled:opacity-40"
              >
                {isLastQuestion ? "Review & submit" : "Next"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleMark}
                disabled={locked}
                aria-pressed={isMarked}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium",
                  isMarked
                    ? "bg-[var(--ds-warning-bg)] text-[var(--ds-warning)]"
                    : "text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-hover)]"
                )}
              >
                <AppIcon icon={Bookmark} size="xs" className={isMarked ? "!text-[var(--ds-warning)]" : undefined} />
                {isMarked ? "Marked" : "Mark for review"}
              </button>
              <button
                type="button"
                onClick={clearAnswer}
                disabled={locked || answers[currentQuestion.id] == null}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-hover)] disabled:opacity-40"
              >
                <AppIcon icon={Eraser} size="xs" />
                Clear
              </button>
            </div>
          </div>
        </footer>
      </div>

      <aside
        id="aptitude-exam-palette"
        aria-hidden={!examEnabled || confirmOpen}
        inert={!examEnabled || confirmOpen ? true : undefined}
        className={cn(
          "shrink-0 overflow-y-auto border-t border-[var(--ds-border)] p-4 max-lg:max-h-[45vh] lg:w-64 lg:border-l lg:border-t-0",
          !paletteOpen && "max-lg:hidden"
        )}
      >
        <AptitudeExamInsights
          questions={flatQuestions}
          answers={answers}
          markedIds={markedIds}
          currentIndex={globalQuestionIndex}
          sectionSpent={sectionSpent}
          sectionAllowedSeconds={sectionAllowed}
          onJump={goTo}
        />
      </aside>
    </div>
  );
}
