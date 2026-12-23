import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { AppIcon } from "@/components/icons/app-icon";
import { cn } from "@/lib/utils";

export type StatTone = "blue" | "violet" | "emerald" | "amber" | "rose";

const TONE_CLASSES: Record<StatTone, string> = {
  blue: "bg-[color:color-mix(in_srgb,var(--ds-chart-1)_10%,transparent)] text-[var(--ds-chart-1)] ring-1 ring-inset ring-[color:color-mix(in_srgb,var(--ds-chart-1)_20%,transparent)]",
  violet: "bg-[color:color-mix(in_srgb,var(--ds-chart-3)_10%,transparent)] text-[var(--ds-chart-3)] ring-1 ring-inset ring-[color:color-mix(in_srgb,var(--ds-chart-3)_20%,transparent)]",
  emerald: "bg-[color:color-mix(in_srgb,var(--ds-success)_10%,transparent)] text-[var(--ds-success)] ring-1 ring-inset ring-[color:color-mix(in_srgb,var(--ds-success)_20%,transparent)]",
  amber: "bg-[color:color-mix(in_srgb,var(--ds-warning)_10%,transparent)] text-[var(--ds-warning)] ring-1 ring-inset ring-[color:color-mix(in_srgb,var(--ds-warning)_20%,transparent)]",
  rose: "bg-[color:color-mix(in_srgb,var(--ds-danger)_10%,transparent)] text-[var(--ds-danger)] ring-1 ring-inset ring-[color:color-mix(in_srgb,var(--ds-danger)_20%,transparent)]"
};

type SummaryStatCardProps = {
  title: string;
  value: string | number;
  suffix?: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  trend?: { direction: "up" | "down"; label: string };
};

export function SummaryStatCard({ title, value, suffix, hint, icon, tone, trend }: SummaryStatCardProps) {
  return (
    <ScrollReveal variant="fade-up" distance={10}>
      <Card className="ds-stat-card h-full">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="ds-label">{title}</p>
            <p className="ds-stat-value">
              {value}
              {suffix || ""}
            </p>
            {trend ? (
              <p
                className={cn(
                  "mt-2 inline-flex items-center gap-1 text-xs font-semibold",
                  trend.direction === "up" ? "text-[var(--ds-success)]" : "text-[var(--ds-danger)]"
                )}
              >
                {trend.direction === "up" ? "↑" : "↓"} {trend.label}
              </p>
            ) : hint ? (
              <p className="ds-caption mt-2">{hint}</p>
            ) : null}
          </div>
          {icon ? (
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                tone ? TONE_CLASSES[tone] : "ds-stat-icon"
              )}
            >
              <AppIcon icon={icon} size="md" className={tone ? "!text-current" : undefined} />
            </span>
          ) : null}
        </div>
      </Card>
    </ScrollReveal>
  );
}
