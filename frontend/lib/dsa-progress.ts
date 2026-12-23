"use client";

import { useCallback, useRef, useState } from "react";
import type { DsaDifficulty, DsaQuestion } from "@/lib/data/dsa-interview-meta";

const STORAGE_KEY_BASE = "internai_dsa_solved";
const AUTH_EMAIL_KEY = "internai.auth.email";

/** Duration of one mock technical round. */
export const MOCK_ROUND_MINUTES = 60;

const ROUND_DIFFICULTIES: DsaDifficulty[] = ["Easy", "Medium", "Hard"];

function storageKey(): string {
  return `${STORAGE_KEY_BASE}:${localStorage.getItem(AUTH_EMAIL_KEY) || "guest"}`;
}

function readSolved(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey()) || "[]");
    return new Set(Array.isArray(raw) ? raw.filter((url): url is string => typeof url === "string") : []);
  } catch {
    return new Set();
  }
}

function writeSolved(solved: Set<string>) {
  try {
    localStorage.setItem(storageKey(), JSON.stringify([...solved]));
  } catch {
    // ignore quota errors
  }
}

/** Solved problems are keyed by LeetCode URL, so a problem listed in two topics counts once. */
export function useSolvedQuestions() {
  const [solved, setSolved] = useState<Set<string>>(readSolved);
  const latest = useRef(solved);

  const setSolvedUrls = useCallback((urls: string[], isSolved: boolean) => {
    const next = new Set(latest.current);
    for (const url of urls) {
      if (isSolved) next.add(url);
      else next.delete(url);
    }
    latest.current = next;
    setSolved(next);
    writeSolved(next);
  }, []);

  return { solved, setSolvedUrls };
}

/**
 * One Easy, one Medium and one Hard question. Unsolved ones are preferred; a difficulty with no
 * unsolved question falls back to any question of that difficulty, and is skipped if there are none.
 */
export function pickMockRound(
  questions: DsaQuestion[],
  solved: ReadonlySet<string>,
  random: () => number = Math.random
): DsaQuestion[] {
  return ROUND_DIFFICULTIES.flatMap((difficulty) => {
    const pool = questions.filter((question) => question.difficulty === difficulty);
    const fresh = pool.filter((question) => !solved.has(question.url));
    const source = fresh.length > 0 ? fresh : pool;
    return source.length > 0 ? [source[Math.floor(random() * source.length)]] : [];
  });
}
