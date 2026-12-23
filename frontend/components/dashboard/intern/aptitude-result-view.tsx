"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import { AiConfidenceBadge } from "@/components/dashboard/shared/ai-confidence-badge";
import { APTITUDE_SECTIONS, type AptitudeQuestion, type AptitudeTestSet } from "@/lib/data/aptitude-tests";
import { getAttemptHistory } from "@/lib/aptitude-progress";
import { formatDuration, MARKS, NEGATIVE_MARKS, type AptitudeTestResult } from "@/lib/aptitude-test-engine";
import { cn } from "@/lib/utils";

const READINESS_STYLES: Record<AptitudeTestResult["readinessLabel"], string> = {
  "Not Ready": "text-[var(--ds-danger)] bg-[var(--ds-danger-bg)]",
  "Needs Improvement": "text-[var(--ds-warning)] bg-[var(--ds-warning-bg)]",
  "Interview Ready (Moderate)": "text-[var(--ds-success)] bg-[var(--ds-success-bg)]",
  "Highly Interview Ready": "text-[var(--ds-primary-text)] bg-[rgba(var(--ds-primary-rgb),0.1)]"
};

const RISK_STYLES = {
  Low: "text-[var(--ds-success)] bg-[var(--ds-success-bg)]",
  Medium: "text-[var(--ds-warning)] bg-[var(--ds-warning-bg)]",
  High: "text-[var(--ds-danger)] bg-[var(--ds-danger-bg)]"
};

const FLAG_LABELS: Record<string, string> = {
  tab_switching: "Tab switches detected",
  focus_loss: "Window focus changes",
  inactivity: "Extended inactivity",
  copy_attempt: "Copy action in test area",
  fullscreen_exit: "Fullscreen was exited before submit"
};

export type AptitudeReviewData = { test: AptitudeTestSet; answers: Record<string, number | null> };

type Props = {
  result: AptitudeTestResult;
  /** Questions and chosen answers for this attempt. Kept in memory only. */
  review?: AptitudeReviewData | null;
  onBack: () => void;
  onRetake: () => void;
  canRetake?: boolean;
};

