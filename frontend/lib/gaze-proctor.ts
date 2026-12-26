import type { CheatingRiskLevel } from "@/lib/aptitude-proctor";

/**
 * Gaze-proctoring logic with no DOM and no ML dependency. The camera hook turns
 * every video frame into a `GazeFrame`; this module decides whether the
 * candidate is looking at the screen and tallies it per interview question.
 *
 * Head pose and eye movement are added into one gaze direction, so a turned head
 * with the eyes still on the screen is fine, and a small nod plus a small eye
 * drop that together miss the screen is not. The "on screen" region is measured
 * per person by having them look at five calibration targets, so it adapts to
 * their screen, distance and camera position.
 */

/**
 * Head angles in degrees (yaw positive towards the candidate's left, pitch
 * positive nodding down) and eye coefficients (gh positive towards their right,
 * gv positive down). Signs were measured on the face model with a drawn face.
 */
export type Features = { yaw: number; pitch: number; gh: number; gv: number };
/** `phone` stays undefined until the phone detector has loaded. */
export type GazeFrame = Features & { t: number; faces: number; blink: number; phone?: boolean };
/** Where the candidate looks, in degrees: h positive to their right, v positive down. */
export type Gaze = { h: number; v: number };

export type GazeState = "on" | "away" | "no-face" | "multiple" | "phone" | "tab";
export type AwayCause = "eyes" | "head" | "eyes-closed" | "down" | "glances";
type Toward = "left" | "right" | "up" | "down";

export const CALIBRATION_TARGETS = ["center", "left", "right", "up", "down"] as const;
export type CalibrationTarget = (typeof CALIBRATION_TARGETS)[number];

export const MIN_CALIBRATION_FRAMES = 8;
export const ENTER_MS = 300; // a new state must persist this long before it counts
export const RECOVER_MS = 300; // ...and so must the return to "on"
export const EVENT_MS = 1500; // sustained away shorter than this is a glance, forgiven on its own
const DELIBERATE_EVENT_MS = 500; // a phone in view or a tab switch is no natural glance
export const EYES_CLOSED_MS = 2000;
export const GAP_MS = 2000; // no frames for this long (tab hidden, camera stall) is untracked, not "on"
const BLINK_CLOSED = 0.5;
const SMOOTH_FRAMES = 5;
// Degrees the eyes turn at a full blendshape score. Approximate; calibration absorbs much of the error.
const EYE_DEG: Gaze = { h: 35, v: 30 };
const PAD_RATIO = 0.35;
// Smallest margin outside the calibrated range before a frame counts as away,
// so sensor noise and small movements are not flagged.
const MIN_PAD: Gaze = { h: 10, v: 8 };
const HEAD_TURNED_DEG = 15; // past this the warning says "face the screen"
const HEAD_LIMIT_DEG = 35; // past this no eye reading puts the gaze back on screen
const HEAD_DOWN_DEG = 18; // a nod this deep counts even when the lids hide the eyes
const MIN_SPREAD_DEG = 8; // left and right dots read closer than this: the eyes did not follow them
// Looks too short to count alone add up when they keep going the same way.
const GLANCE_MS = 400;
const GLANCE_LIMIT = 4;
const GLANCE_WINDOW_MS = 30_000;
const TYPING_GRACE_MS = 2000; // a look down this soon after a key press is at the keyboard

