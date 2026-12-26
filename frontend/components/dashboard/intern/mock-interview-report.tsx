"use client";

import Link from "next/link";
import { ChevronDown, RotateCcw } from "lucide-react";
import { GAZE_STATE_UI } from "@/components/dashboard/intern/mock-interview-camera";
import { QuestionTags, roleName, ScoreRing, scoreColor, typeLabel, useRevealTop } from "@/components/dashboard/intern/mock-interview-parts";
import { AppIcon } from "@/components/icons/app-icon";
import { Button } from "@/components/ui/button";
import type { InterviewType } from "@/lib/data/mock-interview-questions";
import type { GazeReport, SegmentSummary } from "@/lib/gaze-proctor";
import { averageAnswerScore, type AnsweredQuestion } from "@/lib/mock-interview-engine";

const FLAG_TEXT: Record<string, string> = {
  looking_away_often: "You looked away from the screen for a large share of the interview.",
  long_look_away: "At least one look-away lasted 8 seconds or more.",
  face_not_visible: "Your face was out of the camera view for a noticeable part of the interview.",
  multiple_faces: "A second face appeared in the camera view.",
  phone_detected: "A phone was visible in the camera.",
  left_tab: "You left the interview tab.",
  looking_down: "You looked down more than once, which usually means reading from a phone or notes.",
  repeated_glances: "You kept glancing the same way, which usually means checking something off the screen."
};

const RISK_COLOR = { Low: "var(--ds-success)", Medium: "var(--ds-warning)", High: "var(--ds-danger)" } as const;
const EYE_VERDICT = {
  Low: "Your eye contact stayed steady.",
  Medium: "You were away from the screen a few times.",
  High: "You were away from the screen often."
} as const;

