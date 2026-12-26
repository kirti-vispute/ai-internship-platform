"use client";

import { useEffect, useRef, useState } from "react";
import { CameraTile } from "@/components/dashboard/intern/mock-interview-camera";
import { Button } from "@/components/ui/button";
import {
  buildCalibration,
  CALIBRATION_TARGETS,
  medianFeatures,
  MIN_CALIBRATION_FRAMES,
  weakCalibration,
  type Calibration,
  type CalibrationTarget,
  type Features,
  type GazeFrame
} from "@/lib/gaze-proctor";
import { useFocusTrap } from "@/lib/use-focus-trap";

const SETTLE_MS = 800; // time to move the eyes onto the dot before samples count
const DWELL_MS = 1600;
const MAX_DWELL_MS = 6000; // a slow machine needs longer to collect enough frames

const TARGETS: Record<CalibrationTarget, { left: string; top: string; text: string }> = {
  center: { left: "50%", top: "50%", text: "Look at the dot in the middle of the screen." },
  left: { left: "4%", top: "50%", text: "Now look at the dot on the left edge." },
  right: { left: "96%", top: "50%", text: "Now the dot on the right edge." },
  up: { left: "50%", top: "7%", text: "Now the dot at the top." },
  down: { left: "50%", top: "93%", text: "Last one: the dot at the bottom." }
};

const NOTES = {
  face: "We lost sight of your face. Move into view and look at the dot.",
  eyes: "Your eyes did not seem to move. One more round: look straight at each dot."
};

type Props = {
  stream: MediaStream | null;
  registerSink: (sink: ((frame: GazeFrame) => void) | null) => void;
  onDone: (calibration: Calibration) => void;
  onCancel: () => void;
};

/**
 * Five-point calibration. The candidate looks at the middle and each edge of
 * the screen; the gaze values measured there define what "on screen" means
 * for their camera, distance and monitor.
 */
export function GazeCalibration({ stream, registerSink, onDone, onCancel }: Props) {
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  const [step, setStep] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [note, setNote] = useState<keyof typeof NOTES | null>(null);
  const repeated = useRef(false);
  const done = useRef<Partial<Record<CalibrationTarget, Features>>>({});
  const target = CALIBRATION_TARGETS[step];

  useEffect(() => {
    let startedAt: number | null = null;
    const samples: Features[] = [];
    registerSink((frame) => {
      startedAt ??= frame.t;
      const elapsed = frame.t - startedAt;
      if (elapsed < SETTLE_MS) return;
      if (frame.faces === 1 && frame.blink < 0.5) samples.push({ yaw: frame.yaw, pitch: frame.pitch, gh: frame.gh, gv: frame.gv });
      if (elapsed < SETTLE_MS + DWELL_MS) return;
      if (samples.length < MIN_CALIBRATION_FRAMES && elapsed < SETTLE_MS + MAX_DWELL_MS) return;

      registerSink(null);
      const median = medianFeatures(samples);
      if (!median) {
        setNote("face");
        setAttempt((n) => n + 1);
        return;
      }
      setNote(null);
      done.current[target] = median;
      if (step + 1 < CALIBRATION_TARGETS.length) return setStep(step + 1);
      const targets = done.current as Record<CalibrationTarget, Features>;
      // Asked once only: a second flat run is accepted so nobody is locked out.
      if (!repeated.current && weakCalibration(targets)) {
        repeated.current = true;
        setNote("eyes");
        setStep(0);
        setAttempt((n) => n + 1);
      } else onDone(buildCalibration(targets));
    });
    return () => registerSink(null);
  }, [step, attempt, target, registerSink, onDone]);

  const position = TARGETS[target];
  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Eye tracking calibration"
      className="fixed inset-0 z-[200] bg-[var(--ds-bg)]"
    >
      <div className="absolute left-1/2 top-[18%] w-[min(90vw,28rem)] -translate-x-1/2 text-center">
        <p className="text-lg font-semibold text-[var(--ds-text)]" aria-live="polite">
          {note ? NOTES[note] : position.text}
        </p>
        <p className="mt-1 text-sm text-[var(--ds-muted)]">
          Calibration {step + 1} of {CALIBRATION_TARGETS.length}. Look at each dot the way you normally would.
        </p>
        <Button type="button" size="sm" variant="ghost" className="mt-3" onClick={onCancel}>
          Cancel
        </Button>
      </div>

      <span
        key={`${target}-${attempt}`}
        aria-hidden
        className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--ds-primary)] shadow-[0_0_0_8px_color-mix(in_srgb,var(--ds-primary)_25%,transparent)] motion-safe:animate-pulse"
        style={{ left: position.left, top: position.top }}
      />

      <div className="absolute bottom-4 right-4 w-40 sm:w-52">
        <CameraTile stream={stream} />
      </div>
    </div>
  );
}