export function AptitudeResultView({ result, review, onBack, onRetake, canRetake = true }: Props) {
  const attemptHistory = getAttemptHistory(result.testId);
  const previousAttempt = attemptHistory.length >= 2 ? attemptHistory[attemptHistory.length - 2] : null;
  const scoreDelta = previousAttempt ? result.totalScore - previousAttempt.score : null;
  const report = result.cheatingReport;
  const sections = APTITUDE_SECTIONS.map((section) => ({ section, stat: result.sectionScores[section.key] }));
  const correctTotal = sections.reduce((sum, { stat }) => sum + stat.correct, 0);
  const questionTotal = sections.reduce((sum, { stat }) => sum + stat.total, 0);
  const { confidenceScore, validationStatus, confidenceTier, explanationTrace } = result.aiValidation;
  const lowConfidence =
    (confidenceTier ?? (confidenceScore >= 85 ? "high" : confidenceScore >= 60 ? "medium" : "low")) === "low";
  const weakBySection = new Map(result.weakAreas.map((area) => [area.section, area]));
  const strongSections = new Set(result.strongAreas.map((area) => area.section));
  const confidenceBadge = (compact: boolean, className?: string) => (
    <AiConfidenceBadge
      confidenceScore={confidenceScore}
      validationStatus={validationStatus}
      confidenceTier={confidenceTier}
      explanationTrace={explanationTrace}
      compact={compact}
      className={className}
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-[var(--ds-text)]">{result.testTitle} — Results</h3>
          <p className="mt-1 text-sm text-[var(--ds-muted)]">
            Attempt {result.attemptNumber ?? attemptHistory.length} · {correctTotal} of {questionTotal} correct
          </p>
          {result.autoSubmitted ? (
            <p className="mt-1 text-xs text-[var(--ds-warning)]">
              Auto-submitted when the session ended
              {report?.flags.includes("fullscreen_exit") ? " (fullscreen exit)" : ""}
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--ds-muted)] hover:bg-[var(--ds-surface-hover)]"
          >
            All Sets
          </button>
          <button
            type="button"
            onClick={onRetake}
            disabled={!canRetake}
            className="rounded-lg bg-[var(--ds-text)] px-3 py-2 text-sm font-semibold text-[var(--ds-bg)] disabled:opacity-50"
          >
            {canRetake ? "Retake" : "No attempts left"}
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 sm:p-6">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[var(--ds-text)]">Interview readiness</p>
              <span
                className={cn("rounded px-2 py-0.5 text-xs font-semibold", READINESS_STYLES[result.readinessLabel])}
              >
                {result.readinessLabel}
              </span>
              {lowConfidence ? null : confidenceBadge(true)}
            </div>
            <p className="mt-2 text-5xl font-bold tracking-tight text-[var(--ds-text)]">
              {result.readinessScore}
              <span className="ml-1 text-lg font-medium text-[var(--ds-muted)]">/100</span>
            </p>
            <div
              className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--ds-surface-hover)]"
              role="meter"
              aria-label="Interview readiness"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={result.readinessScore}
            >
              <div className="h-full rounded-full bg-[var(--ds-primary)]" style={{ width: `${result.readinessScore}%` }} />
            </div>
            <p className="mt-2 text-xs text-[var(--ds-muted)]">
              Performance 40% · Sections 20% · Difficulty 15% · Time 15% · Trend 10%
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--ds-border)] pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Metric
              label="Total score"
              value={`${result.totalScore}/${result.maxScore}`}
              sub={
                scoreDelta === null ? undefined : (
                  <span
                    className={
                      scoreDelta > 0
                        ? "text-[var(--ds-success)]"
                        : scoreDelta < 0
                          ? "text-[var(--ds-danger)]"
                          : "text-[var(--ds-muted)]"
                    }
                  >
                    {scoreDelta > 0 ? "+" : scoreDelta < 0 ? "−" : "±"}
                    {Math.abs(scoreDelta)} vs last attempt
                  </span>
                )
              }
            />
            <Metric label="Accuracy" value={`${result.accuracy}%`} />
            <Metric label="Time efficiency" value={`${result.timeEfficiency}%`} />
            <Metric
              label="Time used"
              value={formatDuration(result.timeSpentSeconds)}
              sub={`of ${formatDuration(result.timeAllowedSeconds)}`}
            />
          </dl>
        </div>
        {lowConfidence ? confidenceBadge(false, "mt-5") : null}
      </section>

      <Panel title="Section performance">
        <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {sections.map(({ section, stat }) => {
            const weakArea = weakBySection.get(section.key);
            const overTime = stat.timeSpentSeconds > stat.timeAllowedSeconds;
            return (
              <li key={section.key}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium text-[var(--ds-text)]">{section.label}</span>
                    {weakArea ? (
                      <span className="shrink-0 rounded bg-[var(--ds-danger-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--ds-danger)]">
                        Weak
                      </span>
                    ) : strongSections.has(section.key) ? (
                      <span className="shrink-0 rounded bg-[var(--ds-success-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--ds-success)]">
                        Strong
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 tabular-nums text-[var(--ds-text-secondary)]">
                    {stat.score}/{stat.max}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--ds-surface-hover)]" aria-hidden="true">
                  <div className="h-full rounded-full bg-[var(--ds-primary)]" style={{ width: `${stat.accuracy}%` }} />
                </div>
                <p className="mt-2 text-xs text-[var(--ds-muted)]">
                  {stat.accuracy}% accuracy · {stat.correct} correct · {stat.wrong} wrong · {stat.unanswered} skipped ·{" "}
                  <span className={overTime ? "text-[var(--ds-warning)]" : undefined}>
                    {formatDuration(stat.timeSpentSeconds)} of {formatDuration(stat.timeAllowedSeconds)}
                  </span>
                </p>
                {weakArea && weakArea.reason !== `${stat.accuracy}% accuracy` ? (
                  <p className="mt-1 text-xs text-[var(--ds-text-secondary)]">{weakArea.reason}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
        <p className="mt-5 rounded-lg bg-[var(--ds-info-bg)] px-3 py-2.5 text-sm text-[var(--ds-info)]">
          <span className="font-semibold">Suggestion: </span>
          {result.personalizedInsight.suggestion}
        </p>
      </Panel>

      {review ? <AnswerReview review={review} /> : null}

      {report ? (
        <details className="group rounded-xl border border-[var(--ds-border)]">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="text-sm font-semibold text-[var(--ds-text)]">Session activity</span>
            <span
              className={cn("rounded px-2 py-0.5 text-xs font-medium", RISK_STYLES[report.cheatingRiskLevel])}
            >
              {report.cheatingRiskLevel} · {report.cheatingScore}/100
            </span>
            <AppIcon icon={ChevronDown} size="xs" className="ml-auto transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 border-t border-[var(--ds-border)] px-4 py-4">
            <p className="text-xs text-[var(--ds-muted)]">
              Neutral activity log from your proctored session — not a judgment of intent.
            </p>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              <Metric label="Tab switches" value={String(report.behaviorLog.tabSwitchCount)} />
              <Metric
                label="Time outside tab"
                value={formatDuration(report.behaviorLog.focusLossDurationSeconds)}
              />
              <Metric label="Activity level" value={report.cheatingRiskLevel} />
            </dl>
            {report.flags.length > 0 ? (
              <ul className="space-y-1 text-sm text-[var(--ds-text-secondary)]">
                {report.flags.map((flag) => (
                  <li key={flag}>• {FLAG_LABELS[flag] ?? flag}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--ds-muted)]">No notable activity flags recorded.</p>
            )}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[var(--ds-border)] p-4 sm:p-5">
      <h4 className="mb-4 text-sm font-semibold text-[var(--ds-text)]">{title}</h4>
      {children}
    </section>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-[var(--ds-muted)]">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-[var(--ds-text)]">{value}</dd>
      {sub ? <dd className="text-xs text-[var(--ds-muted)]">{sub}</dd> : null}
    </div>
  );
}

type Verdict = "correct" | "wrong" | "skipped";
type ReviewFilter = "attention" | "all" | "correct";

const VERDICT_STYLES: Record<Verdict, { label: string; className: string }> = {
  correct: { label: "Correct", className: "bg-[var(--ds-success-bg)] text-[var(--ds-success)]" },
  wrong: { label: "Wrong", className: "bg-[var(--ds-danger-bg)] text-[var(--ds-danger)]" },
  skipped: { label: "Skipped", className: "bg-[var(--ds-surface-hover)] text-[var(--ds-text-secondary)]" }
};

function AnswerReview({ review }: { review: AptitudeReviewData }) {
  const items = APTITUDE_SECTIONS.flatMap((section) =>
    review.test.questions.filter((question) => question.section === section.key)
  ).map((question, index) => {
    const selected = review.answers[question.id];
    const verdict: Verdict =
      selected == null || selected < 0 ? "skipped" : selected === question.correctIndex ? "correct" : "wrong";
    return { question, number: index + 1, selected: selected ?? null, verdict };
  });

  const attention = items.filter((item) => item.verdict !== "correct").length;
  const [filter, setFilter] = useState<ReviewFilter>(attention > 0 ? "attention" : "all");
  const visible = items.filter((item) =>
    filter === "all" ? true : filter === "correct" ? item.verdict === "correct" : item.verdict !== "correct"
  );
  const filters: Array<{ key: ReviewFilter; label: string; count: number }> = [
    { key: "attention", label: "Needs review", count: attention },
    { key: "correct", label: "Correct", count: items.length - attention },
    { key: "all", label: "All", count: items.length }
  ];

  return (
    <Panel title="Answer Review">
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter answers">
        {filters.map(({ key, label, count }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              filter === key
                ? "border-[var(--ds-primary)] bg-[var(--ds-primary)] text-[var(--ds-on-primary)]"
                : "border-[var(--ds-border)] text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-hover)]"
            )}
          >
            {label} <span className="tabular-nums opacity-80">{count}</span>
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="text-sm text-[var(--ds-muted)]">Nothing here. Every question in this filter is clear.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => (
            <ReviewItem key={item.question.id} {...item} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function ReviewItem({
  question,
  number,
  selected,
  verdict
}: {
  question: AptitudeQuestion;
  number: number;
  selected: number | null;
  verdict: Verdict;
}) {
  const marks = question.marks ?? MARKS[question.difficulty];
  const penalty = NEGATIVE_MARKS[question.difficulty];
  const style = VERDICT_STYLES[verdict];
  const mentor = verdict === "correct" ? undefined : question.mentor;
  const delta = verdict === "correct" ? `+${marks}` : verdict === "wrong" ? `−${penalty}` : "0";

  return (
    <li>
      <details className="group rounded-xl border border-[var(--ds-border)]">
        <summary className="grid cursor-pointer list-none grid-cols-[2rem_minmax(0,1fr)_1.25rem] items-center gap-x-3 gap-y-1.5 px-4 py-3 sm:grid-cols-[2rem_minmax(0,1fr)_auto_1.25rem] [&::-webkit-details-marker]:hidden">
          <span className="text-xs font-semibold tabular-nums text-[var(--ds-muted)]">Q{number}</span>
          <span className="line-clamp-2 text-sm text-[var(--ds-text)] sm:line-clamp-1">{question.question}</span>
          <span
            className={cn(
              "justify-self-start rounded px-2 py-0.5 text-xs font-semibold max-sm:col-start-2 max-sm:row-start-2 sm:justify-self-auto",
              style.className
            )}
          >
            {style.label} <span className="tabular-nums">{delta}</span>
          </span>
          <AppIcon
            icon={ChevronDown}
            size="xs"
            className="transition-transform group-open:rotate-180 max-sm:col-start-3 max-sm:row-start-1"
          />
        </summary>
        <div className="space-y-3 border-t border-[var(--ds-border)] px-4 py-4">
          <p className="text-sm font-medium leading-relaxed text-[var(--ds-text)]">{question.question}</p>
          <ul className="space-y-1.5">
            {question.options.map((option, idx) => {
              const isCorrect = idx === question.correctIndex;
              const isChosen = idx === selected;
              return (
                <li
                  key={idx}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border px-3 py-2 text-sm",
                    isCorrect
                      ? "border-[var(--ds-success)] bg-[var(--ds-success-bg)]"
                      : isChosen
                        ? "border-[var(--ds-danger)] bg-[var(--ds-danger-bg)]"
                        : "border-[var(--ds-border)]"
                  )}
                >
                  <span className="w-4 shrink-0 text-xs font-bold text-[var(--ds-text-secondary)]">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="min-w-0 flex-1 text-[var(--ds-text)]">{option}</span>
                  {isCorrect ? <span className="text-xs font-semibold text-[var(--ds-success)]">Correct answer</span> : null}
                  {isChosen && !isCorrect ? (
                    <span className="text-xs font-semibold text-[var(--ds-danger)]">Your answer</span>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {verdict === "skipped" ? <p className="text-xs text-[var(--ds-muted)]">You skipped this question.</p> : null}
          {mentor ? (
            <dl className="grid gap-x-4 gap-y-2 rounded-lg bg-[var(--ds-surface-hover)] px-3 py-3 text-sm sm:grid-cols-[7rem_1fr]">
              <MentorLine label="Concept" value={mentor.conceptLine} />
              <MentorLine label="Why it works" value={mentor.whyCorrect} />
              {verdict === "wrong" ? <MentorLine label="Likely slip" value={mentor.mistake} /> : null}
              <MentorLine label="Fix" value={mentor.fix} />
              <MentorLine label="Tip" value={mentor.tip} />
            </dl>
          ) : null}
        </div>
      </details>
    </li>
  );
}

function MentorLine({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-xs font-semibold text-[var(--ds-muted)]">{label}</dt>
      <dd className="text-[var(--ds-text)]">{value}</dd>
    </>
  );
}
