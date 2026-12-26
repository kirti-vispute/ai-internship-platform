"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Mic, MicOff, TriangleAlert, Volume2 } from "lucide-react";
import { CameraTile, GAZE_STATE_UI, GazeMap } from "@/components/dashboard/intern/mock-interview-camera";
import { QuestionTags, useRevealTop } from "@/components/dashboard/intern/mock-interview-parts";
import { AppIcon } from "@/components/icons/app-icon";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { warningFor, type GazeFrame, type GazeReport, type GazeSession, type GazeState, type LiveGaze } from "@/lib/gaze-proctor";
import type { InterviewQuestion } from "@/lib/data/mock-interview-questions";
import { analyzeAnswer, type AnsweredQuestion } from "@/lib/mock-interview-engine";
import { useSpeechTranscription, type SpeechSegment } from "@/lib/use-speech-transcription";
import { SPEECH_RATES, useSpeechVoice } from "@/lib/use-speech-voice";
import { cn } from "@/lib/utils";

const GOOD_ANSWER_WORDS = 80; // mirrors the length credit in analyzeAnswer
const UI_INTERVAL_MS = 200; // React re-renders at 5 Hz even though frames arrive at about 15 Hz
const WARNING_MS = 5000;

/** Two falling tones, so a warning is noticed while the candidate is looking elsewhere. */
function warningSound() {
  const audio = new AudioContext();
  const volume = audio.createGain();
  volume.gain.value = 0.2;
  volume.connect(audio.destination);
  [880, 587].forEach((frequency, i) => {
    const tone = audio.createOscillator();
    tone.type = "triangle";
    tone.frequency.value = frequency;
    tone.connect(volume);
    tone.start(audio.currentTime + i * 0.2);
    tone.stop(audio.currentTime + i * 0.2 + 0.16);
    if (i === 1) tone.onended = () => void audio.close();
  });
}

