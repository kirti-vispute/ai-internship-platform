"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { AppIcon } from "@/components/icons/app-icon";
import type { AptitudeProgressPoint } from "@/lib/aptitude-progress";
import { cn } from "@/lib/utils";

type MetricKey = "readiness" | "accuracy" | "score";

const METRICS: Record<
  MetricKey,
  { label: string; title: string; unit: string; value: (point: AptitudeProgressPoint) => number }
> = {
  readiness: { label: "Readiness", title: "Interview readiness", unit: "/100", value: (p) => p.readiness },
  accuracy: { label: "Accuracy", title: "Accuracy", unit: "%", value: (p) => p.accuracy },
  score: {
    label: "Score",
    title: "Score",
    unit: "%",
    value: (p) => (p.maxScore ? Math.round((p.score / p.maxScore) * 100) : 0)
  }
};
const METRIC_KEYS = Object.keys(METRICS) as MetricKey[];

/** Lowest readiness score labelled "Interview Ready" by the scoring engine. */
const INTERVIEW_READY = 61;
const SERIES = "var(--ds-chart-1)";
const PAD = { top: 28, right: 24, bottom: 34, left: 40 };
const TICKS = [0, 25, 50, 75, 100];
const MAX_POINTS = 10;
const TOOLTIP_WIDTH = 184;
const TOOLTIP_HEIGHT = 92;

type Coord = { x: number; y: number };

