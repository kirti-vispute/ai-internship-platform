import { describe, expect, test } from "vitest";
import {
  blendshapeGaze,
  buildCalibration,
  classifyFrame,
  gazePoint,
  GazeSession,
  headAngles,
  medianFeatures,
  type Calibration,
  type Features,
  type GazeFrame
} from "@/lib/gaze-proctor";

const CENTER: Features = { yaw: 0, pitch: 0, gh: 0, gv: 0 };
// A person who reaches the screen edges mostly with their eyes.
const cal: Calibration = buildCalibration({
  center: CENTER,
  left: { ...CENTER, gh: -0.3 },
  right: { ...CENTER, gh: 0.3 },
  up: { ...CENTER, gv: -0.2 },
  down: { ...CENTER, gv: 0.2 }
});

const frame = (t: number, patch: Partial<GazeFrame> = {}): GazeFrame => ({
  t,
  faces: 1,
  blink: 0,
  ...CENTER,
  ...patch
});

/** Feeds `seconds` of frames at 10 fps; returns the time after the last frame. */
function feed(session: GazeSession, from: number, seconds: number, patch: Partial<GazeFrame> = {}) {
  let t = from;
  for (let i = 0; i < seconds * 10; i += 1) {
    t += 100;
    session.push(frame(t, patch));
  }
  return t;
}