const mmss = (totalSeconds: number) => `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
const joinText = (text: string, more: string) => (more ? `${text}${text && !/\s$/.test(text) ? " " : ""}${more}` : text);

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
  // Words not final yet, keyed by utterance: with Whisper, one can still be processing as the next is spoken.
  const [interim, setInterim] = useState<Record<string, string>>({});
  const [micOn, setMicOn] = useState(false);
  const [readAloud, setReadAloud] = useState(true);
  const voice = useSpeechVoice();
  const { speak, cancel, speaking } = voice;
  const [questionStart, setQuestionStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [live, setLive] = useState<LiveGaze | null>(null);
  const [totals, setTotals] = useState<{ warnings: number; pct: number | null }>({ warnings: 0, pct: null });
  const [warning, setWarning] = useState<{ state: GazeState; text: string; strike: number; at: number } | null>(null);
  const strikesRef = useRef(0);
  const announceRef = useRef<(report: GazeReport) => void>(() => {});

  const question = questions[index];
  const isLast = index === questions.length - 1;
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
      announceRef.current(session.snapshot());
    });
    return () => registerSink(null);
  }, [session, registerSink]);

  // No frames arrive while the tab is hidden, so leaving it is recorded here.
  useEffect(() => {
    if (!session) return;
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      if (document.hidden) hiddenAt = performance.now();
      else if (hiddenAt !== null) {
        session.leftTab(hiddenAt, performance.now());
        hiddenAt = null;
        announceRef.current(session.snapshot());
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [session]);

  useEffect(() => {
    if (!readAloud) return;
    speak(question.prompt);
    return cancel;
  }, [readAloud, question.prompt, speak, cancel]);

  const appendAnswer = useCallback(
    (more: string) => setAnswers((prev) => prev.map((text, i) => (i === index ? joinText(text, more) : text))),
    [index]
  );
  const handleSegment = useCallback(
    (segment: SpeechSegment) => {
      setInterim((prev) => {
        const next = { ...prev };
        if (segment.final) delete next[segment.id];
        else next[segment.id] = segment.text;
        return next;
      });
      if (segment.final) appendAnswer(segment.text);
    },
    [appendAnswer]
  );
  // The mic pauses while the question is read, so it is never typed into the answer.
  const speech = useSpeechTranscription({
    enabled: micOn && !speaking,
    onSegment: handleSegment,
    resetKey: index,
    hint: question.prompt
  });
  const micState = speech.state;
  const transcribing = speech.pending > 0;

  /** Keeps the words still being spoken before the mic stops or the question changes. */
  const keepSpokenWords = () => {
    const words = speech.takeUtterance();
    setInterim({});
    appendAnswer(words);
    return words;
  };

  const readQuestion = () => {
    keepSpokenWords();
    speak(question.prompt);
  };

  // The frame sink calls this through a ref, so it always sees the current mic and question.
  useEffect(() => {
    announceRef.current = (report) => {
      setTotals({ warnings: report.violations, pct: report.eyeContactPct });
      if (!report.latest || report.violations <= strikesRef.current) return;
      strikesRef.current = report.violations;
      const text = warningFor(report.latest, report.violations);
      setWarning({ state: report.latest.state, text, strike: report.violations, at: Date.now() });
      warningSound(); // a sound only: warnings are never read aloud over the answer
    };
  });

  const spentOnCurrent = Math.max(0, Math.round((now - questionStart) / 1000));

  const goNext = () => {
    session?.setSegment(index + 1, performance.now());
    setSeconds((prev) => prev.map((value, i) => (i === index ? value + spentOnCurrent : value)));
    keepSpokenWords();
    setQuestionStart(Date.now());
    setIndex(index + 1);
  };

  // 15 questions is long: ending early reports only the questions already reached, not blanks scored as zero.
  const finish = (reached = questions.length) => {
    cancel();
    const spent = Math.round((Date.now() - questionStart) / 1000);
    const spoken = keepSpokenWords();
    const answered = questions.slice(0, reached).map((item, i) => {
      const answer = (i === index ? joinText(answers[i], spoken) : answers[i]).trim();
      return { question: item, answer, seconds: seconds[i] + (i === index ? spent : 0), analysis: analyzeAnswer(item, answer) };
    });
    onFinish(answered, session ? session.finish(performance.now()) : null);
  };

  const gazeState = live?.state ?? "on";
  // Up for a few seconds, and for as long as the violation that raised it goes on.
  const warningAge = warning ? now - warning.at : 0;
  const showWarning = warningAge < WARNING_MS || (live?.state === warning?.state && (live?.sinceMs ?? 0) > warningAge);

  const words = answers[index].trim() ? answers[index].trim().split(/\s+/).length : 0;
  const reached = index + (words > 0 ? 1 : 0);

  return (
    <div ref={topRef} className="grid scroll-mt-24 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <div>
        {session ? (
          <div role="alert" className="sticky top-3 z-20 h-0">
            {warning && showWarning ? (
              <p className="flex items-center gap-3 rounded-xl border-2 border-[var(--ds-danger)] bg-[color-mix(in_srgb,var(--ds-danger)_14%,var(--ds-card))] px-4 py-3 text-sm font-semibold text-[var(--ds-text)] shadow-lg">
                <AppIcon icon={TriangleAlert} size="md" className="shrink-0 !text-[var(--ds-danger)]" />
                <span>
                  Warning {warning.strike}: {warning.text}
                </span>
              </p>
            ) : null}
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
            {voice.supported ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button type="button" size="sm" variant="secondary" onClick={readQuestion}>
                  <AppIcon icon={Volume2} size="sm" /> Replay question
                </Button>
                <label className="flex items-center gap-2 text-sm text-[var(--ds-muted)]">
                  <input type="checkbox" checked={readAloud} onChange={(event) => setReadAloud(event.target.checked)} />
                  Read questions aloud
                </label>
                <div className="flex flex-wrap gap-2">
                  {voice.voices.length > 1 ? (
                    <Select
                      aria-label="Interviewer voice"
                      wrapperClassName="w-56 max-w-full"
                      value={voice.voiceURI}
                      onChange={(event) => {
                        voice.update({ voiceURI: event.target.value });
                        readQuestion();
                      }}
                    >
                      {voice.voices.map((item) => (
                        <option key={item.voiceURI} value={item.voiceURI}>
                          {item.name.replace(/^Microsoft\s+|\s+Online \(Natural\)|\s+- English/g, "")}
                        </option>
                      ))}
                    </Select>
                  ) : null}
                  <Select
                    aria-label="Speaking speed"
                    wrapperClassName="w-40"
                    value={voice.rate}
                    onChange={(event) => {
                      voice.update({ rate: Number(event.target.value) });
                      readQuestion();
                    }}
                  >
                    {SPEECH_RATES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </div>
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
            // So glancing at the keys while typing is not counted as peeking at notes.
            onKeyDown={() => session?.typed(performance.now())}
            rows={8}
            placeholder="Speak with the microphone, or type here."
            className="mt-2 w-full resize-y rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] p-3 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus-ring,rgba(var(--ds-primary-rgb),0.45))]"
          />
          {Object.keys(interim).length ? (
            <p className="mt-1 text-sm italic text-[var(--ds-muted)]">{Object.values(interim).join(" ")}</p>
          ) : null}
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
                onClick={() => {
                  if (micOn) keepSpokenWords();
                  setMicOn((on) => !on);
                }}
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
                      : transcribing
                        ? "Transcribing…"
                        : micState === "listening"
                          ? speech.engine === "whisper"
                            ? "Listening… each sentence is also transcribed by Whisper (audio goes to Groq)."
                            : "Listening… your browser's speech service writes the words."
                          : micOn && speaking
                            ? "Paused while the question is read…"
                            : ""}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isLast ? null : (
                <Button type="button" variant="ghost" disabled={reached === 0 || transcribing} onClick={() => finish(reached)}>
                  End and see report
                </Button>
              )}
              <Button type="button" disabled={transcribing} onClick={isLast ? () => finish() : goNext}>
                {isLast ? "Finish interview" : "Next question"}
              </Button>
            </div>
          </div>
        </section>
      </div>

      <aside
        className="space-y-3 rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-4 lg:sticky lg:top-4"
        aria-label="Proctoring"
      >
        <h3 className="text-sm font-semibold text-[var(--ds-text)]">Proctoring</h3>
        {session ? (
          <>
            <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-1">
              <CameraTile stream={stream} state={gazeState} className={gazeState === "on" ? undefined : "ring-2 ring-[var(--ds-danger)]"} />
              <GazeMap point={live?.point ?? null} state={gazeState} />
            </div>
            <dl className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] px-2 py-2">
                <dd className="text-xl font-bold tabular-nums text-[var(--ds-text)]">{totals.pct === null ? "–" : `${totals.pct}%`}</dd>
                <dt className="text-xs text-[var(--ds-muted)]">Eye contact</dt>
              </div>
              <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] px-2 py-2">
                <dd className="text-xl font-bold tabular-nums text-[var(--ds-text)]">{totals.warnings}</dd>
                <dt className="text-xs text-[var(--ds-muted)]">Warnings</dt>
              </div>
            </dl>
          </>
        ) : (
          <p className="rounded-xl bg-[var(--ds-surface)] p-3 text-sm text-[var(--ds-muted)]">
            Practising without the camera, so nothing is proctored in this run.
          </p>
        )}
      </aside>
    </div>
  );
}
