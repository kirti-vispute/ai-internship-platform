"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Maximize2 } from "lucide-react";
import { AptitudeExamView } from "@/components/dashboard/intern/aptitude-exam-view";
import { AptitudeResultView } from "@/components/dashboard/intern/aptitude-result-view";
import { AptitudeTestNav, AptitudeTestNavDropdown } from "@/components/dashboard/intern/aptitude-test-nav";
import { AptitudeProgressChart } from "@/components/dashboard/intern/aptitude-progress-chart";
import { AppIcon } from "@/components/icons/app-icon";
import { Button } from "@/components/ui/button";
import {
  exitElementFullscreen,
  isFullscreenActive,
  onFullscreenChange,
  requestElementFullscreen
} from "@/lib/aptitude-fullscreen";
import { computeCheatingReport } from "@/lib/aptitude-proctor";
import { getTestMeta } from "@/lib/data/aptitude-test-meta";
import {
  buildProgressData,
  canStartAttempt,
  clearExamSession,
  clearPendingAutoSubmit,
  createExamSession,
  getAptitudeHistory,
  getAttemptCount,
  MAX_ATTEMPTS_PER_TEST,
  loadExamSession,
  loadPendingAutoSubmit,
  saveAptitudeResult,
  saveExamSession,
  savePendingAutoSubmit,
  type AptitudeExamSession,
  type PendingAutoSubmit
} from "@/lib/aptitude-progress";
import { loadTestSetQuestions } from "@/lib/aptitude-test-loader";
import { APTITUDE_TEST_META } from "@/lib/data/aptitude-test-meta";
import { recordAptitudeLearning } from "@/lib/ai-platform/learning-memory";
import {
  MARKS,
  NEGATIVE_MARKS,
  submitTest,
  type AptitudeSectionKey,
  type AptitudeTestResult
} from "@/lib/aptitude-test-engine";
import type { AptitudeTestSet } from "@/lib/data/aptitude-tests";
import { cn } from "@/lib/utils";

type View = "idle" | "entering_fullscreen" | "exam" | "result";

// An embedded or locked-down browser can leave the fullscreen request pending forever.
const FULLSCREEN_TIMEOUT_MS = 10_000;

const EXAM_RULES = [
  "Fullscreen is required. Leaving it auto-submits and uses the attempt.",
  "Jump to any question from the palette and mark ones to revisit.",
  "Unanswered questions score zero; wrong answers lose marks.",
  "Section times are a pacing guide. The overall clock ends the test."
];

