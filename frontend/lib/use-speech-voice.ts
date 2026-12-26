"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type VoiceLike = { name: string; lang: string };

/** Higher sounds more human; -1 means not an English voice. */
export function rankVoice({ name, lang }: VoiceLike) {
  if (!/^en/i.test(lang)) return -1;
  const quality = /natural|neural/i.test(name) ? 40 : /premium|enhanced|siri/i.test(name) ? 30 : /google/i.test(name) ? 20 : /online/i.test(name) ? 10 : 0;
  const accent = /^en[-_]us/i.test(lang) ? 3 : /^en[-_](gb|in)/i.test(lang) ? 2 : 0;
  return quality + accent;
}

export function englishVoices<T extends VoiceLike>(voices: T[]) {
  return voices.filter((voice) => rankVoice(voice) >= 0).sort((a, b) => rankVoice(b) - rankVoice(a) || a.name.localeCompare(b.name));
}

/** Chrome cuts off long utterances after about 15 seconds, so speech is queued a sentence at a time. */
export function splitForSpeech(text: string, max = 180) {
  const parts: string[] = [];
  // Only split where punctuation is followed by a space, so "Node.js" stays whole.
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    let chunk = "";
    for (const word of sentence.split(/\s+/).filter(Boolean)) {
      if (chunk && chunk.length + word.length + 1 > max) {
        parts.push(chunk);
        chunk = "";
      }
      chunk = chunk ? `${chunk} ${word}` : word;
    }
    if (chunk) parts.push(chunk);
  }
  return parts;
}

export const SPEECH_RATES = [
  { value: 0.85, label: "Slow" },
  { value: 0.95, label: "Normal speed" },
  { value: 1.1, label: "Fast" }
];

const STORAGE_KEY = "careersetu.voice";
type VoiceSettings = { voiceURI: string; rate: number };
const DEFAULT_SETTINGS: VoiceSettings = { voiceURI: "", rate: 0.95 };

function readSettings(): VoiceSettings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Text-to-speech with the most natural English voice available, or the one the user picked. */
export function useSpeechVoice() {
  const [supported] = useState(() => typeof window !== "undefined" && "speechSynthesis" in window);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [settings, setSettings] = useState<VoiceSettings>(() => (typeof window === "undefined" ? DEFAULT_SETTINGS : readSettings()));
  const settingsRef = useRef(settings);
  const [speaking, setSpeaking] = useState(false);
  // Also keeps the utterances referenced: Chrome can collect them and never report their end.
  const queueRef = useRef<SpeechSynthesisUtterance[]>([]);

  useEffect(() => {
    if (!supported) return;
    const load = () => setVoices(englishVoices(window.speechSynthesis.getVoices()));
    queueMicrotask(load);
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", load);
  }, [supported]);

  const cancel = useCallback(() => {
    queueRef.current = [];
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!supported) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const available = englishVoices(synth.getVoices());
      const voice = available.find((item) => item.voiceURI === settingsRef.current.voiceURI) ?? available[0];
      const queue = splitForSpeech(text).map((part) => {
        const utterance = new SpeechSynthesisUtterance(part);
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang || "en-US";
        utterance.rate = settingsRef.current.rate;
        return utterance;
      });
      if (!queue.length) return;
      queueRef.current = queue;
      // A cancelled queue can report its end late, hence the check for the current one.
      const done = () => {
        if (queueRef.current === queue) setSpeaking(false);
      };
      queue[0]!.onstart = () => setSpeaking(true);
      queue[queue.length - 1]!.onend = done;
      queue.forEach((utterance) => {
        utterance.onerror = done;
        synth.speak(utterance);
      });
    },
    [supported]
  );

  const update = useCallback((patch: Partial<VoiceSettings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private browsing: the choice lasts until the page closes.
    }
  }, []);

  const selected = voices.find((voice) => voice.voiceURI === settings.voiceURI) ?? voices[0];
  return { supported, voices, voiceURI: selected?.voiceURI ?? "", rate: settings.rate, update, speaking, speak, cancel };
}