/** Monotone cubic curve: smooth, and never overshoots the data between two sets. */
function smoothPath(points: Coord[]): string {
  const n = points.length;
  if (n < 2) return "";
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1].x - points[i].x);
    slope.push((points[i + 1].y - points[i].y) / dx[i]);
  }
  const tangent = points.map((_, i) =>
    i === 0 ? slope[0] : i === n - 1 ? slope[n - 2] : slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2
  );
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const norm = a * a + b * b;
    if (norm > 9) {
      const tau = 3 / Math.sqrt(norm);
      tangent[i] = tau * a * slope[i];
      tangent[i + 1] = tau * b * slope[i];
    }
  }
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const third = dx[i] / 3;
    d += ` C${points[i].x + third},${points[i].y + tangent[i] * third} ${points[i + 1].x - third},${
      points[i + 1].y - tangent[i + 1] * third
    } ${points[i + 1].x},${points[i + 1].y}`;
  }
  return d;
}

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function AptitudeProgressChart({ data }: { data: AptitudeProgressPoint[] }) {
  const titleId = useId();
  const gradientId = useId();
  const [metricKey, setMetricKey] = useState<MetricKey>("readiness");
  const [active, setActive] = useState<number | null>(null);
  const [frameRef, width] = useElementWidth<HTMLDivElement>();

  const points = [...data]
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))
    .slice(-MAX_POINTS);
  const n = points.length;
  if (n === 0) return null;

  const metric = METRICS[metricKey];
  const values = points.map(metric.value);
  const latest = values[n - 1];
  const delta = n > 1 ? latest - values[n - 2] : null;
  const best = Math.max(...values);
  const average = Math.round(values.reduce((sum, value) => sum + value, 0) / n);

  const height = width < 480 ? 220 : 270;
  const innerW = Math.max(1, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const xAt = (i: number) => PAD.left + (n === 1 ? innerW / 2 : (i * innerW) / (n - 1));
  const yAt = (v: number) => PAD.top + innerH - (Math.min(100, Math.max(0, v)) / 100) * innerH;
  const coords = values.map((value, i) => ({ x: xAt(i), y: yAt(value) }));
  const line = smoothPath(coords);
  const baseline = yAt(0);
  const area = n > 1 ? `${line} L${coords[n - 1].x},${baseline} L${coords[0].x},${baseline} Z` : "";
  const spacing = n > 1 ? innerW / (n - 1) : innerW;
  const labelEvery = Math.max(1, Math.ceil(44 / spacing));

  const pick = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - 12) / innerW;
    setActive(n === 1 ? 0 : Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1)))));
  };

  const hovered = active === null ? null : { point: points[active], coord: coords[active] };
  const showBelow = hovered ? hovered.coord.y < TOOLTIP_HEIGHT + 28 : false;
  const tooltipLeft = hovered
    ? Math.min(width - TOOLTIP_WIDTH / 2 - 4, Math.max(TOOLTIP_WIDTH / 2 + 4, hovered.coord.x))
    : 0;

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-2xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h4 id={titleId} className="text-sm font-semibold text-[var(--ds-text)]">
            Your progress
          </h4>
          <p className="mt-0.5 text-xs text-[var(--ds-muted)]">{metric.title}, latest set</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-5xl font-bold tracking-tight text-[var(--ds-text)]">
              {latest}
              <span className="ml-1 text-lg font-medium text-[var(--ds-muted)]">{metric.unit}</span>
            </p>
            {delta !== null ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                  delta > 0
                    ? "bg-[var(--ds-success-bg)] text-[var(--ds-success)]"
                    : delta < 0
                      ? "bg-[var(--ds-danger-bg)] text-[var(--ds-danger)]"
                      : "bg-[var(--ds-surface-hover)] text-[var(--ds-text-secondary)]"
                )}
              >
                <AppIcon icon={delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus} size="xs" />
                {delta === 0
                  ? `Same as Set ${points[n - 2].test}`
                  : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} vs Set ${points[n - 2].test}`}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-[var(--ds-muted)]">
            Best {best} · Average {average} · {n} set{n === 1 ? "" : "s"} completed
          </p>
        </div>

        <div role="group" aria-label="Chart metric" className="inline-flex rounded-xl bg-[var(--ds-surface-hover)] p-1">
          {METRIC_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === metricKey}
              onClick={() => {
                setMetricKey(key);
                setActive(null);
              }}
              className={cn(
                "min-h-9 rounded-lg px-3.5 text-sm font-medium transition-colors",
                key === metricKey
                  ? "bg-[var(--ds-card)] text-[var(--ds-text)] shadow-sm"
                  : "text-[var(--ds-muted)] hover:text-[var(--ds-text)]"
              )}
            >
              {METRICS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div ref={frameRef} className="relative mt-5">
        {width > 0 ? (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`${metric.title} across ${n} completed set${n === 1 ? "" : "s"}. Latest ${latest}${metric.unit}.`}
            style={{ touchAction: "pan-y" }}
            className="block overflow-visible"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: SERIES, stopOpacity: 0.24 }} />
                <stop offset="100%" style={{ stopColor: SERIES, stopOpacity: 0 }} />
              </linearGradient>
            </defs>

            {TICKS.map((tick) => (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={yAt(tick)}
                  y2={yAt(tick)}
                  stroke="var(--ds-border)"
                  strokeWidth={1}
                  opacity={tick === 0 ? 1 : 0.7}
                />
                <text
                  x={PAD.left - 10}
                  y={yAt(tick)}
                  textAnchor="end"
                  dominantBaseline="central"
                  className="fill-[var(--ds-muted)] text-xs tabular-nums"
                >
                  {tick}
                </text>
              </g>
            ))}

            {metricKey === "readiness" ? (
              <g>
                <rect
                  x={PAD.left}
                  y={yAt(100)}
                  width={innerW}
                  height={yAt(INTERVIEW_READY) - yAt(100)}
                  style={{ fill: "var(--ds-success)", fillOpacity: 0.06 }}
                />
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={yAt(INTERVIEW_READY)}
                  y2={yAt(INTERVIEW_READY)}
                  stroke="var(--ds-text-secondary)"
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                />
                <text
                  x={PAD.left + 8}
                  y={yAt(INTERVIEW_READY) - 7}
                  stroke="var(--ds-card)"
                  strokeWidth={4}
                  paintOrder="stroke"
                  className="fill-[var(--ds-text-secondary)] text-xs font-medium"
                >
                  Interview ready · {INTERVIEW_READY}
                </text>
              </g>
            ) : null}

            <g key={metricKey}>
              {n > 1 ? (
                <>
                  <path d={area} fill={`url(#${gradientId})`} className="ds-chart-fade" />
                  <path
                    d={line}
                    pathLength={1}
                    fill="none"
                    stroke={SERIES}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="ds-chart-line"
                  />
                </>
              ) : null}
            </g>

            {hovered ? (
              <line
                x1={hovered.coord.x}
                x2={hovered.coord.x}
                y1={PAD.top}
                y2={baseline}
                stroke="var(--ds-border-strong)"
                strokeWidth={1}
              />
            ) : null}

            <circle cx={coords[n - 1].x} cy={coords[n - 1].y} r={13} fill={SERIES} opacity={0.14} />
            {coords.map((coord, i) => (
              <circle
                key={points[i].test}
                cx={coord.x}
                cy={coord.y}
                r={i === active ? 7 : i === n - 1 ? 6 : 5}
                fill={SERIES}
                stroke="var(--ds-card)"
                strokeWidth={2}
              />
            ))}

            {active !== n - 1 ? (
              <text
                x={coords[n - 1].x}
                y={coords[n - 1].y - 18}
                textAnchor="middle"
                className="fill-[var(--ds-text)] text-sm font-semibold tabular-nums"
              >
                {latest}
              </text>
            ) : null}

            {points.map((point, i) =>
              (n - 1 - i) % labelEvery === 0 ? (
                <text
                  key={point.test}
                  x={coords[i].x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[var(--ds-muted)] text-xs"
                >
                  {spacing >= 60 ? `Set ${point.test}` : point.test}
                </text>
              ) : null
            )}

            {spacing < 60 ? (
              <text x={PAD.left - 10} y={height - 10} textAnchor="end" className="fill-[var(--ds-muted)] text-xs">
                Set
              </text>
            ) : null}

            <rect
              x={PAD.left - 12}
              y={0}
              width={innerW + 24}
              height={height - PAD.bottom + 8}
              fill="transparent"
              onPointerMove={pick}
              onPointerDown={pick}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setActive(null);
              }}
            />
            {coords.map((coord, i) => (
              <circle
                key={points[i].test}
                cx={coord.x}
                cy={coord.y}
                r={16}
                fill="transparent"
                role="img"
                tabIndex={0}
                aria-label={`Set ${points[i].test}: readiness ${points[i].readiness}, accuracy ${points[i].accuracy}%, score ${points[i].score} of ${points[i].maxScore}`}
                pointerEvents="none"
                className="outline-none"
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              />
            ))}
          </svg>
        ) : (
          <div style={{ height }} aria-hidden="true" />
        )}

        {hovered ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-card)] p-3 shadow-lg"
            style={{
              width: TOOLTIP_WIDTH,
              left: tooltipLeft,
              top: hovered.coord.y,
              transform: showBelow ? "translate(-50%, 16px)" : "translate(-50%, calc(-100% - 16px))"
            }}
          >
            <p className="text-xs font-medium text-[var(--ds-text-secondary)]">
              Set {hovered.point.test} · {formatDate(hovered.point.completedAt)}
            </p>
            <dl className="mt-2 space-y-1 text-xs">
              {(
                [
                  ["readiness", "Readiness", `${hovered.point.readiness}/100`],
                  ["accuracy", "Accuracy", `${hovered.point.accuracy}%`],
                  ["score", "Marks", `${hovered.point.score}/${hovered.point.maxScore}`]
                ] as const
              ).map(([key, label, value]) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className={key === metricKey ? "font-medium text-[var(--ds-text)]" : "text-[var(--ds-muted)]"}>
                    {label}
                  </dt>
                  <dd className="font-semibold tabular-nums text-[var(--ds-text)]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>

      {n === 1 ? (
        <p className="mt-3 text-xs text-[var(--ds-muted)]">Finish another set to see your trend take shape.</p>
      ) : null}

      <table className="sr-only">
        <caption>{metric.title} by completed set</caption>
        <thead>
          <tr>
            <th scope="col">Set</th>
            <th scope="col">Completed</th>
            <th scope="col">Readiness</th>
            <th scope="col">Accuracy</th>
            <th scope="col">Marks</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.test}>
              <th scope="row">Set {point.test}</th>
              <td>{formatDate(point.completedAt)}</td>
              <td>{point.readiness} of 100</td>
              <td>{point.accuracy}%</td>
              <td>
                {point.score} of {point.maxScore}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