const mmss = (ms: number) => {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

const answerVerdict = (score: number) =>
  score >= 70 ? "Strong answers." : score >= 40 ? "A solid base with a few gaps to fill." : "Your answers need more depth.";

function Stat({ label, value, hint, color }: { label: string; value: string; hint: string; color?: string }) {
  return (
    <dl className="rounded-xl bg-[var(--ds-surface)] px-4 py-3">
      <dt className="text-sm font-medium text-[var(--ds-text)]">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums text-[var(--ds-text)]" style={color ? { color } : undefined}>
        {value}
      </dd>
      <dd className="mt-0.5 text-xs text-[var(--ds-muted)]">{hint}</dd>
    </dl>
  );
}

/** One bar per question; coloured blocks mark sustained look-aways at their position in the answer. */
function GazeStrip({ segment }: { segment: SegmentSummary }) {
  return (
    <div className="relative h-2.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--ds-success)_35%,transparent)]" aria-hidden>
      {segment.events.map((event) => (
        <span
          key={event.atMs}
          className="absolute inset-y-0"
          style={{
            left: `${(event.atMs / segment.durationMs) * 100}%`,
            width: `${Math.max(1.5, (event.durationMs / segment.durationMs) * 100)}%`,
            background: GAZE_STATE_UI[event.state].color
          }}
        />
      ))}
    </div>
  );
}

type Props = {
  answered: AnsweredQuestion[];
  gaze: GazeReport | null;
  type: InterviewType;
  /** The role the candidate picked, or "general". */
  role: string;
  onRetry: () => void;
};

export function MockInterviewReport({ answered, gaze, type, role, onRetry }: Props) {
  const topRef = useRevealTop(null);
  const score = averageAnswerScore(answered);
  const totalMs = answered.reduce((sum, item) => sum + item.seconds * 1000, 0);
  const revisit = [...new Set(answered.flatMap((item) => item.analysis.missed))].slice(0, 8);
  const proctorVerdict = !gaze
    ? "Camera was off, so nothing was proctored."
    : gaze.phoneEvents
      ? "A phone showed up on camera, which a proctor would flag."
      : EYE_VERDICT[gaze.riskLevel];
  const verdict = `${answerVerdict(score)} ${proctorVerdict}`;

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-5">
      <section aria-labelledby="report-heading" className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <ScoreRing value={score} caption="answer score" color={scoreColor(score)} />
          <div className="min-w-0 flex-1">
            <h2 id="report-heading" className="text-xl font-bold tracking-tight text-[var(--ds-text)] sm:text-2xl">
              Interview complete
            </h2>
            <p className="mt-1 text-sm text-[var(--ds-muted)]">
              {typeLabel(type)} · {roleName(role) ?? "Any role"} · {answered.length} question{answered.length === 1 ? "" : "s"} · {mmss(totalMs)}
            </p>
            <p className="mt-2 text-sm text-[var(--ds-text-secondary)]">{verdict}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {gaze ? (
            <>
              <Stat
                label="Eye contact"
                value={gaze.eyeContactPct === null ? "–" : `${gaze.eyeContactPct}%`}
                hint={gaze.eyeContactPct === null ? "Not enough camera time to measure." : "Share of the interview your eyes were on the screen."}
              />
              <Stat
                label="Proctor risk"
                value={gaze.riskLevel}
                color={RISK_COLOR[gaze.riskLevel]}
                hint={`${gaze.violations} warning${gaze.violations === 1 ? "" : "s"}, ${gaze.longestAwayMs ? `longest look-away ${mmss(gaze.longestAwayMs)}` : "no long look-aways"}.`}
              />
            </>
          ) : null}
          <Stat label="Answers covered" value={`${answered.filter((item) => !item.analysis.missed.length).length}/${answered.length}`} hint="Questions where every key point was mentioned." />
        </div>
        <p className="mt-3 text-xs text-[var(--ds-muted)]">The answer score is a keyword check of what each answer covered, not a judgement of correctness.</p>
      </section>

      {gaze ? (
        <section aria-labelledby="gaze-heading" className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5">
          <h3 id="gaze-heading" className="text-base font-semibold text-[var(--ds-text)]">
            Proctoring
          </h3>
          <p className="mt-1 text-sm text-[var(--ds-muted)]">
            A look-away counts once it lasts 1.5 seconds, or when quick glances keep going the same way. Looking up to think is not counted. A phone in view or leaving this tab counts too.
            Green is eyes on screen.
          </p>
          {gaze.flags.length ? (
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--ds-text-secondary)]">
              {gaze.flags.map((flag) => (
                <li key={flag} className="flex gap-2">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--ds-warning)]" />
                  {FLAG_TEXT[flag] ?? flag}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[var(--ds-text-secondary)]">No flags. Your eye contact stayed steady.</p>
          )}
          <ol className="mt-4 space-y-3">
            {answered.map((item, i) => {
              const segment = gaze.segments[i];
              if (!segment) return null;
              return (
                <li key={item.question.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate text-[var(--ds-text)]">
                      {i + 1}. {item.question.prompt}
                    </span>
                    <span className="shrink-0 tabular-nums text-[var(--ds-muted)]">{segment.eyeContactPct === null ? "–" : `${segment.eyeContactPct}%`}</span>
                  </div>
                  <div className="mt-1.5">
                    <GazeStrip segment={segment} />
                  </div>
                  {segment.events.length ? (
                    <p className="mt-1 text-xs text-[var(--ds-muted)]">
                      {segment.events
                        .map((event) => {
                          const what =
                            event.cause === "down"
                              ? "looking down"
                              : event.cause === "glances"
                                ? "repeated glances away"
                                : GAZE_STATE_UI[event.state].label.toLowerCase();
                          return `${what} for ${mmss(event.durationMs)} at ${mmss(event.atMs)}`;
                        })
                        .join(" · ")}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {revisit.length ? (
        <section aria-labelledby="revisit-heading" className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5">
          <h3 id="revisit-heading" className="text-base font-semibold text-[var(--ds-text)]">
            Topics to revisit
          </h3>
          <p className="mt-1 text-sm text-[var(--ds-muted)]">Points a strong answer usually covers that yours did not mention.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {revisit.map((topic) => (
              <li key={topic} className="rounded-full border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 py-1 text-xs text-[var(--ds-text-secondary)]">
                {topic}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="answers-heading" className="space-y-2">
        <h3 id="answers-heading" className="text-base font-semibold text-[var(--ds-text)]">
          Answer review
        </h3>
        {answered.map((item, i) => (
          <details key={item.question.id} className="group rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-4" open={i === 0}>
            <summary className="cursor-pointer list-none text-sm font-medium text-[var(--ds-text)] [&::-webkit-details-marker]:hidden">
              <span className="flex items-baseline gap-3">
                <span className="flex-1">
                  {i + 1}. {item.question.prompt}
                </span>
                <span className="shrink-0 tabular-nums text-[var(--ds-muted)]">{item.analysis.score}/100</span>
                <AppIcon icon={ChevronDown} size="sm" className="self-center transition-transform group-open:rotate-180" />
              </span>
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[var(--ds-border)]" aria-hidden>
                <span className="block h-full rounded-full" style={{ width: `${item.analysis.score}%`, background: scoreColor(item.analysis.score) }} />
              </span>
            </summary>
            <div className="mt-3 space-y-3 text-sm text-[var(--ds-text-secondary)]">
              <QuestionTags type={item.question.type} role={item.question.role} />
              <p className="whitespace-pre-wrap rounded-lg bg-[var(--ds-surface)] p-3">{item.answer || "No answer given."}</p>
              <p className="text-xs text-[var(--ds-muted)]">
                {item.analysis.words} words · {mmss(item.seconds * 1000)} · {item.analysis.fillers} filler word{item.analysis.fillers === 1 ? "" : "s"}
              </p>
              {item.analysis.covered.length ? (
                <p>
                  <span className="font-semibold text-[var(--ds-success)]">Covered: </span>
                  {item.analysis.covered.join(", ")}
                </p>
              ) : null}
              {item.analysis.missed.length ? (
                <p>
                  <span className="font-semibold text-[var(--ds-warning)]">Not mentioned: </span>
                  {item.analysis.missed.join(", ")}
                </p>
              ) : null}
              <p>
                <span className="font-semibold text-[var(--ds-text)]">Tip: </span>
                {item.question.tip}
              </p>
            </div>
          </details>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={onRetry}>
          <AppIcon icon={RotateCcw} size="sm" className="!text-current" /> Practise again
        </Button>
        <Link href="/dashboard/intern/skill-gap" className="text-sm font-semibold text-[var(--ds-primary-text)] hover:underline">
          Review your skill gap
        </Link>
      </div>
    </div>
  );
}
