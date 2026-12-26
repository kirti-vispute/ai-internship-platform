"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { serverTranscriptionAvailable, transcribeAudio } from "@/lib/speech-portal";
import { createVoiceDetector } from "@/lib/voice-activity";

// Minimal typings for the Web Speech API (not in lib.dom for all TS versions).
type SpeechRecognitionAlternativeLike = { transcript: string };
type SpeechRecognitionResultLike = {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
};
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
};
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export type SpeechSegment = { id: string; text: string; final: boolean };

export type SpeechTranscriptionState = "unsupported" | "idle" | "listening" | "denied" | "error";

const RECYCLE_AFTER_MS = 30000; // long silences are dropped instead of uploaded
const MAX_RESTART_DELAY_MS = 4000;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function canRecord() {
  return typeof window !== "undefined" && "MediaRecorder" in window && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** A continuous recording that can be cut into one audio file per utterance. */
function createUtteranceRecorder(stream: MediaStream) {
  const startOne = () => {
    const parts: Blob[] = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (event) => {
      if (event.data.size) parts.push(event.data);
    };
    recorder.start();
    return { recorder, parts, startedAt: performance.now() };
  };
  let current = startOne();
  return {
    age: () => performance.now() - current.startedAt,
    /** Ends the current file, starts the next, and resolves with the one just ended. */
    cut() {
      const { recorder, parts } = current;
      current = startOne();
      return new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(parts, { type: recorder.mimeType || "audio/webm" }));
        recorder.stop();
      });
    },
    close() {
      if (current.recorder.state !== "inactive") current.recorder.stop();
    }
  };
}

/**
 * English speech-to-text for the local microphone, in two layers:
 *
 * 1. The browser's Web Speech API (Chrome, Edge, Safari) gives words as they are spoken.
 * 2. When the server has a transcription key, each utterance is also recorded and
 *    transcribed again with Whisper, whose text replaces the browser's. Browsers
 *    without Web Speech rely on this layer, cutting utterances by loudness.
 *
 * Either way there is one segment per utterance: interim updates reuse its id
 * until it is final. Losing the server only costs accuracy, never the words.
 */
