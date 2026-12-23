"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/**
 * English speech-to-text for the local microphone, using the browser's Web
 * Speech API. Emits one segment per utterance: interim updates reuse the same
 * id until the utterance is finalised. Restarts itself when the browser ends
 * the session (Chrome stops after short silences) while `enabled` is true.
 */
export function useSpeechTranscription({
  enabled,
  onSegment,
  resetKey
}: {
  enabled: boolean;
  onSegment: (segment: SpeechSegment) => void;
  /** Change it to drop the utterance in progress and start a fresh recognition session. */
  resetKey?: unknown;
}) {
  const [supported] = useState(() => getRecognitionCtor() !== null);
  // Only failure states are stored; "listening"/"idle"/"unsupported" derive from props.
  const [failure, setFailure] = useState<"denied" | "error" | null>(null);
  const onSegmentRef = useRef(onSegment);
  useEffect(() => {
    onSegmentRef.current = onSegment;
  }, [onSegment]);
  const counterRef = useRef(0);
  const currentIdRef = useRef<string | null>(null);

  const nextId = useCallback(() => {
    counterRef.current += 1;
    return `${Date.now().toString(36)}-${counterRef.current}`;
  }, []);

  useEffect(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor || !enabled) return;

    let active = true;
    let restartTimer: number | null = null;
    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = (result[0]?.transcript || "").trim();
        if (!text) continue;
        if (!currentIdRef.current) currentIdRef.current = nextId();
        const id = currentIdRef.current;
        if (result.isFinal) currentIdRef.current = null;
        onSegmentRef.current({ id, text, final: result.isFinal });
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        active = false;
        setFailure("denied");
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setFailure("error");
      }
    };

    recognition.onend = () => {
      // Flush an unfinished utterance so it is never left "typing" forever.
      currentIdRef.current = null;
      if (!active) return;
      restartTimer = window.setTimeout(() => {
        if (!active) return;
        try {
          recognition.start();
        } catch {
          // Already started; ignore.
        }
      }, 250);
    };

    try {
      recognition.start();
    } catch {
      active = false;
      queueMicrotask(() => setFailure("error"));
    }

    return () => {
      active = false;
      if (restartTimer) window.clearTimeout(restartTimer);
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      currentIdRef.current = null;
    };
  }, [enabled, nextId, resetKey]);

  const state: SpeechTranscriptionState = !supported
    ? "unsupported"
    : !enabled
      ? "idle"
      : (failure ?? "listening");
  return { state, supported };
}