describe("feature extraction", () => {
  test("blendshapeGaze separates horizontal, vertical and blink", () => {
    expect(blendshapeGaze({ eyeLookInLeft: 0.4, eyeLookOutRight: 0.4 }).gh).toBeCloseTo(0.4);
    expect(blendshapeGaze({ eyeLookOutLeft: 0.6, eyeLookInRight: 0.6 }).gh).toBeCloseTo(-0.6);
    expect(blendshapeGaze({ eyeLookDownLeft: 0.2, eyeLookDownRight: 0.2 }).gv).toBeCloseTo(0.2);
    expect(blendshapeGaze({ eyeBlinkLeft: 1, eyeBlinkRight: 0.6 }).blink).toBeCloseTo(0.8);
    expect(blendshapeGaze({})).toEqual({ gh: 0, gv: 0, blink: 0 });
  });

  test("headAngles reads yaw from a rotation about Y and folds a half-turn flip in pitch", () => {
    const a = (30 * Math.PI) / 180;
    // column-major rotation about Y
    const rotY = [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
    expect(headAngles(rotY).yaw).toBeCloseTo(30);
    expect(headAngles(rotY).pitch).toBeCloseTo(0);
    const flipped = [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1]; // 180 degrees about X
    expect(Math.abs(headAngles(flipped).pitch)).toBeLessThan(1);
  });

  test("medianFeatures needs enough frames and ignores outliers", () => {
    expect(medianFeatures(Array(3).fill(CENTER))).toBeNull();
    const frames = [...Array(9).fill({ ...CENTER, gh: 0.1 }), { ...CENTER, gh: 5 }];
    expect(medianFeatures(frames)?.gh).toBeCloseTo(0.1);
  });
});

describe("calibration and classification", () => {
  test("every calibration target counts as on screen", () => {
    for (const gh of [-0.3, 0, 0.3]) expect(classifyFrame(frame(0, { gh }), cal)).toEqual({ state: "on" });
    for (const gv of [-0.2, 0.2]) expect(classifyFrame(frame(0, { gv }), cal)).toEqual({ state: "on" });
  });

  test("looking well past the calibrated edge is away by eyes, a turned head is away by head", () => {
    expect(classifyFrame(frame(0, { gh: 0.9 }), cal)).toEqual({ state: "away", cause: "eyes" });
    expect(classifyFrame(frame(0, { gv: -0.7 }), cal)).toEqual({ state: "away", cause: "eyes" });
    expect(classifyFrame(frame(0, { yaw: 35 }), cal)).toEqual({ state: "away", cause: "head" });
    expect(classifyFrame(frame(0, { pitch: -25 }), cal)).toEqual({ state: "away", cause: "head" });
  });

  test("face count and blinks", () => {
    expect(classifyFrame(frame(0, { faces: 0 }), cal)).toEqual({ state: "no-face" });
    expect(classifyFrame(frame(0, { faces: 2 }), cal)).toEqual({ state: "multiple" });
    expect(classifyFrame(frame(0, { blink: 0.9, gh: 0.9 }), cal)).toBeNull();
  });

  test("gazePoint maps the calibration targets to the screen edges", () => {
    expect(gazePoint({ ...CENTER, gh: -0.3 }, cal).x).toBeCloseTo(-1);
    expect(gazePoint({ ...CENTER, gh: 0.3 }, cal).x).toBeCloseTo(1);
    expect(gazePoint({ ...CENTER, gv: -0.2 }, cal).y).toBeCloseTo(-1);
    expect(gazePoint(CENTER, cal)).toEqual({ x: 0, y: 0 });
  });
});

describe("GazeSession", () => {
  test("steady eye contact has no events and 100% eye contact", () => {
    const session = new GazeSession(cal, 0);
    const end = feed(session, 0, 10);
    const report = session.finish(end);
    expect(report.eyeContactPct).toBe(100);
    expect(report.awayEvents).toBe(0);
    expect(report.riskLevel).toBe("Low");
  });

  test("a short glance away is forgiven, a sustained one is an event", () => {
    const glance = new GazeSession(cal, 0);
    let t = feed(glance, 0, 5);
    t = feed(glance, t, 1, { gh: 0.9 });
    t = feed(glance, t, 5);
    expect(glance.finish(t).awayEvents).toBe(0);

    const stare = new GazeSession(cal, 0);
    t = feed(stare, 0, 5);
    t = feed(stare, t, 4, { gh: 0.9 });
    t = feed(stare, t, 5);
    const report = stare.finish(t);
    expect(report.awayEvents).toBe(1);
    expect(report.longestAwayMs).toBeGreaterThanOrEqual(3500);
    expect(report.eyeContactPct).toBeLessThan(75);
    expect(report.eyeContactPct).toBeGreaterThan(55);
  });

  test("one noisy on-frame inside a long look away does not split it", () => {
    const session = new GazeSession(cal, 0);
    let t = feed(session, 0, 3);
    t = feed(session, t, 2, { gh: 0.9 });
    t += 100;
    session.push(frame(t));
    t = feed(session, t, 2, { gh: 0.9 });
    t = feed(session, t, 3);
    expect(session.finish(t).awayEvents).toBe(1);
  });

  test("live state reports how long the candidate has been away", () => {
    const session = new GazeSession(cal, 0);
    let t = feed(session, 0, 2);
    t = feed(session, t, 3, { yaw: 40 });
    const live = session.push(frame(t + 100, { yaw: 40 }));
    expect(live.state).toBe("away");
    expect(live.cause).toBe("head");
    expect(live.sinceMs).toBeGreaterThan(2000);
  });

  test("missing face and a second face are tallied separately", () => {
    const session = new GazeSession(cal, 0);
    let t = feed(session, 0, 4);
    t = feed(session, t, 3, { faces: 0 });
    t = feed(session, t, 4);
    t = feed(session, t, 2, { faces: 2 });
    t = feed(session, t, 4);
    const report = session.finish(t);
    expect(report.noFaceMs).toBeGreaterThanOrEqual(2500);
    expect(report.multipleFaceEvents).toBe(1);
    expect(report.flags).toContain("multiple_faces");
    expect(report.flags).toContain("face_not_visible");
    expect(report.riskLevel).not.toBe("Low");
  });

  test("blinks hold the previous state, long eye closure is away", () => {
    const session = new GazeSession(cal, 0);
    let t = feed(session, 0, 3);
    t = feed(session, t, 1, { blink: 0.9, gh: 0.9 });
    t = feed(session, t, 3);
    expect(session.finish(t).awayEvents).toBe(0);

    const closed = new GazeSession(cal, 0);
    t = feed(closed, 0, 3);
    t = feed(closed, t, 5, { blink: 0.9 });
    t = feed(closed, t, 3);
    expect(closed.finish(t).awayEvents).toBe(1);
  });

  test("time is split per question segment", () => {
    const session = new GazeSession(cal, 0);
    let t = feed(session, 0, 6);
    session.setSegment(1, t);
    t = feed(session, t, 6, { gh: 0.9 });
    const report = session.finish(t);
    expect(report.segments).toHaveLength(2);
    expect(report.segments[0].eyeContactPct).toBe(100);
    expect(report.segments[1].eyeContactPct).toBeLessThan(20);
    expect(report.segments[1].events).toHaveLength(1);
  });

  test("a gap with no frames is untracked, not counted as eye contact", () => {
    const session = new GazeSession(cal, 0);
    let t = feed(session, 0, 5);
    t = feed(session, t + 60_000, 5);
    expect(session.finish(t).trackedMs).toBeLessThan(11_000);
  });

  test("snapshot includes the run in progress without splitting it", () => {
    const session = new GazeSession(cal, 0);
    let t = feed(session, 0, 6);
    expect(session.snapshot().eyeContactPct).toBe(100);

    t = feed(session, t, 1, { gh: 0.9 });
    expect(session.snapshot().awayEvents).toBe(0); // still a forgivable glance
    for (let i = 0; i < 4; i += 1) {
      t = feed(session, t, 1, { gh: 0.9 });
      session.snapshot(); // polled by the UI every few hundred ms
    }
    expect(session.snapshot().awayEvents).toBe(1);
    t = feed(session, t, 5);
    const report = session.finish(t);
    expect(report.awayEvents).toBe(1);
    expect(report.longestAwayMs).toBeGreaterThanOrEqual(4500);
  });

  test("too little data gives no percentage", () => {
    const session = new GazeSession(cal, 0);
    const report = session.finish(feed(session, 0, 1));
    expect(report.eyeContactPct).toBeNull();
    expect(report.riskScore).toBe(0);
  });
});
