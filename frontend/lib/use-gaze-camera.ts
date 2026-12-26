"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { blendshapeGaze, createPhoneLatch, headAngles, type GazeFrame } from "@/lib/gaze-proctor";

export type GazeCameraStatus = "idle" | "starting" | "running" | "denied" | "unsupported" | "error";

const MODEL_URL = "/mediapipe/face_landmarker.task";
const PHONE_MODEL_URL = "/mediapipe/efficientdet_lite0.tflite";
const WASM = { wasmLoaderPath: "/mediapipe/vision_wasm_internal.js", wasmBinaryPath: "/mediapipe/vision_wasm_internal.wasm" };
const FRAME_INTERVAL_MS = 66; // about 15 detections per second is plenty for gaze and keeps CPU low
const PHONE_INTERVAL_MS = 500; // the object detector costs far more per frame than the face model

type Landmarker = import("@mediapipe/tasks-vision").FaceLandmarker;
type PhoneDetector = import("@mediapipe/tasks-vision").ObjectDetector;

/** MediaPipe reports INFO lines through console.error, which trips Next's dev error overlay. */
function muteMediapipeInfo() {
  const original = console.error;
  const filtered = (...args: unknown[]) => {
    if (!(typeof args[0] === "string" && args[0].startsWith("INFO:"))) original(...args);
  };
  console.error = filtered;
  return () => {
    if (console.error === filtered) console.error = original;
  };
}

async function createLandmarker(): Promise<Landmarker> {
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const create = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(WASM, {
      runningMode: "VIDEO",
      numFaces: 2,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
      baseOptions: { modelAssetPath: MODEL_URL, delegate }
    });
  return create("GPU").catch(() => create("CPU"));
}

// CPU on purpose: about 100 ms a check anywhere, where a weak or software GPU can take several times longer.
async function createPhoneDetector(): Promise<PhoneDetector> {
  const { ObjectDetector } = await import("@mediapipe/tasks-vision");
  return ObjectDetector.createFromOptions(WASM, {
    runningMode: "VIDEO",
    categoryAllowlist: ["cell phone"],
    scoreThreshold: 0.35,
    maxResults: 1,
    baseOptions: { modelAssetPath: PHONE_MODEL_URL, delegate: "CPU" }
  });
}

/**
 * Opens the webcam and runs the on-device MediaPipe face and phone models on it.
 * Video frames never leave the browser: each one is reduced to a handful of numbers
 * (head angles, eye-direction coefficients, face count, phone seen) and handed to `onFrame`.
 */
export function useGazeCamera(onFrame: (frame: GazeFrame) => void) {
  const [status, setStatus] = useState<GazeCameraStatus>("idle");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const onFrameRef = useRef(onFrame);
  useEffect(() => {
    onFrameRef.current = onFrame;
  });
  const teardownRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    teardownRef.current?.();
    teardownRef.current = null;
    setStream(null);
    setStatus("idle");
  }, []);

  const start = useCallback(async () => {
    if (teardownRef.current) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      return;
    }
    setStatus("starting");

    let media: MediaStream | null = null;
    let landmarker: Landmarker | null = null;
    let detector: PhoneDetector | null = null;
    let video: HTMLVideoElement | null = null;
    let cancelled = false;
    let frameHandle = 0;
    const unmute = muteMediapipeInfo();

    const teardown = () => {
      cancelled = true;
      cancelAnimationFrame(frameHandle);
      media?.getTracks().forEach((track) => track.stop());
      landmarker?.close();
      detector?.close();
      video?.remove();
      unmute();
    };
    teardownRef.current = teardown;

    const fail = (next: GazeCameraStatus) => {
      teardown();
      teardownRef.current = null;
      setStatus(next);
    };

    try {
      media = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
    } catch (error) {
      const name = (error as { name?: string })?.name;
      return fail(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error");
    }
    if (cancelled) return teardown();

    try {
      landmarker = await createLandmarker();
    } catch {
      return fail("error");
    }
    if (cancelled) return teardown();

    // Detection reads from a hidden element; each preview tile gets its own <video> on the same stream.
    video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = media;
    video.setAttribute("aria-hidden", "true");
    video.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0";
    document.body.appendChild(video);
    try {
      await video.play();
    } catch {
      return fail("error");
    }
    if (cancelled) return teardown();

    setStream(media);
    setStatus("running");

    // Phone detection joins once its model has loaded; the interview does not wait for it.
    void createPhoneDetector()
      .then((next) => {
        if (cancelled) next.close();
        else detector = next;
      })
      .catch(() => undefined);
    const latch = createPhoneLatch();
    let phone: boolean | undefined;

    let lastDetect = 0;
    let nextPhoneCheck = 0;
    const loop = () => {
      if (cancelled || !video || !landmarker) return;
      frameHandle = requestAnimationFrame(loop);
      const now = performance.now();
      if (now - lastDetect < FRAME_INTERVAL_MS || video.readyState < 2) return;
      lastDetect = now;

      if (detector && now >= nextPhoneCheck) {
        try {
          phone = latch(detector.detectForVideo(video, now).detections.length > 0);
        } catch {
          // A driver that cannot run the detector loses phone checks, not eye tracking.
          detector.close();
          detector = null;
          phone = undefined;
        }
        // On a slow machine, check less often so eye tracking keeps most of the frame time.
        nextPhoneCheck = now + Math.max(PHONE_INTERVAL_MS, (performance.now() - now) * 4);
      }

      const result = landmarker.detectForVideo(video, now);
      const faces = result.faceLandmarks.length;
      const categories = result.faceBlendshapes[0]?.categories ?? [];
      const scores: Record<string, number> = {};
      for (const category of categories) scores[category.categoryName] = category.score;
      const matrix = result.facialTransformationMatrixes[0]?.data;
      const { gh, gv, blink } = blendshapeGaze(scores);
      const { yaw, pitch } = matrix ? headAngles(matrix) : { yaw: 0, pitch: 0 };
      onFrameRef.current({ t: now, faces, yaw, pitch, gh, gv, blink, phone });
    };
    frameHandle = requestAnimationFrame(loop);
  }, []);

  useEffect(() => () => teardownRef.current?.(), []);

  return { status, stream, start, stop };
}
