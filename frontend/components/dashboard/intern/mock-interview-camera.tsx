"use client";

import { useEffect, useRef } from "react";
import type { GazeState } from "@/lib/gaze-proctor";
import { cn } from "@/lib/utils";

export const GAZE_STATE_UI: Record<GazeState, { label: string; color: string }> = {
  on: { label: "Eyes on screen", color: "var(--ds-success)" },
  away: { label: "Looking away", color: "var(--ds-warning)" },
  "no-face": { label: "Face not visible", color: "var(--ds-danger)" },
  multiple: { label: "More than one face", color: "var(--ds-danger)" },
  phone: { label: "Phone in view", color: "var(--ds-danger)" },
  tab: { label: "Left the tab", color: "var(--ds-danger)" }
};

/** Mirrored webcam preview with the current proctor state on top. */
export function CameraTile({ stream, state, className }: { stream: MediaStream | null; state?: GazeState; className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (video) video.srcObject = stream;
  }, [stream]);
  const ui = state ? GAZE_STATE_UI[state] : null;

  return (
    <div className={cn("relative aspect-[4/3] w-full max-w-xs overflow-hidden rounded-xl border border-[var(--ds-border)] bg-black", className)}>
      <video ref={videoRef} autoPlay muted playsInline aria-label="Your camera preview" className="h-full w-full -scale-x-100 object-cover" />
      {ui ? (
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: ui.color }} />
          {ui.label}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Where the eyes point, on the same scale as the calibration: the dashed box is
 * the calibrated screen, so a dot outside it is a look away.
 */
export function GazeMap({ point, state }: { point: { x: number; y: number } | null; state: GazeState }) {
  const color = GAZE_STATE_UI[state].color;
  return (
    <div
      role="img"
      aria-label={point ? "Live gaze position relative to your screen" : "Gaze position unavailable"}
      className="relative aspect-[4/3] w-full max-w-xs overflow-hidden rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)]"
    >
      <div className="absolute inset-[18.75%] rounded-md border border-dashed border-[var(--ds-border-strong)]" />
      {point ? (
        <span
          className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full shadow transition-[left,top] duration-200 ease-linear"
          style={{ left: `${50 + point.x * 31.25}%`, top: `${50 + point.y * 31.25}%`, background: color }}
        />
      ) : null}
    </div>
  );
}