export type Calibration = {
  /** Range of gaze that is still on screen. */
  lo: Gaze;
  hi: Gaze;
  axes: { left: number; right: number; up: number; down: number };
  /** Head pose while looking at the middle of the screen. */
  head: { yaw: number; pitch: number };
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

export function gazeOf({ yaw, pitch, gh, gv }: Features): Gaze {
  return { h: EYE_DEG.h * gh - yaw, v: pitch + EYE_DEG.v * gv };
}

/** Median of each value on its own, which ignores the odd bad landmark fit. */
function middle(frames: Features[]): Features {
  const median = (key: keyof Features) => {
    const sorted = frames.map((frame) => frame[key]).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };
  return { yaw: median("yaw"), pitch: median("pitch"), gh: median("gh"), gv: median("gv") };
}

export function medianFeatures(frames: Features[]): Features | null {
  return frames.length < MIN_CALIBRATION_FRAMES ? null : middle(frames);
}

export function buildCalibration(targets: Record<CalibrationTarget, Features>): Calibration {
  const points = CALIBRATION_TARGETS.map((target) => gazeOf(targets[target]));
  const range = (key: keyof Gaze) => {
    const values = points.map((point) => point[key]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * PAD_RATIO, MIN_PAD[key]);
    return [min - pad, max + pad];
  };
  const [left, right] = range("h");
  const [top, bottom] = range("v");
  return {
    lo: { h: left, v: top },
    hi: { h: right, v: bottom },
    axes: { left: gazeOf(targets.left).h, right: gazeOf(targets.right).h, up: gazeOf(targets.up).v, down: gazeOf(targets.down).v },
    head: { yaw: targets.center.yaw, pitch: targets.center.pitch }
  };
}

/** True when the left and right dots read nearly alike, so the run is worth repeating. */
export function weakCalibration(targets: Record<CalibrationTarget, Features>): boolean {
  return Math.abs(gazeOf(targets.right).h - gazeOf(targets.left).h) < MIN_SPREAD_DEG;
}

/** Where the candidate looks relative to the calibrated screen: -1..1 on each axis, 0 is the centre. */
export function gazePoint(features: Features, cal: Calibration): { x: number; y: number } {
  const span = (a: number, b: number) => (Math.abs(b - a) < 3 ? 3 * (Math.sign(b - a) || 1) : b - a);
  const { left, right, up, down } = cal.axes;
  const { h, v } = gazeOf(features);
  const x = (2 * (h - (left + right) / 2)) / span(left, right);
  const y = (2 * (v - (up + down) / 2)) / span(up, down);
  return { x: clamp(x, -1.6, 1.6), y: clamp(y, -1.6, 1.6) };
}

type Raw = { state: GazeState; cause?: AwayCause; toward?: Toward };

/** Instant reading of one frame, or null when the eyes are shut and gaze values cannot be trusted. */
export function classifyFrame(frame: GazeFrame, cal: Calibration): Raw | null {
  // A phone outranks the rest: it may well be what is hiding the face.
  if (frame.phone) return { state: "phone" };
  if (frame.faces === 0) return { state: "no-face" };
  if (frame.faces > 1) return { state: "multiple" };
  const turn = Math.abs(frame.yaw - cal.head.yaw);
  const nod = frame.pitch - cal.head.pitch; // positive is down
  // Lowered or shut lids leave the eye reading useless; only the head can speak then.
  if (frame.blink > BLINK_CLOSED) return nod > HEAD_DOWN_DEG ? { state: "away", cause: "down" } : null;
  const { h, v } = gazeOf(frame);
  // Down is where a phone or notes sit out of camera view, so it is reported on its own.
  if (v > cal.hi.v) return { state: "away", cause: "down" };
  if (turn > HEAD_LIMIT_DEG || Math.abs(nod) > HEAD_LIMIT_DEG) return { state: "away", cause: "head" };
  if (h < cal.lo.h || h > cal.hi.h || v < cal.lo.v) {
    return { state: "away", cause: turn > HEAD_TURNED_DEG || Math.abs(nod) > HEAD_TURNED_DEG ? "head" : "eyes" };
  }
  return { state: "on" };
}

/** Which way a look left the screen, so repeats of the same peek can be told from wandering eyes. */
function towardOf(frame: Features, cal: Calibration): Toward {
  const { h, v } = gazeOf(frame);
  if (v > cal.hi.v || frame.pitch - cal.head.pitch > HEAD_DOWN_DEG) return "down";
  if (v < cal.lo.v) return "up";
  return h > (cal.lo.h + cal.hi.h) / 2 ? "right" : "left";
}

export type GazeEvent = { state: Exclude<GazeState, "on">; cause?: AwayCause; atMs: number; durationMs: number };
type Tally = Record<GazeState, number>;
type Segment = { startMs: number; endMs: number; ms: Tally; events: GazeEvent[] };
type Run = Raw & { start: number };
type Glance = { toward: Toward; start: number; ms: number };

export type LiveGaze = {
  state: GazeState;
  cause?: AwayCause;
  /** How long the current non-"on" state has lasted. */
  sinceMs: number;
  point: { x: number; y: number } | null;
};

const emptyTally = (): Tally => ({ on: 0, away: 0, "no-face": 0, multiple: 0, phone: 0, tab: 0 });

export class GazeSession {
  private run: Run | null = null;
  private candidate: Run | null = null;
  private closedSince: number | null = null;
  private lastT: number;
  private current = 0;
  private segments: Segment[];
  private recent: Features[] = [];
  private glances: Glance[] = [];
  private typedAt = -Infinity;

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
      this.recent = [];
    }
    this.lastT = frame.t;

    const seen = this.smooth(frame);
    let raw = classifyFrame(seen, this.cal);
    if (raw) {
      this.closedSince = null;
    } else {
      this.closedSince ??= frame.t;
      if (frame.t - this.closedSince >= EYES_CLOSED_MS) raw = { state: "away", cause: "eyes-closed" };
    }
    if (raw) {
      if (raw.state === "away" && raw.cause !== "eyes-closed") raw.toward = towardOf(seen, this.cal);
      this.step(raw, frame.t);
    }

    const run = this.run;
    return {
      state: run?.state ?? "on",
      cause: run?.cause,
      sinceMs: run && run.state !== "on" ? frame.t - run.start : 0,
      point: frame.faces === 1 ? gazePoint(seen, this.cal) : null
    };
  }

  /** The candidate pressed a key: a short look down right after is at the keyboard. */
  typed(t: number) {
    this.typedAt = t;
  }

  /** Start tallying into the next question's bucket. Segments are indexed from 0. */
  setSegment(index: number, t: number) {
    if (index === this.current) return;
    this.closeRun(t);
    if (this.candidate) this.candidate.start = Math.max(this.candidate.start, t);
    this.segments[this.current].endMs = t;
    this.current = index;
    this.segments[index] ??= { startMs: t, endMs: t, ms: emptyTally(), events: [] };
    this.glances = [];
  }

  /** No frames arrive while the tab is hidden, so the page reports that absence itself. */
  leftTab(fromMs: number, toMs: number) {
    this.closeRun(fromMs);
    this.run = this.candidate = null;
    this.closedSince = null;
    this.recent = [];
    this.glances = [];
    addRun(this.segments[this.current], { state: "tab", start: fromMs }, toMs);
    this.lastT = toMs;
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

  /** Readings from the last few usable frames, so one jittery frame cannot fake or break a look-away. */
  private smooth(frame: GazeFrame): GazeFrame {
    if (frame.faces !== 1) this.recent = [];
    if (frame.faces !== 1 || frame.blink > BLINK_CLOSED) return frame;
    this.recent = [...this.recent.slice(1 - SMOOTH_FRAMES), frame];
    return { ...frame, ...middle(this.recent) };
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
      const ended = { ...this.run };
      this.closeRun(this.candidate.start);
      this.countGlance(ended, this.candidate.start);
      this.run = this.candidate;
      this.candidate = null;
    }
  }

  /** One short look away is forgiven; the fourth the same way within half a minute is not. */
  private countGlance({ toward, start }: Run, endMs: number) {
    const ms = endMs - start;
    // Looking up is how people think, so it never adds up.
    if (!toward || toward === "up" || ms < GLANCE_MS || ms >= EVENT_MS) return;
    if (toward === "down" && this.typedAt >= start - TYPING_GRACE_MS) return;
    this.glances = this.glances.filter((glance) => endMs - glance.start < GLANCE_WINDOW_MS);
    this.glances.push({ toward, start, ms });
    const same = this.glances.filter((glance) => glance.toward === toward);
    if (same.length < GLANCE_LIMIT) return;

    this.glances = this.glances.filter((glance) => glance.toward !== toward);
    const segment = this.segments[this.current];
    const durationMs = same.reduce((sum, glance) => sum + glance.ms, 0);
    // Each was tallied as time on screen when it ended.
    segment.ms.on -= durationMs;
    segment.ms.away += durationMs;
    segment.events.push({ state: "away", cause: "glances", atMs: same[0].start - segment.startMs, durationMs });
  }

  private closeRun(endMs: number) {
    if (!this.run || endMs <= this.run.start) return;
    addRun(this.segments[this.current], this.run, endMs);
    this.run.start = endMs;
  }
}

