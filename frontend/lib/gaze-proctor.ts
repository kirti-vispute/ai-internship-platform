import type { CheatingRiskLevel } from "@/lib/aptitude-proctor";

/**
 * Gaze-proctoring logic with no DOM and no ML dependency. The camera hook turns
 * every video frame into a `GazeFrame`; this module decides whether the
 * candidate is looking at the screen and tallies it per interview question.
 *
 * Nothing here assumes the sign convention of the model's left/right or
 * up/down. The "on screen" region is measured per person by having them look
 * at five calibration targets, so it adapts to their screen, distance and
 * camera position.
 */

export type Features = { yaw: number; pitch: number; gh: number; gv: number };
export type GazeFrame = Features & { t: number; faces: number; blink: number };

export type GazeState = "on" | "away" | "no-face" | "multiple";
export type AwayCause = "eyes" | "head" | "eyes-closed";

export const CALIBRATION_TARGETS = ["center", "left", "right", "up", "down"] as const;
export type CalibrationTarget = (typeof CALIBRATION_TARGETS)[number];

export const MIN_CALIBRATION_FRAMES = 8;
export const ENTER_MS = 300; // a new state must persist this long before it counts
export const RECOVER_MS = 300; // ...and so must the return to "on"
export const EVENT_MS = 1500; // sustained away shorter than this is a natural glance and is forgiven
export const EYES_CLOSED_MS = 2000;
export const GAP_MS = 2000; // no frames for this long (tab hidden, camera stall) is untracked, not "on"
const BLINK_CLOSED = 0.5;
const PAD_RATIO = 0.35;
// Smallest margin outside the calibrated range before a frame counts as away,
// so sensor noise and small head movements are not flagged.
const MIN_PAD: Features = { yaw: 10, pitch: 10, gh: 0.12, gv: 0.15 };
const KEYS: (keyof Features)[] = ["yaw", "pitch", "gh", "gv"];

