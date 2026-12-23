import { describe, expect, test } from "vitest";
import { calculateScore } from "@/lib/aptitude-test-engine";
import { pickMockRound } from "@/lib/dsa-progress";
import type { AptitudeQuestion, AptitudeTestSet } from "@/lib/data/aptitude-tests";
import type { DsaQuestion } from "@/lib/data/dsa-interview-meta";

function question(id: string, difficulty: AptitudeQuestion["difficulty"], section: AptitudeQuestion["section"] = "quantitative") {
  return {
    id,
    section,
    concept: "c",
    difficulty,
    question: id,
    options: ["a", "b", "c", "d"],
    correctIndex: 1,
    correctAnswer: 1,
    marks: { Easy: 1, Medium: 2, Hard: 3 }[difficulty]
  } as AptitudeQuestion;
}

const testSet = {
  id: 1,
  title: "t",
  durationMinutes: 10,
  sectionTimeMinutes: { quantitative: 5, logical: 5, verbal: 0, dataInterpretation: 0 },
  questions: [question("q1", "Easy"), question("q2", "Medium"), question("q3", "Hard", "logical")]
} as AptitudeTestSet;

describe("calculateScore", () => {
  test("awards marks for correct answers and tracks section stats", () => {
    const result = calculateScore(testSet, { q1: 1, q2: 1, q3: 1 });
    expect(result.totalScore).toBe(6);
    expect(result.maxScore).toBe(6);
    expect(result.sectionStats.quantitative).toMatchObject({ correct: 2, wrong: 0, unanswered: 0, total: 2 });
    expect(result.sectionStats.logical.correct).toBe(1);
  });

  test("subtracts negative marks by difficulty and ignores skipped questions", () => {
    // q1 Easy wrong (-0.25), q2 skipped, q3 Hard wrong (-0.5), plus q2 left unanswered
    const result = calculateScore(testSet, { q1: 0, q2: null, q3: 3 });
    expect(result.sectionStats.quantitative).toMatchObject({ wrong: 1, unanswered: 1, correct: 0 });
    expect(result.sectionStats.logical.wrong).toBe(1);
    expect(result.totalScore).toBe(0);
  });

  test("never drops below zero but keeps net marks when positive", () => {
    const result = calculateScore(testSet, { q1: 0, q2: 1, q3: undefined });
    expect(result.totalScore).toBe(1.75);
    expect(calculateScore(testSet, { q1: -1 }).sectionStats.quantitative.unanswered).toBe(2);
  });
});

function dsa(url: string, difficulty: DsaQuestion["difficulty"]): DsaQuestion {
  return { title: url, difficulty, url: `https://leetcode.com/problems/${url}/` };
}

describe("pickMockRound", () => {
  const bank = [dsa("a", "Easy"), dsa("b", "Easy"), dsa("c", "Medium"), dsa("d", "Hard")];

  test("returns one question per difficulty", () => {
    expect(pickMockRound(bank, new Set(), () => 0).map((q) => q.difficulty)).toEqual(["Easy", "Medium", "Hard"]);
  });

  test("prefers unsolved questions and falls back when a difficulty is exhausted", () => {
    const solved = new Set([bank[0].url, bank[2].url]);
    const round = pickMockRound(bank, solved, () => 0);
    expect(round.map((q) => q.title)).toEqual(["b", "c", "d"]);
  });

  test("skips a difficulty with no questions", () => {
    expect(pickMockRound([dsa("a", "Easy")], new Set()).map((q) => q.difficulty)).toEqual(["Easy"]);
  });
});
