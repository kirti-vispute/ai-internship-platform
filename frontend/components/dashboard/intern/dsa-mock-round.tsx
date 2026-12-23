"use client";

import { useEffect, useState } from "react";
import { Check, Clock, ExternalLink } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import type { DsaDifficulty, DsaQuestion } from "@/lib/data/dsa-interview-meta";
import { MOCK_ROUND_MINUTES } from "@/lib/dsa-progress";
import { cn } from "@/lib/utils";

const DIFFICULTY_STYLES: Record<DsaDifficulty, string> = {
  Easy: "text-[var(--ds-success)] bg-[var(--ds-success-bg)]",
  Medium: "text-[var(--ds-warning)] bg-[var(--ds-warning-bg)]",
  Hard: "text-[var(--ds-danger)] bg-[var(--ds-danger-bg)]"
};

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type Props = {
  topicLabel: string;
  questions: DsaQuestion[];
  solved: ReadonlySet<string>;
  onSetSolved: (urls: string[], isSolved: boolean) => void;
  onNewRound: () => void;
  onClose: () => void;
};

export function DsaMockRound({ topicLabel, questions, solved, onSetSolved, onNewRound, onClose }: Props) {
  const total = MOCK_ROUND_MINUTES * 60;
  const [startedAt] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);

  const finished = finishedAt != null;
  const remaining = Math.max(0, total - elapsed);

  useEffect(() => {
    if (finished) return;
    const timer = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(Math.min(seconds, total));
      if (seconds >= total) setFinishedAt(seconds);
    }, 500);
    return () => window.clearInterval(timer);
  }, [finished, startedAt, total]);

  const solvedCount = questions.filter((question) => solved.has(question.url)).length;

  return (
    <section aria-label="Mock technical round" className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ds-border)] px-4 py-3">
        <div>
          <h4 className="text-sm font-semibold text-[var(--ds-text)]">Mock round · {topicLabel}</h4>
          <p className="text-xs text-[var(--ds-muted)]">
            {finished
              ? `${solvedCount} of ${questions.length} solved in ${formatClock(Math.min(finishedAt, total))}`
              : `${solvedCount} of ${questions.length} solved · solve each on LeetCode, then tick it here`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            role="timer"
            aria-label="Time remaining"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold tabular-nums",
              !finished && remaining < 600
                ? "bg-[var(--ds-danger-bg)] text-[var(--ds-danger)]"
                : "bg-[var(--ds-surface-hover)] text-[var(--ds-text-secondary)]"
            )}
          >
            <AppIcon icon={Clock} size="xs" className={!finished && remaining < 600 ? "!text-[var(--ds-danger)]" : undefined} />
            {formatClock(remaining)}
          </span>
          {finished ? (
            <>
              <button
                type="button"
                onClick={onNewRound}
                className="rounded-lg bg-[var(--ds-primary)] px-3.5 py-2 text-sm font-semibold text-[var(--ds-on-primary)] transition hover:brightness-110"
              >
                New round
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--ds-border)] px-3.5 py-2 text-sm font-semibold text-[var(--ds-text-secondary)] transition hover:bg-[var(--ds-surface-hover)]"
              >
                Back to topic
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setFinishedAt(elapsed)}
              className="rounded-lg bg-[var(--ds-text)] px-3.5 py-2 text-sm font-semibold text-[var(--ds-bg)] transition hover:opacity-90"
            >
              Finish round
            </button>
          )}
        </div>
      </header>

      <ul className="divide-y divide-[var(--ds-border)]">
        {questions.map((question) => {
          const isSolved = solved.has(question.url);
          return (
            <li key={question.url} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <button
                type="button"
                aria-pressed={isSolved}
                aria-label={`Mark ${question.title} as solved`}
                disabled={finished}
                onClick={() => onSetSolved([question.url], !isSolved)}
                className={cn(
                  "relative flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors before:absolute before:-inset-2 disabled:cursor-default",
                  isSolved
                    ? "border-[var(--ds-primary)] bg-[var(--ds-primary)]"
                    : "border-[var(--ds-border-strong)] hover:border-[var(--ds-primary)]"
                )}
              >
                {isSolved ? <Check size={14} strokeWidth={3} className="text-[var(--ds-on-primary)]" aria-hidden /> : null}
              </button>
              <span className="min-w-0 flex-1 text-sm font-medium text-[var(--ds-text)]">{question.title}</span>
              <span
                className={cn(
                  "shrink-0 rounded px-2 py-0.5 text-xs font-semibold uppercase tracking-wide",
                  DIFFICULTY_STYLES[question.difficulty]
                )}
              >
                {question.difficulty}
              </span>
              <a
                href={question.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[var(--ds-border)] px-3 text-xs font-semibold text-[var(--ds-text-secondary)] transition hover:border-[var(--ds-primary)] hover:bg-[var(--ds-primary)] hover:text-[var(--ds-on-primary)]"
              >
                Open on LeetCode
                <AppIcon icon={ExternalLink} size="xs" className="!text-current" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
