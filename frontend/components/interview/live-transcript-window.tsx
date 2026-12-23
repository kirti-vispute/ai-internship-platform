"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Download, GripHorizontal, Minus, Plus, Trash2, X } from "lucide-react";
import type { SpeechTranscriptionState } from "@/lib/use-speech-transcription";

export type TranscriptLine = {
  key: string;
  speaker: string;
  self: boolean;
  text: string;
  final: boolean;
  at: number;
};

type Props = {
  lines: TranscriptLine[];
  state: SpeechTranscriptionState;
  micMuted: boolean;
  micReady: boolean;
  onClose: () => void;
  onClear: () => void;
};

const WIDTH = 340;
const MARGIN = 8;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function formatClock(at: number) {
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function statusText(state: SpeechTranscriptionState, micMuted: boolean, micReady: boolean) {
  if (state === "unsupported") return "Speech recognition is not supported in this browser. Use Chrome or Edge.";
  if (state === "denied") return "Microphone permission denied. Allow it to transcribe your speech.";
  if (state === "error") return "Speech recognition hit an error. Retrying when you speak.";
  if (!micReady) return "Microphone unavailable: others' speech still shows, yours is not captured.";
  if (micMuted) return "You are muted: your speech is not transcribed.";
  if (state === "listening") return "Listening (English)";
  return "Starting…";
}

/**
 * Draggable floating window showing the live English transcript of everyone in
 * the room. Dragging uses pointer events on the title bar, and the window is
 * kept inside the viewport.
 */
export function LiveTranscriptWindow({ lines, state, micMuted, micReady, onClose, onClear }: Props) {
  const windowRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);
  const stickToBottomRef = useRef(true);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  // Initial placement: bottom-left, above the control bar.
  useLayoutEffect(() => {
    if (position) return;
    const height = windowRef.current?.offsetHeight ?? 380;
    setPosition({
      x: MARGIN + 8,
      y: Math.max(MARGIN, window.innerHeight - height - 120)
    });
  }, [position]);

  const keepInViewport = useCallback(() => {
    setPosition((prev) => {
      if (!prev || !windowRef.current) return prev;
      const { offsetWidth, offsetHeight } = windowRef.current;
      return {
        x: clamp(prev.x, MARGIN, window.innerWidth - offsetWidth - MARGIN),
        y: clamp(prev.y, MARGIN, window.innerHeight - offsetHeight - MARGIN)
      };
    });
  }, []);

  useEffect(() => {
    window.addEventListener("resize", keepInViewport);
    return () => window.removeEventListener("resize", keepInViewport);
  }, [keepInViewport]);

  useEffect(() => {
    keepInViewport();
  }, [collapsed, keepInViewport]);

  useEffect(() => {
    const list = listRef.current;
    if (list && stickToBottomRef.current) list.scrollTop = list.scrollHeight;
  }, [lines, collapsed]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    if (!position) return;
    dragRef.current = { dx: event.clientX - position.x, dy: event.clientY - position.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !windowRef.current) return;
    const { offsetWidth, offsetHeight } = windowRef.current;
    setPosition({
      x: clamp(event.clientX - drag.dx, MARGIN, window.innerWidth - offsetWidth - MARGIN),
      y: clamp(event.clientY - drag.dy, MARGIN, window.innerHeight - offsetHeight - MARGIN)
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Keyboard alternative to dragging: arrow keys nudge the focused title bar.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 48 : 16;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step]
    };
    const move = delta[event.key];
    if (!move || !position || !windowRef.current) return;
    event.preventDefault();
    const { offsetWidth, offsetHeight } = windowRef.current;
    setPosition({
      x: clamp(position.x + move[0], MARGIN, window.innerWidth - offsetWidth - MARGIN),
      y: clamp(position.y + move[1], MARGIN, window.innerHeight - offsetHeight - MARGIN)
    });
  };

  const handleDownload = () => {
    const finals = lines.filter((line) => line.final || line.text);
    const body = finals.map((line) => `[${formatClock(line.at)}] ${line.speaker}: ${line.text}`).join("\n");
    const blob = new Blob([body || "No transcript captured."], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "interview-transcript.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      ref={windowRef}
      role="region"
      aria-label="Live transcript"
      style={{
        width: `min(${WIDTH}px, calc(100vw - ${MARGIN * 2}px))`,
        left: position?.x ?? MARGIN,
        top: position?.y ?? MARGIN,
        visibility: position ? "visible" : "hidden"
      }}
      className="fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-[var(--ds-border-strong)] bg-[var(--ds-modal)] text-[var(--ds-text)] shadow-2xl"
    >
      <div
        tabIndex={0}
        aria-label="Transcript window title bar. Drag, or use arrow keys to move."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="flex cursor-grab touch-none select-none items-center gap-2 border-b border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 py-2 active:cursor-grabbing"
      >
        <GripHorizontal className="h-4 w-4 shrink-0 text-[var(--ds-muted)]" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">Live transcript</p>
          <p className="flex items-center gap-1.5 truncate text-[11px] text-[var(--ds-muted)]">
            <span
              aria-hidden
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                state === "listening" && !micMuted && micReady ? "animate-pulse bg-[var(--ds-success)]" : "bg-[var(--ds-muted)]"
              }`}
            />
            {statusText(state, micMuted, micReady)}
          </p>
        </div>
        <HeaderButton label="Download transcript" onClick={handleDownload} icon={Download} />
        <HeaderButton label="Clear transcript" onClick={onClear} icon={Trash2} />
        <HeaderButton
          label={collapsed ? "Expand transcript" : "Collapse transcript"}
          onClick={() => setCollapsed((value) => !value)}
          icon={collapsed ? Plus : Minus}
        />
        <HeaderButton label="Close transcript" onClick={onClose} icon={X} />
      </div>

      {collapsed ? null : (
        <div
          ref={listRef}
          role="log"
          aria-live="polite"
          onScroll={(event) => {
            const el = event.currentTarget;
            stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
          }}
          className="h-72 space-y-3 overflow-y-auto px-3 py-3"
        >
          {lines.length === 0 ? (
            <p className="pt-10 text-center text-sm text-[var(--ds-muted)]">
              Nothing said yet. Speech from everyone in the room appears here as it is spoken.
            </p>
          ) : (
            lines.map((line) => (
              <div key={line.key} className={line.self ? "text-right" : "text-left"}>
                <p className="text-[11px] text-[var(--ds-muted)]">
                  <span className={`font-semibold ${line.self ? "text-[var(--ds-primary-text)]" : "text-[var(--ds-accent)]"}`}>
                    {line.speaker}
                  </span>{" "}
                  · {formatClock(line.at)}
                </p>
                <p
                  className={`mt-0.5 inline-block max-w-[92%] rounded-xl px-3 py-1.5 text-left text-sm ${
                    line.self
                      ? "bg-[var(--ds-info-bg)] text-[var(--ds-text)]"
                      : "bg-[var(--ds-surface-raised)] text-[var(--ds-text)]"
                  } ${line.final ? "" : "italic opacity-70"}`}
                >
                  {line.text}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function HeaderButton({
  label,
  onClick,
  icon: Icon
}: {
  label: string;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ds-text-secondary)] hover:bg-[var(--ds-hover)] hover:text-[var(--ds-text)]"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