export function useSpeechTranscription({
  enabled,
  onSegment,
  resetKey,
  hint = ""
}: {
  enabled: boolean;
  onSegment: (segment: SpeechSegment) => void;
  /** Change it to drop the utterance in progress and start a fresh recognition session. */
  resetKey?: unknown;
  /** Words likely to be said (the question, the role), to help Whisper spell them. */
  hint?: string;
}) {
  const [browserSpeech] = useState(() => getRecognitionCtor() !== null);
  // Some Chromium builds expose Web Speech but cannot reach its service.
  const [browserBroken, setBrowserBroken] = useState(false);
  const [server, setServer] = useState(false);
  // Only failure states are stored; "listening"/"idle"/"unsupported" derive from props.
  const [failure, setFailure] = useState<"denied" | "error" | null>(null);
  const [pending, setPending] = useState(0);
  const onSegmentRef = useRef(onSegment);
  const hintRef = useRef(hint);
  useEffect(() => {
    onSegmentRef.current = onSegment;
    hintRef.current = hint;
  }, [onSegment, hint]);
  const openRef = useRef<{ id: string; text: string } | null>(null);
  const deliveryRef = useRef<Promise<void>>(Promise.resolve());
  const counterRef = useRef(0);

  const nextId = useCallback(() => {
    counterRef.current += 1;
    return `${Date.now().toString(36)}-${counterRef.current}`;
  }, []);

  useEffect(() => {
    let alive = true;
    if (canRecord()) void serverTranscriptionAvailable().then((ok) => alive && setServer(ok));
    return () => {
      alive = false;
    };
  }, []);

  const useBrowser = browserSpeech && !browserBroken;

  useEffect(() => {
    const Ctor = useBrowser ? getRecognitionCtor() : null;
    if (!enabled || (!Ctor && !server)) return;

    let active = true;
    let recognition: SpeechRecognitionLike | null = null;
    let recorder: ReturnType<typeof createUtteranceRecorder> | null = null;
    let micStream: MediaStream | null = null;
    let audioContext: AudioContext | null = null;
    let restartTimer: number | undefined;
    let watchTimer: number | undefined;
    let restartDelay = 250;

    const emit = (id: string, text: string, final: boolean) => onSegmentRef.current({ id, text, final });

    const finishOpen = () => {
      const open = openRef.current;
      openRef.current = null;
      if (!open) return;
      if (!server) {
        if (open.text) emit(open.id, open.text, true);
        return;
      }
      // A late result still belongs to the question it was spoken in.
      const deliver = onSegmentRef.current;
      const audio = recorder?.cut();
      const request = (audio ? audio.then((blob) => transcribeAudio(blob, hintRef.current)) : Promise.resolve("")).catch(() => {
        if (!open.text) setFailure("error");
        return "";
      });
      setPending((count) => count + 1);
      // Delivered in the order spoken, even if a later request finishes first.
      deliveryRef.current = deliveryRef.current.then(async () => {
        const text = (await request) || open.text;
        if (text) deliver({ id: open.id, text, final: true });
        setPending((count) => count - 1);
      });
    };

    const hear = (text: string) => {
      openRef.current ??= { id: nextId(), text: "" };
      openRef.current.text = text;
      return openRef.current;
    };

    if (Ctor) {
      recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        setFailure(null);
        restartDelay = 250;
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript || "";
          if (!result.isFinal) {
            interim += text;
          } else if (text.trim()) {
            const open = hear(text.trim());
            if (server) emit(open.id, open.text, false); // shown while Whisper works
            finishOpen();
          }
        }
        if (interim.trim()) {
          const open = hear(interim.trim());
          emit(open.id, open.text, false);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          active = false;
          setFailure("denied");
        } else if (event.error === "network" && server) {
          setBrowserBroken(true);
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setFailure("error");
          restartDelay = Math.min(restartDelay * 2, MAX_RESTART_DELAY_MS);
        }
      };

      recognition.onend = () => {
        // The browser can stop without finalising: never leave an utterance "typing" forever.
        finishOpen();
        if (!active) return;
        restartTimer = window.setTimeout(() => {
          if (!active) return;
          try {
            recognition?.start();
          } catch {
            // Already started; ignore.
          }
        }, restartDelay);
      };

      try {
        recognition.start();
      } catch {
        active = false;
        queueMicrotask(() => setFailure("error"));
      }
    }

    if (server) {
      navigator.mediaDevices
        .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
        .then((stream) => {
          if (!active) return stream.getTracks().forEach((track) => track.stop());
          micStream = stream;
          recorder = createUtteranceRecorder(stream);
          const recycle = () => {
            if (!openRef.current && recorder && recorder.age() > RECYCLE_AFTER_MS) void recorder.cut();
          };
          if (Ctor) {
            watchTimer = window.setInterval(recycle, 5000);
            return;
          }
          // No browser recognition: find the utterances by their loudness.
          audioContext = new AudioContext();
          void audioContext.resume().catch(() => undefined);
          const analyser = audioContext.createAnalyser();
          analyser.fftSize = 1024;
          audioContext.createMediaStreamSource(stream).connect(analyser);
          const samples = new Float32Array(analyser.fftSize);
          const detect = createVoiceDetector();
          watchTimer = window.setInterval(() => {
            analyser.getFloatTimeDomainData(samples);
            const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
            const event = detect(rms, performance.now());
            if (event === "start") openRef.current = { id: nextId(), text: "" };
            else if (event === "end") finishOpen();
            else recycle();
          }, 50);
        })
        .catch(() => {
          if (active) setFailure("denied");
        });
    }

    return () => {
      active = false;
      window.clearTimeout(restartTimer);
      window.clearInterval(watchTimer);
      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        try {
          recognition.abort();
        } catch {
          // ignore
        }
      }
      recorder?.close();
      micStream?.getTracks().forEach((track) => track.stop());
      void audioContext?.close().catch(() => undefined);
      openRef.current = null;
      setFailure(null);
    };
  }, [enabled, server, useBrowser, nextId, resetKey]);

  /** The words of the unfinished utterance, which is then dropped: for callers that move on before it ends. */
  const takeUtterance = useCallback(() => {
    const text = openRef.current?.text ?? "";
    openRef.current = null;
    return text;
  }, []);

  const supported = useBrowser || server;
  const state: SpeechTranscriptionState = !supported ? "unsupported" : !enabled ? "idle" : (failure ?? "listening");
  const engine: "whisper" | "browser" = server ? "whisper" : "browser";
  return { state, supported, pending, takeUtterance, engine };
}
