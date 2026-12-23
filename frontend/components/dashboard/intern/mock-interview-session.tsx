"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Mic, MicOff, Volume2 } from "lucide-react";
import { CameraTile, GAZE_STATE_UI, GazeMap } from "@/components/dashboard/intern/mock-interview-camera";
import { QuestionTags, useRevealTop } from "@/components/dashboard/intern/mock-interview-parts";
import { AppIcon } from "@/components/icons/app-icon";
import { Button } from "@/components/ui/button";
import type { GazeFrame, GazeReport, GazeSession, LiveGaze } from "@/lib/gaze-proctor";
import type { InterviewQuestion } from "@/lib/data/mock-interview-questions";
import { analyzeAnswer, type AnsweredQuestion } from "@/lib/mock-interview-engine";
import { useSpeechTranscription, type SpeechSegment } from "@/lib/use-speech-transcription";
import { cn } from "@/lib/utils";

const WARN_AFTER_MS = 1500;
const GOOD_ANSWER_WORDS = 80; // mirrors the length credit in analyzeAnswer
const UI_INTERVAL_MS = 200; // React re-renders at 5 Hz even though frames arrive at about 15 Hz

const WARNINGS = {
  away: "Look back at the screen.",
  "no-face": "Your face is not visible. Move back into the camera view.",
  multiple: "More than one face is in the camera view.",
  on: ""
} as const;