function IdlePanel() {
  const questionsPerSet = APTITUDE_TEST_META[0]?.questionCount ?? 40;
  const facts = [
    { value: APTITUDE_TEST_META.length, label: "Practice sets" },
    { value: questionsPerSet, label: "Questions each" },
    { value: 4, label: "Timed sections" },
    { value: MAX_ATTEMPTS_PER_TEST, label: "Attempts per set" }
  ];
  const difficulties = Object.keys(MARKS) as Array<keyof typeof MARKS>;
  return (
    <div className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-6 sm:p-8">
      <p className="text-xl font-bold tracking-tight text-[var(--ds-text)]">Pick a set and start practising</p>
      <p className="mt-2 max-w-lg text-sm text-[var(--ds-muted)]">
        Quantitative, Logical, Verbal and Data Interpretation in one sitting, with a full answer review and mentor
        notes after every attempt.
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] px-3 py-3">
            <dd className="text-2xl font-bold tabular-nums text-[var(--ds-text)]">{fact.value}</dd>
            <dt className="mt-0.5 text-xs text-[var(--ds-muted)]">{fact.label}</dt>
          </div>
        ))}
      </dl>
      <div className="mt-6 grid gap-6 border-t border-[var(--ds-border)] pt-6 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--ds-text)]">Marking</h3>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--ds-muted)]">
                <th className="pb-1 font-medium">Difficulty</th>
                <th className="pb-1 font-medium">Correct</th>
                <th className="pb-1 font-medium">Wrong</th>
              </tr>
            </thead>
            <tbody className="tabular-nums text-[var(--ds-text-secondary)]">
              {difficulties.map((difficulty) => (
                <tr key={difficulty} className="border-t border-[var(--ds-border)]">
                  <td className="py-1.5">{difficulty}</td>
                  <td className="py-1.5 text-[var(--ds-success)]">+{MARKS[difficulty]}</td>
                  <td className="py-1.5 text-[var(--ds-danger)]">−{NEGATIVE_MARKS[difficulty]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[var(--ds-text)]">Before you begin</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-[var(--ds-text-secondary)]">
            {EXAM_RULES.map((rule) => (
              <li key={rule} className="flex gap-2">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--ds-muted)]" />
                {rule}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function markFullscreenExit(session: AptitudeExamSession): AptitudeExamSession {
  const exitAt = new Date().toISOString();
  return {
    ...session,
    testActive: false,
    isFullscreenLocked: false,
    proctorLog: {
      ...session.proctorLog,
      fullscreenExit: true,
      fullscreenExitAt: exitAt
    }
  };
}

export function MockAptitudeHub() {
  const [view, setView] = useState<View>("idle");
  const [selectedTestSet, setSelectedTestSet] = useState<number | null>(null);
  const [activeTest, setActiveTest] = useState<AptitudeTestSet | null>(null);
  const [result, setResult] = useState<AptitudeTestResult | null>(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [examSession, setExamSession] = useState<AptitudeExamSession | null>(null);
  const [review, setReview] = useState<{ test: AptitudeTestSet; answers: Record<string, number | null> } | null>(null);
  const [blockMessage, setBlockMessage] = useState<string | null>(null);
  const [fullscreenActive, setFullscreenActive] = useState(false);

  const fullscreenRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef(view);
  const activeTestRef = useRef(activeTest);
  const submittingRef = useRef(false);
  const sessionRef = useRef<AptitudeExamSession | null>(null);
  const examStartedRef = useRef(false);
  const intentionalFullscreenExitRef = useRef(false);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    activeTestRef.current = activeTest;
  }, [activeTest]);

  const refreshHistory = useCallback(() => {
    setHistoryVersion((v) => v + 1);
  }, []);

  const finalizeResult = useCallback(
    (
      test: AptitudeTestSet,
      answers: Record<string, number | null>,
      timeSpentSeconds: number,
      sectionTimeSpent: Record<AptitudeSectionKey, number>,
      session: AptitudeExamSession | PendingAutoSubmit,
      options?: { autoSubmitted?: boolean; fullscreenExit?: boolean }
    ) => {
      if (submittingRef.current) return null;
      submittingRef.current = true;

      const fullscreenExit = options?.fullscreenExit ?? session.proctorLog.fullscreenExit ?? false;
      const cheatingReport = computeCheatingReport(session.proctorLog, { fullscreenExit });
      const evaluated = submitTest(test, answers, timeSpentSeconds, sectionTimeSpent);
      evaluated.attemptNumber = session.attemptNumber;
      evaluated.cheatingReport = cheatingReport;
      evaluated.autoSubmitted = options?.autoSubmitted ?? false;

      recordAptitudeLearning(evaluated, evaluated.prioritizedConcepts);
      saveAptitudeResult(evaluated, {
        attemptNumber: session.attemptNumber,
        cheatingReport,
        autoSubmitted: options?.autoSubmitted,
        dedupeKey: `${session.testId}:${session.startTime}:${session.attemptNumber}`
      });

      intentionalFullscreenExitRef.current = true;
      void exitElementFullscreen();

      examStartedRef.current = false;
      sessionRef.current = null;
      setActiveTest(null);
      setExamSession(null);
      setReview({ test, answers });
      setFullscreenActive(false);
      setResult(evaluated);
      setView("result");
      refreshHistory();
      submittingRef.current = false;
      return evaluated;
    },
    [refreshHistory]
  );

  const submitFromStoredSession = useCallback(
    async (
      session: AptitudeExamSession | PendingAutoSubmit,
      options?: { autoSubmitted?: boolean; fullscreenExit?: boolean }
    ) => {
      const test = await loadTestSetQuestions(session.testId);
      if (!test) return;
      const shouldMarkFullscreenExit = options?.fullscreenExit ?? ("trigger" in session && session.trigger === "fullscreen_exit");
      const payload = shouldMarkFullscreenExit ? markFullscreenExit(session) : session;
      const timeSpent = Math.max(1, test.durationMinutes * 60 - payload.remainingSeconds);
      finalizeResult(
        test,
        payload.answers,
        timeSpent,
        payload.sectionTimeSpentSeconds,
        payload,
        {
          autoSubmitted: options?.autoSubmitted ?? true,
          fullscreenExit: shouldMarkFullscreenExit
        }
      );
    },
    [finalizeResult]
  );

  const handleFullscreenExitSubmit = useCallback(async () => {
    if (submittingRef.current || intentionalFullscreenExitRef.current) return;
    if (viewRef.current !== "exam" || !examStartedRef.current) return;

    const session = sessionRef.current ?? loadExamSession();
    if (!session?.testActive) return;

    const marked = markFullscreenExit(session);
    sessionRef.current = marked;
    saveExamSession(marked);

    const test = activeTestRef.current ?? (await loadTestSetQuestions(marked.testId));
    if (!test) return;

    const timeSpent = Math.max(1, test.durationMinutes * 60 - marked.remainingSeconds);
    finalizeResult(test, marked.answers, timeSpent, marked.sectionTimeSpentSeconds, marked, {
      autoSubmitted: true,
      fullscreenExit: true
    });
  }, [finalizeResult]);

  const autoSubmitActiveExam = useCallback((trigger: PendingAutoSubmit["trigger"]) => {
    if (viewRef.current !== "exam" || submittingRef.current || !examStartedRef.current) return;
    const session = sessionRef.current ?? loadExamSession();
    if (!session?.testActive) return;

    if (trigger === "fullscreen_exit") {
      void handleFullscreenExitSubmit();
      return;
    }

    savePendingAutoSubmit(session, trigger);
  }, [handleFullscreenExitSubmit]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const pending = loadPendingAutoSubmit();
      const activeSession = loadExamSession();

      if (pending || activeSession?.testActive) {
        const payload = pending ?? {
          ...activeSession!,
          trigger: "refresh" as const,
          savedAt: new Date().toISOString()
        };

        clearPendingAutoSubmit();
        clearExamSession();

        if (!cancelled) {
          setSelectedTestSet(payload.testId);
          setBlockMessage("Previous exam session was recovered and auto-submitted.");
          await submitFromStoredSession(payload, {
            autoSubmitted: true,
            fullscreenExit: payload.trigger === "fullscreen_exit"
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [submitFromStoredSession]);

  useEffect(() => {
    return onFullscreenChange(() => {
      const active = isFullscreenActive();
      setFullscreenActive(active);

      if (!active && viewRef.current === "exam" && examStartedRef.current && !intentionalFullscreenExitRef.current) {
        void handleFullscreenExitSubmit();
      }
    });
  }, [handleFullscreenExitSubmit]);

  useEffect(() => {
    if (view !== "entering_fullscreen" || !selectedTestSet) return;

    let cancelled = false;

    (async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const element = fullscreenRef.current;
      if (!element || cancelled) return;

      const granted = await Promise.race([
        requestElementFullscreen(element),
        new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), FULLSCREEN_TIMEOUT_MS))
      ]);
      if (cancelled) {
        if (granted) void exitElementFullscreen();
        return;
      }

      if (!granted) {
        setView("idle");
        setSelectedTestSet(null);
        setBlockMessage("Fullscreen required to begin the exam");
        return;
      }

      const meta = getTestMeta(selectedTestSet);
      if (!meta) {
        setView("idle");
        return;
      }

      const test = await loadTestSetQuestions(selectedTestSet);
      if (!test || cancelled) {
        setView("idle");
        setBlockMessage("Unable to load exam. Fullscreen required to begin the exam");
        await exitElementFullscreen();
        return;
      }

      clearExamSession();
      const session = createExamSession(selectedTestSet, meta, getAttemptCount(selectedTestSet) + 1);
      saveExamSession(session);
      sessionRef.current = session;
      examStartedRef.current = true;
      intentionalFullscreenExitRef.current = false;

      setExamSession(session);
      setActiveTest(test);
      setFullscreenActive(true);
      setView("exam");
    })();

    return () => {
      cancelled = true;
    };
  }, [view, selectedTestSet]);

  useEffect(() => {
    if (view !== "exam") return;

    history.pushState({ aptitudeExam: true }, "", window.location.href);
    const onPopState = () => {
      history.pushState({ aptitudeExam: true }, "", window.location.href);
      void handleFullscreenExitSubmit();
    };

    const onBeforeUnload = () => autoSubmitActiveExam("unload");
    const onPageHide = () => autoSubmitActiveExam("unload");

    window.addEventListener("popstate", onPopState);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
      if (viewRef.current === "exam" && examStartedRef.current) {
        void handleFullscreenExitSubmit();
      }
    };
  }, [view, autoSubmitActiveExam, handleFullscreenExitSubmit]);

  const progressData = useMemo(() => {
    void historyVersion;
    return buildProgressData(getAptitudeHistory());
  }, [historyVersion, result]);

  const startTest = useCallback(
    (testId: number) => {
      if (!canStartAttempt(testId)) {
        const meta = getTestMeta(testId);
        setBlockMessage(`All 3 attempts used for ${meta?.title ?? `Set ${testId}`}.`);
        return;
      }

      if (loadExamSession()?.testActive) {
        setBlockMessage("An exam is already in progress. Finish it before starting a new attempt.");
        return;
      }

      setBlockMessage(null);
      setResult(null);
      setReview(null);
      setSelectedTestSet(testId);
      setView("entering_fullscreen");
    },
    []
  );

  const handleSessionPersist = useCallback((session: AptitudeExamSession) => {
    sessionRef.current = session;
  }, []);

  const handleSubmit = (
    answers: Record<string, number | null>,
    timeSpentSeconds: number,
    sectionTimeSpent: Record<AptitudeSectionKey, number>,
    options?: { autoSubmitted?: boolean; fullscreenExit?: boolean }
  ) => {
    if (!activeTest) return;
    const session = sessionRef.current ?? loadExamSession();
    if (!session) return;
    intentionalFullscreenExitRef.current = true;
    finalizeResult(activeTest, answers, timeSpentSeconds, sectionTimeSpent, session, options);
  };

  const navProps = {
    activeTestId: view === "exam" || view === "result" ? selectedTestSet : null,
    inExam: view === "exam" || view === "entering_fullscreen",
    onStart: startTest,
    canStart: canStartAttempt
  };

  const showDashboard = view === "idle" || view === "result";

  return (
    <>
      {showDashboard ? (
        <div className="ds-test-ui space-y-6">
          {blockMessage ? (
            <p role="alert" className="rounded-lg border border-[color:color-mix(in_srgb,var(--ds-warning)_40%,transparent)] bg-[var(--ds-warning-bg)] px-3 py-2 text-sm text-[var(--ds-warning)]">
              {blockMessage}
            </p>
          ) : null}

          <AptitudeTestNavDropdown {...navProps} />

          <div
            className={cn(
              "grid grid-cols-1 gap-4",
              "lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6"
            )}
          >
            <aside className="hidden lg:block">
              <div className="sticky top-4 max-h-[calc(100dvh-10rem)] overflow-y-auto pr-1">
                <AptitudeTestNav {...navProps} />
              </div>
            </aside>

            <main className="min-w-0">
              {view === "result" && result ? (
                <AptitudeResultView
                  result={result}
                  review={review}
                  onBack={() => {
                    setView("idle");
                    setResult(null);
                    setReview(null);
                    setSelectedTestSet(null);
                  }}
                  onRetake={() => {
                    if (selectedTestSet && canStartAttempt(selectedTestSet)) startTest(selectedTestSet);
                    else if (selectedTestSet) {
                      setBlockMessage("All 3 attempts used for this set.");
                    }
                  }}
                  canRetake={selectedTestSet ? canStartAttempt(selectedTestSet) : false}
                />
              ) : (
                <IdlePanel />
              )}
            </main>

          </div>

          {view === "idle" && progressData.length > 0 ? <AptitudeProgressChart data={progressData} /> : null}
        </div>
      ) : null}

      {(view === "entering_fullscreen" || view === "exam") &&
        createPortal(
          <div
            ref={fullscreenRef}
            className="ds-test-ui fixed inset-0 z-[200] flex flex-col bg-[var(--ds-bg)]"
            role="dialog"
            aria-modal="true"
            aria-label="Fullscreen aptitude exam"
          >
            {view === "entering_fullscreen" ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <AppIcon icon={Maximize2} size="lg" className="text-[var(--ds-primary-text)]" />
                <p className="text-lg font-semibold text-[var(--ds-text)]">Entering fullscreen exam mode</p>
                <p className="max-w-md text-sm text-[var(--ds-muted)]">
                  Allow fullscreen in your browser to begin. Questions load only after fullscreen is active.
                </p>
                <AppIcon icon={Loader2} size="md" className="animate-spin text-[var(--ds-muted)]" />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setView("idle");
                    setSelectedTestSet(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            ) : activeTest && examSession ? (
              <div className="min-h-0 flex-1">
                <AptitudeExamView
                  key={`exam-${activeTest.id}-${examSession.startTime}`}
                  test={activeTest}
                  initialSession={examSession}
                  fullscreenMode
                  examEnabled={fullscreenActive}
                  onSubmit={handleSubmit}
                  onSessionPersist={handleSessionPersist}
                />
              </div>
            ) : null}
          </div>,
          document.body
        )}
    </>
  );
}