function addRun(segment: Segment, run: Run, endMs: number) {
  const durationMs = endMs - run.start;
  const deliberate = run.state === "phone" || run.state === "tab";
  if (run.state !== "on" && durationMs >= (deliberate ? DELIBERATE_EVENT_MS : EVENT_MS)) {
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
  phoneEvents: number;
  tabSwitches: number;
  /** Every sustained event of any kind: the candidate's warning count. */
  violations: number;
  latest: GazeEvent | null;
  segments: SegmentSummary[];
  riskScore: number;
  riskLevel: CheatingRiskLevel;
  flags: string[];
};

const MIN_TRACKED_MS = 3000;
const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const trackedOf = (ms: Tally) => Object.values(ms).reduce((sum, value) => sum + value, 0);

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
  const count = (state: GazeState) => events.filter((event) => event.state === state).length;
  const multipleFaceEvents = count("multiple");
  const phoneEvents = count("phone");
  const tabSwitches = count("tab");
  const glancePatterns = awayEvents.filter((event) => event.cause === "glances").length;
  const awayPct = pct(total.away, trackedMs);
  const noFacePct = pct(total["no-face"], trackedMs);

  const flags: string[] = [];
  if (awayPct >= 25) flags.push("looking_away_often");
  if (longestAwayMs >= 8000) flags.push("long_look_away");
  if (noFacePct >= 10) flags.push("face_not_visible");
  if (multipleFaceEvents > 0) flags.push("multiple_faces");
  if (phoneEvents > 0) flags.push("phone_detected");
  if (tabSwitches > 0) flags.push("left_tab");
  if (awayEvents.filter((event) => event.cause === "down").length >= 2) flags.push("looking_down");
  if (glancePatterns > 0) flags.push("repeated_glances");

  const enough = trackedMs >= MIN_TRACKED_MS;
  const incidents =
    25 * multipleFaceEvents + 30 * phoneEvents + 10 * tabSwitches + 10 * glancePatterns + (longestAwayMs >= 8000 ? 10 : 0);
  const riskScore = enough ? Math.min(100, Math.round(1.2 * awayPct + noFacePct + incidents)) : 0;

  return {
    trackedMs,
    eyeContactPct: enough ? Math.round(pct(total.on, trackedMs)) : null,
    awayEvents: awayEvents.length,
    longestAwayMs,
    noFaceMs: total["no-face"],
    multipleFaceEvents,
    phoneEvents,
    tabSwitches,
    violations: events.length,
    latest: events[events.length - 1] ?? null,
    segments: summaries,
    riskScore,
    riskLevel: riskScore >= 50 ? "High" : riskScore >= 25 ? "Medium" : "Low",
    flags
  };
}