const mmss = (totalSeconds: number) => `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;

type Props = {
  questions: InterviewQuestion[];
  /** Null when the candidate chose to practise without the camera. */
  session: GazeSession | null;
  stream: MediaStream | null;
  registerSink: (sink: ((frame: GazeFrame) => void) | null) => void;
  onFinish: (answered: AnsweredQuestion[], gaze: GazeReport | null) => void;
};

export function MockInterviewSession({ questions, session, stream, registerSink, onFinish }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));
  const [seconds, setSeconds] = useState<number[]>(() => questions.map(() => 0));
  const [interim, setInterim] = useState("");
  const [micOn, setMicOn] = useState(false);
  const [readAloud, setReadAloud] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [questionStart, setQuestionStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [live, setLive] = useState<LiveGaze | null>(null);
  const [totals, setTotals] = useState<{ events: number; pct: number | null }>({
    events: 0,
    pct: null
  });

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const speechSupported = typeof window !== "undefined" && "speechSynthesis" in window;
  const topRef = useRevealTop(index);
  const hasAnswers = answers.some((text) => text.trim());

  // Answers live only in memory, so a refresh or closed tab would lose them.
  useEffect(() => {
    if (!hasAnswers) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasAnswers]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!session) return;
    let lastUi = 0;
    registerSink((frame) => {
      const next = session.push(frame);
      if (frame.t - lastUi < UI_INTERVAL_MS) return;
      lastUi = frame.t;
      setLive(next);
      const snapshot = session.snapshot();
      setTotals({ events: snapshot.awayEvents, pct: snapshot.eyeContactPct });
    });
    return () => registerSink(null);
  }, [session, registerSink]);

  const speak = useCallback(() => {
    if (!("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(question.prompt);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    // The mic pauses while the question is read, so it is never typed into the answer.
    // A cancelled utterance can report its end late, hence the check for the current one.
    utterance.onstart = () => {
      setSpeaking(true);
      setInterim("");
    };
    utterance.onend = utterance.onerror = () => {
      if (utteranceRef.current === utterance) setSpeaking(false);
    };
    utteranceRef.current = utterance;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [question.prompt]);

  useEffect(() => {
    if (!readAloud) return;
    speak();
    return () => window.speechSynthesis?.cancel();
  }, [readAloud, speak]);

  const handleSegment = useCallback(
    (segment: SpeechSegment) => {
      if (!segment.final) return setInterim(segment.text);
      setInterim("");
      setAnswers((prev) => prev.map((text, i) => (i === index ? `${text}${text && !/\s$/.test(text) ? " " : ""}${segment.text}` : text)));
    },
    [index]
  );
  const { state: micState } = useSpeechTranscription({
    enabled: micOn && !speaking,
    onSegment: handleSegment,
    resetKey: index
  });

  const spentOnCurrent = Math.max(0, Math.round((now - questionStart) / 1000));

  const goNext = () => {
    session?.setSegment(index + 1, performance.now());
    setSeconds((prev) => prev.map((value, i) => (i === index ? value + spentOnCurrent : value)));
    setInterim("");
    setQuestionStart(Date.now());
    setIndex(index + 1);
  };

  // 15 questions is long: ending early reports only the questions already reached, not blanks scored as zero.
  const finish = (reached = questions.length) => {
    window.speechSynthesis?.cancel();
    const spent = Math.round((Date.now() - questionStart) / 1000);
    const answered = questions.slice(0, reached).map((item, i) => ({
      question: item,
      answer: answers[i].trim(),
      seconds: seconds[i] + (i === index ? spent : 0),
      analysis: analyzeAnswer(item, answers[i])
    }));
    onFinish(answered, session ? session.finish(performance.now()) : null);
  };

  const gazeState = live?.state ?? "on";
  const warning = live && gazeState !== "on" && live.sinceMs >= WARN_AFTER_MS ? WARNINGS[gazeState] : "";

  const words = answers[index].trim() ? answers[index].trim().split(/\s+/).length : 0;
  const reached = index + (words > 0 ? 1 : 0);

  return (
    <div ref={topRef} className="grid scroll-mt-24 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <div>
        {session ? (
          <div role="status" aria-live="polite" className="sticky top-3 z-20 h-0">
            {warning ? (
              <p className="rounded-xl border border-[var(--ds-warning)] bg-[color-mix(in_srgb,var(--ds-warning)_16%,var(--ds-card))] px-4 py-2.5 text-sm font-semibold text-[var(--ds-text)] shadow-lg">
                {warning}
              </p>
            ) : (
              <span className="sr-only">{GAZE_STATE_UI[gazeState].label}</span>
            )}
          </div>
        ) : null}
        <section className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 sm:p-6" aria-label="Interview question">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <QuestionTags type={question.type} role={question.role} />
            <p
              role="timer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ds-surface)] px-3 py-1 text-sm tabular-nums text-[var(--ds-muted)]"
            >
              <AppIcon icon={Clock} size="xs" />
              {mmss(spentOnCurrent)}
            </p>
          </div>

          <p className="mt-5 text-sm font-medium text-[var(--ds-muted)]">
            Question {index + 1} of {questions.length}
          </p>
          <div className="mt-2 flex gap-1.5" aria-hidden>
            {questions.map((item, i) => (
              <span
                key={item.id}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors",
                  i < index
                    ? "bg-[var(--ds-primary)]"
                    : i === index
                      ? "bg-[var(--ds-primary)] ring-2 ring-[color-mix(in_srgb,var(--ds-primary)_30%,transparent)]"
                      : "bg-[var(--ds-border)]"
                )}
              />
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-[color-mix(in_srgb,var(--ds-primary)_18%,var(--ds-border))] bg-[color-mix(in_srgb,var(--ds-primary)_6%,var(--ds-card))] p-4 sm:p-5">
            <h2 className="text-xl font-bold leading-snug tracking-tight text-[var(--ds-text)] sm:text-2xl">{question.prompt}</h2>
            {speechSupported ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button type="button" size="sm" variant="secondary" onClick={speak}>
                  <AppIcon icon={Volume2} size="sm" /> Replay question
                </Button>
                <label className="flex items-center gap-2 text-sm text-[var(--ds-muted)]">
                  <input type="checkbox" checked={readAloud} onChange={(event) => setReadAloud(event.target.checked)} />
                  Read questions aloud
                </label>
              </div>
            ) : null}
          </div>

          <label htmlFor="mock-interview-answer" className="mt-5 block text-sm font-semibold text-[var(--ds-text)]">
            Your answer
          </label>
          <textarea
            id="mock-interview-answer"
            value={answers[index]}
            onChange={(event) => setAnswers((prev) => prev.map((text, i) => (i === index ? event.target.value : text)))}
            rows={8}
            placeholder="Speak with the microphone, or type here."
            className="mt-2 w-full resize-y rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus-ring,rgba(var(--ds-primary-rgb),0.45))]"
          />
          {interim ? <p className="mt-1 text-sm italic text-[var(--ds-muted)]">{interim}</p> : null}
          <div className="mt-2 flex items-center gap-3 text-xs text-[var(--ds-muted)]">
            <span className="tabular-nums">
              {words} word{words === 1 ? "" : "s"}
            </span>
            <span className="h-1 w-24 overflow-hidden rounded-full bg-[var(--ds-border)]" aria-hidden>
              <span
                className="block h-full rounded-full bg-[var(--ds-primary)] transition-[width]"
                style={{
                  width: `${Math.min(100, (words / GOOD_ANSWER_WORDS) * 100)}%`
                }}
              />
            </span>
            <span>about {GOOD_ANSWER_WORDS} makes a full answer</span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                size="sm"
                variant={micOn ? "primary" : "secondary"}
                aria-pressed={micOn}
                disabled={micState === "unsupported"}
                onClick={() => setMicOn((on) => !on)}
              >
                <AppIcon icon={micOn ? MicOff : Mic} size="sm" className={micOn ? "!text-current" : undefined} />
                {micOn ? "Stop listening" : "Answer by voice"}
              </Button>
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ds-muted)]" aria-live="polite">
                {micState === "listening" ? (
                  <span aria-hidden className="h-2 w-2 rounded-full bg-[var(--ds-danger)] motion-safe:animate-pulse" />
                ) : null}
                {micState === "unsupported"
                  ? "Voice input is not supported in this browser. Type your answer."
                  : micState === "denied"
                    ? "Microphone blocked. Allow it in the address bar, or type."
                    : micState === "error"
                      ? "Voice input hit a problem. You can keep typing."
                      : micState === "listening"
                        ? "Listening…"
                        : micOn && speaking
                          ? "Paused while the question is read…"
                          : ""}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isLast ? null : (
                <Button type="button" variant="ghost" disabled={reached === 0} onClick={() => finish(reached)}>
                  End and see report
                </Button>
              )}
              <Button type="button" onClick={isLast ? () => finish() : goNext}>
                {isLast ? "Finish interview" : "Next question"}
              </Button>
            </div>
          </div>
        </section>
      </div>

      <aside
        className="space-y-3 rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-4 lg:sticky lg:top-4"
        aria-label="Eye tracking"
      >
        <h3 className="text-sm font-semibold text-[var(--ds-text)]">Eye tracking</h3>
        {session ? (
          <>
            <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-1">
              <CameraTile stream={stream} state={gazeState} />
              <GazeMap point={live?.point ?? null} state={gazeState} />
            </div>
            <dl className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] px-2 py-2">
                <dd className="text-xl font-bold tabular-nums text-[var(--ds-text)]">{totals.pct === null ? "–" : `${totals.pct}%`}</dd>
                <dt className="text-xs text-[var(--ds-muted)]">Eye contact</dt>
              </div>
              <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] px-2 py-2">
                <dd className="text-xl font-bold tabular-nums text-[var(--ds-text)]">{totals.events}</dd>
                <dt className="text-xs text-[var(--ds-muted)]">Looked away</dt>
              </div>
            </dl>
          </>
        ) : (
          <p className="rounded-xl bg-[var(--ds-surface)] p-3 text-sm text-[var(--ds-muted)]">
            Practising without the camera, so eye movement is not tracked in this run.
          </p>
        )}
      </aside>
    </div>
  );
}