export type Calibration = {
  lo: Features;
  hi: Features;
  axes: { left: number; right: number; up: number; down: number };
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Eye-direction and blink coefficients from MediaPipe face blendshapes (0 to 1 each). */
export function blendshapeGaze(scores: Record<string, number>): { gh: number; gv: number; blink: number } {
  const s = (name: string) => scores[name] ?? 0;
  const towardRight = (s("eyeLookInLeft") + s("eyeLookOutRight")) / 2;
  const towardLeft = (s("eyeLookOutLeft") + s("eyeLookInRight")) / 2;
  const up = (s("eyeLookUpLeft") + s("eyeLookUpRight")) / 2;
  const down = (s("eyeLookDownLeft") + s("eyeLookDownRight")) / 2;
  return { gh: towardRight - towardLeft, gv: down - up, blink: (s("eyeBlinkLeft") + s("eyeBlinkRight")) / 2 };
}

/** Head yaw and pitch in degrees from a 4x4 face transform stored column-major. */
export function headAngles(m: ArrayLike<number>): { yaw: number; pitch: number } {
  const yaw = toDeg(Math.asin(clamp(-m[2], -1, 1)));
  let pitch = toDeg(Math.atan2(m[6], m[10]));
  // Some camera/model frames are flipped half a turn about X; fold so "facing the screen" is near 0.
  if (pitch > 90) pitch -= 180;
  if (pitch < -90) pitch += 180;
  return { yaw, pitch };
}

export function medianFeatures(frames: Features[]): Features | null {
  if (frames.length < MIN_CALIBRATION_FRAMES) return null;
  const median = (key: keyof Features) => {
    const sorted = frames.map((frame) => frame[key]).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };
  return { yaw: median("yaw"), pitch: median("pitch"), gh: median("gh"), gv: median("gv") };
}

export function buildCalibration(targets: Record<CalibrationTarget, Features>): Calibration {
  const lo = {} as Features;
  const hi = {} as Features;
  for (const key of KEYS) {
    const values = CALIBRATION_TARGETS.map((target) => targets[target][key]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * PAD_RATIO, MIN_PAD[key]);
    lo[key] = min - pad;
    hi[key] = max + pad;
  }
  return {
    lo,
    hi,
    axes: { left: targets.left.gh, right: targets.right.gh, up: targets.up.gv, down: targets.down.gv }
  };
}

/** Where the eyes point relative to the calibrated screen: -1..1 on each axis, 0 is the centre. */
export function gazePoint(features: Features, cal: Calibration): { x: number; y: number } {
  const span = (a: number, b: number) => (Math.abs(b - a) < 0.1 ? 0.1 * (Math.sign(b - a) || 1) : b - a);
  const { left, right, up, down } = cal.axes;
  const x = (2 * (features.gh - (left + right) / 2)) / span(left, right);
  const y = (2 * (features.gv - (up + down) / 2)) / span(up, down);
  return { x: clamp(x, -1.6, 1.6), y: clamp(y, -1.6, 1.6) };
}

type Raw = { state: GazeState; cause?: AwayCause };

/** Instant reading of one frame, or null when the eyes are shut and gaze values cannot be trusted. */
export function classifyFrame(frame: GazeFrame, cal: Calibration): Raw | null {
  if (frame.faces === 0) return { state: "no-face" };
  if (frame.faces > 1) return { state: "multiple" };
  if (frame.blink > BLINK_CLOSED) return null;
  const outside = (key: keyof Features) => frame[key] < cal.lo[key] || frame[key] > cal.hi[key];
  if (outside("yaw") || outside("pitch")) return { state: "away", cause: "head" };
  if (outside("gh") || outside("gv")) return { state: "away", cause: "eyes" };
  return { state: "on" };
}

export type GazeEvent = { state: Exclude<GazeState, "on">; cause?: AwayCause; atMs: number; durationMs: number };
type Tally = Record<GazeState, number>;
type Segment = { startMs: number; endMs: number; ms: Tally; events: GazeEvent[] };
type Run = Raw & { start: number };

export type LiveGaze = {
  state: GazeState;
  cause?: AwayCause;
  /** How long the current non-"on" state has lasted. */
  sinceMs: number;
  point: { x: number; y: number } | null;
};

const emptyTally = (): Tally => ({ on: 0, away: 0, "no-face": 0, multiple: 0 });

export class GazeSession {
  private run: Run | null = null;
  private candidate: Run | null = null;
  private closedSince: number | null = null;
  private lastT: number;
  private current = 0;
  private segments: Segment[];

  constructor(
    private cal: Calibration,
    startMs: number
  ) {
    this.lastT = startMs;
    this.segments = [{ startMs, endMs: startMs, ms: emptyTally(), events: [] }];
  }

  push(frame: GazeFrame): LiveGaze {
    if (this.run && frame.t - this.lastT > GAP_MS) {
      this.closeRun(this.lastT);
      this.run = null;
      this.candidate = null;
    }
    this.lastT = frame.t;

    let raw = classifyFrame(frame, this.cal);
    if (raw) {
      this.closedSince = null;
    } else {
      this.closedSince ??= frame.t;
      if (frame.t - this.closedSince >= EYES_CLOSED_MS) raw = { state: "away", cause: "eyes-closed" };
    }
    if (raw) this.step(raw, frame.t);

    const run = this.run;
    return {
      state: run?.state ?? "on",
      cause: run?.cause,
      sinceMs: run && run.state !== "on" ? frame.t - run.start : 0,
      point: frame.faces === 1 ? gazePoint(frame, this.cal) : null
    };
  }

  /** Start tallying into the next question's bucket. Segments are indexed from 0. */
  setSegment(index: number, t: number) {
    if (index === this.current) return;
    this.closeRun(t);
    if (this.candidate) this.candidate.start = Math.max(this.candidate.start, t);
    this.segments[this.current].endMs = t;
    this.current = index;
    this.segments[index] ??= { startMs: t, endMs: t, ms: emptyTally(), events: [] };
  }

  /** Totals so far, including the run in progress, without ending the session. */
  snapshot(): GazeReport {
    const segments = this.segments.map((segment, i) => {
      if (i !== this.current || !this.run) return segment;
      const copy = { ...segment, ms: { ...segment.ms }, events: [...segment.events] };
      addRun(copy, this.run, this.lastT);
      return copy;
    });
    return summarizeGaze(segments);
  }

  finish(t: number): GazeReport {
    this.closeRun(t);
    this.run = null;
    this.segments[this.current].endMs = t;
    return summarizeGaze(this.segments);
  }

  private step(raw: Raw, t: number) {
    if (!this.run) {
      this.run = { ...raw, start: t };
      return;
    }
    if (raw.state === this.run.state) {
      this.candidate = null;
      return;
    }
    if (this.candidate?.state !== raw.state) this.candidate = { ...raw, start: t };
    if (t - this.candidate.start >= (raw.state === "on" ? RECOVER_MS : ENTER_MS)) {
      this.closeRun(this.candidate.start);
      this.run = this.candidate;
      this.candidate = null;
    }
  }

  private closeRun(endMs: number) {
    if (!this.run || endMs <= this.run.start) return;
    addRun(this.segments[this.current], this.run, endMs);
    this.run.start = endMs;
  }
}

function addRun(segment: Segment, run: Run, endMs: number) {
  const durationMs = endMs - run.start;
  if (run.state !== "on" && durationMs >= EVENT_MS) {
    segment.ms[run.state] += durationMs;
    segment.events.push({ state: run.state, cause: run.cause, atMs: run.start - segment.startMs, durationMs });
  } else {
    segment.ms.on += durationMs;
  }
}

export type SegmentSummary = {
  trackedMs: number;
  eyeContactPct: number | null;
  awayMs: number;
  events: GazeEvent[];
  durationMs: number;
};

export type GazeReport = {
  trackedMs: number;
  /** Share of tracked time spent looking at the screen; null until there is enough data. */
  eyeContactPct: number | null;
  awayEvents: number;
  longestAwayMs: number;
  noFaceMs: number;
  multipleFaceEvents: number;
  segments: SegmentSummary[];
  riskScore: number;
  riskLevel: CheatingRiskLevel;
  flags: string[];
};

const MIN_TRACKED_MS = 3000;
const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const trackedOf = (ms: Tally) => ms.on + ms.away + ms["no-face"] + ms.multiple;

export function summarizeGaze(segments: Segment[]): GazeReport {
  const total = emptyTally();
  const events: GazeEvent[] = [];
  const summaries: SegmentSummary[] = segments.map((segment) => {
    (Object.keys(total) as GazeState[]).forEach((key) => (total[key] += segment.ms[key]));
    events.push(...segment.events);
    const trackedMs = trackedOf(segment.ms);
    return {
      trackedMs,
      eyeContactPct: trackedMs >= MIN_TRACKED_MS ? Math.round(pct(segment.ms.on, trackedMs)) : null,
      awayMs: trackedMs - segment.ms.on,
      events: segment.events,
      durationMs: Math.max(segment.endMs - segment.startMs, trackedMs)
    };
  });

  const trackedMs = trackedOf(total);
  const awayEvents = events.filter((event) => event.state === "away");
  const longestAwayMs = Math.max(0, ...awayEvents.map((event) => event.durationMs));
  const multipleFaceEvents = events.filter((event) => event.state === "multiple").length;
  const awayPct = pct(total.away, trackedMs);
  const noFacePct = pct(total["no-face"], trackedMs);

  const flags: string[] = [];
  if (awayPct >= 25) flags.push("looking_away_often");
  if (longestAwayMs >= 8000) flags.push("long_look_away");
  if (noFacePct >= 10) flags.push("face_not_visible");
  if (multipleFaceEvents > 0) flags.push("multiple_faces");

  const enough = trackedMs >= MIN_TRACKED_MS;
  const riskScore = enough
    ? Math.min(100, Math.round(1.2 * awayPct + noFacePct + 25 * multipleFaceEvents + (longestAwayMs >= 8000 ? 10 : 0)))
    : 0;

  return {
    trackedMs,
    eyeContactPct: enough ? Math.round(pct(total.on, trackedMs)) : null,
    awayEvents: awayEvents.length,
    longestAwayMs,
    noFaceMs: total["no-face"],
    multipleFaceEvents,
    segments: summaries,
    riskScore,
    riskLevel: riskScore >= 50 ? "High" : riskScore >= 25 ? "Medium" : "Low",
    flags
  };
}