/**
 * Debounces the phone detector: two hits in a row report a phone, two misses clear it,
 * so one bad detector frame neither accuses anyone nor splits one sighting in two.
 */
export function createPhoneLatch() {
  let seen = false;
  let streak = 0;
  return (found: boolean) => {
    streak = found === seen ? 0 : streak + 1;
    if (streak === 2) {
      seen = found;
      streak = 0;
    }
    return seen;
  };
}

const WARNING_TEXT: Record<Exclude<GazeState, "on"> | AwayCause, string> = {
  away: "Look back at the screen.",
  eyes: "Look back at the screen.",
  head: "Face the screen again.",
  down: "You are looking down. Keep phones and notes out of reach.",
  glances: "You keep glancing away. Keep your eyes on the screen.",
  "eyes-closed": "Keep your eyes on the screen.",
  "no-face": "Your face is not visible. Move back into the camera view.",
  multiple: "Only you should be in the camera view.",
  phone: "A phone is in view. Put it away.",
  tab: "You left the interview tab. Stay on this page."
};

/**
 * What the screen says when the n-th sustained violation is counted. The page also
 * plays a warning sound; nothing is read aloud.
 */
export function warningFor(event: Pick<GazeEvent, "state" | "cause">, strike: number): string {
  const text = WARNING_TEXT[event.cause ?? event.state];
  return strike >= 3 ? `${text} Repeated warnings are noted in your report.` : text;
}
