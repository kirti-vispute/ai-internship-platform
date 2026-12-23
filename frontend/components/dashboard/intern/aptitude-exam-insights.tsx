"use client";

import { useMemo } from "react";
import { Clock } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import { APTITUDE_SECTIONS } from "@/lib/data/aptitude-tests";
import { formatDuration, type AptitudeSectionKey } from "@/lib/aptitude-test-engine";
import type { AptitudeQuestion } from "@/lib/data/aptitude-tests";
import { cn } from "@/lib/utils";

type Props = {
  /** Questions in exam order. */
  questions: AptitudeQuestion[];
  answers: Record<string, number | null>;
  markedIds: Set<string>;
  currentIndex: number;
  sectionSpent: Record<AptitudeSectionKey, number>;
  sectionAllowedSeconds: Record<AptitudeSectionKey, number>;
  onJump: (index: number) => void;
};

const LEGEND = [
  { label: "Current", className: "border-[var(--ds-primary)] bg-[var(--ds-primary)]" },
  {
    label: "Answered",
    className: "border-[color:color-mix(in_srgb,var(--ds-primary)_40%,transparent)] bg-[rgba(var(--ds-primary-rgb),0.12)]"
  },
  { label: "Not answered", className: "border-[var(--ds-border)]" },
  { label: "Marked", className: "border-[var(--ds-border)] after:absolute after:right-0 after:top-0 after:h-1.5 after:w-1.5 after:rounded-full after:bg-[var(--ds-warning)]" }
];

export function AptitudeExamInsights({
  questions,
  answers,
  markedIds,
  currentIndex,
  sectionSpent,
  sectionAllowedSeconds,
  onJump
}: Props) {
  const groups = useMemo(
    () =>
      APTITUDE_SECTIONS.map((section) => ({
        section,
        items: questions.flatMap((question, index) => (question.section === section.key ? [{ question, index }] : []))
      })),
    [questions]
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-sm font-semibold text-[var(--ds-text)]">Question palette</h2>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
          {LEGEND.map((entry) => (
            <li key={entry.label} className="flex items-center gap-1.5 text-xs text-[var(--ds-muted)]">
              <span className={cn("relative inline-block h-3.5 w-3.5 shrink-0 rounded border", entry.className)} />
              {entry.label}
            </li>
          ))}
        </ul>
      </div>

      {groups.map(({ section, items }) => {
        const done = items.filter(({ question }) => answers[question.id] != null).length;
        const spent = sectionSpent[section.key];
        const allowed = sectionAllowedSeconds[section.key];
        const over = spent > allowed;

        return (
          <section key={section.key} aria-label={section.label}>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-[var(--ds-text)]">{section.label}</h3>
              <span className="text-xs tabular-nums text-[var(--ds-muted)]">
                {done}/{items.length}
              </span>
            </div>
            <p
              className={cn(
                "mt-1 flex items-center gap-1 text-xs tabular-nums",
                over ? "text-[var(--ds-warning)]" : "text-[var(--ds-muted)]"
              )}
            >
              <AppIcon icon={Clock} size="xs" className={over ? "!text-[var(--ds-warning)]" : undefined} />
              {formatDuration(spent)} / {formatDuration(allowed)} suggested
            </p>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {items.map(({ question, index }) => {
                const answered = answers[question.id] != null;
                const marked = markedIds.has(question.id);
                const current = index === currentIndex;
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => onJump(index)}
                    aria-current={current ? "step" : undefined}
                    aria-label={`Question ${index + 1}, ${answered ? "answered" : "not answered"}${marked ? ", marked for review" : ""}`}
                    className={cn(
                      "relative flex h-9 items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors",
                      current
                        ? "border-[var(--ds-primary)] bg-[var(--ds-primary)] text-[var(--ds-on-primary)]"
                        : answered
                          ? "border-[color:color-mix(in_srgb,var(--ds-primary)_40%,transparent)] bg-[rgba(var(--ds-primary-rgb),0.12)] text-[var(--ds-text)] hover:bg-[rgba(var(--ds-primary-rgb),0.2)]"
                          : "border-[var(--ds-border)] text-[var(--ds-muted)] hover:bg-[var(--ds-surface-hover)]"
                    )}
                  >
                    {index + 1}
                    {marked ? (
                      <span aria-hidden className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-[var(--ds-warning)]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
