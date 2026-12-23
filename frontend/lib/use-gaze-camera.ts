"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { blendshapeGaze, headAngles, type GazeFrame } from "@/lib/gaze-proctor";

export type GazeCameraStatus = "idle" | "starting" | "running" | "denied" | "unsupported" | "error";

const MODEL_URL = "/mediapipe/face_landmarker.task";
const WASM = { wasmLoaderPath: "/mediapipe/vision_wasm_internal.js", wasmBinaryPath: "/mediapipe/vision_wasm_internal.wasm" };
const FRAME_INTERVAL_MS = 66; // about 15 detections per second is plenty for gaze and keeps CPU low

type Landmarker = import("@mediapipe/tasks-vision").FaceLandmarker;

async function createLandmarker(): Promise<Landmarker> {
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
  // MediaPipe reports an INFO line through console.error, which trips Next's dev error overlay.
  const consoleError = console.error;
  console.error = (...args: unknown[]) => {
    if (!(typeof args[0] === "string" && args[0].startsWith("INFO:"))) consoleError(...args);
  };
  try {
    return await buildLandmarker(FaceLandmarker);
  } finally {
    console.error = consoleError;
  }
}

async function buildLandmarker(FaceLandmarker: typeof import("@mediapipe/tasks-vision").FaceLandmarker): Promise<Landmarker> {
  const options = {
    runningMode: "VIDEO" as const,
    numFaces: 2,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true
  };
  try {
    return await FaceLandmarker.createFromOptions(WASM, { ...options, baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" } });
  } catch {
    return await FaceLandmarker.createFromOptions(WASM, { ...options, baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" } });
  }
}

/**
 * Opens the webcam and runs the on-device MediaPipe face model on it. Video
 * frames never leave the browser: each one is reduced to a handful of numbers
 * (head angles, eye-direction coefficients, face count) and handed to `onFrame`.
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
    let video: HTMLVideoElement | null = null;
    let cancelled = false;
    let frameHandle = 0;

    const teardown = () => {
      cancelled = true;
      cancelAnimationFrame(frameHandle);
      media?.getTracks().forEach((track) => track.stop());
      landmarker?.close();
      video?.remove();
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

    let lastDetect = 0;
    const loop = () => {
      if (cancelled || !video || !landmarker) return;
      frameHandle = requestAnimationFrame(loop);
      const now = performance.now();
      if (now - lastDetect < FRAME_INTERVAL_MS || video.readyState < 2) return;
      lastDetect = now;

      const result = landmarker.detectForVideo(video, now);
      const faces = result.faceLandmarks.length;
      const categories = result.faceBlendshapes[0]?.categories ?? [];
      const scores: Record<string, number> = {};
      for (const category of categories) scores[category.categoryName] = category.score;
      const matrix = result.facialTransformationMatrixes[0]?.data;
      const { gh, gv, blink } = blendshapeGaze(scores);
      const { yaw, pitch } = matrix ? headAngles(matrix) : { yaw: 0, pitch: 0 };
      onFrameRef.current({ t: now, faces, yaw, pitch, gh, gv, blink });
    };
    frameHandle = requestAnimationFrame(loop);
  }, []);

  useEffect(() => () => teardownRef.current?.(), []);

  return { status, stream, start, stop };
}
