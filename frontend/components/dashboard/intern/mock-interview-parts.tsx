import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { Code, MessageSquare, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { INTERVIEW_TYPES, type InterviewType } from "@/lib/data/mock-interview-questions";
import { TARGET_ROLE_PROFILES } from "@/lib/data/role-skill-profiles";

export const TYPE_ICON: Record<InterviewType, LucideIcon> = { hr: Users, behavioral: MessageSquare, technical: Code };

export const typeLabel = (type: InterviewType) => INTERVIEW_TYPES.find((item) => item.key === type)?.label ?? type;

export const roleName = (role?: string | null) => (role && role in TARGET_ROLE_PROFILES ? TARGET_ROLE_PROFILES[role].label : null);

/** Interview type, plus the role when the question was written for one. */
export function QuestionTags({ type, role }: { type: InterviewType; role?: string | null }) {
  const name = roleName(role);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Badge icon={TYPE_ICON[type]} tone="neutral">
        {typeLabel(type)}
      </Badge>
      <Badge tone={name ? "accent" : "neutral"}>{name ?? "General"}</Badge>
    </span>
  );
}

const RING = { size: 112, stroke: 10 };
const RADIUS = (RING.size - RING.stroke) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** A 0-100 score drawn as a ring, with the number and a caption inside. */
export function ScoreRing({ value, caption, color }: { value: number; caption: string; color: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="relative h-28 w-28 shrink-0" role="img" aria-label={`${caption}: ${clamped} out of 100`}>
      <svg viewBox={`0 0 ${RING.size} ${RING.size}`} className="h-full w-full -rotate-90" aria-hidden>
        <circle cx={RING.size / 2} cy={RING.size / 2} r={RADIUS} fill="none" stroke="var(--ds-border)" strokeWidth={RING.stroke} />
        <circle
          cx={RING.size / 2}
          cy={RING.size / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={RING.stroke}
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular-nums leading-none text-[var(--ds-text)]">{clamped}</span>
        <span className="mt-1 text-[11px] text-[var(--ds-muted)]">{caption}</span>
      </span>
    </div>
  );
}

/** Colour for a 0-100 answer score. */
export const scoreColor = (score: number) =>
  score >= 70 ? "var(--ds-success)" : score >= 40 ? "var(--ds-warning)" : "var(--ds-danger)";

/** Brings the top of a new view, or a new question, back on screen if the page was left scrolled past it. */
export function useRevealTop(key: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (element && element.getBoundingClientRect().top < 0) element.scrollIntoView({ block: "start", behavior: "instant" });
  }, [key]);
  return ref;
}
