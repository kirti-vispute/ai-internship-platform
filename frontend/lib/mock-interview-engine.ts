import type { InterviewQuestion } from "@/lib/data/mock-interview-questions";

/**
 * Rule-based answer feedback. It checks coverage of the points a good answer
 * usually contains, length, and filler words. It does not judge whether the
 * content is correct, so the UI labels it as a keyword check.
 */

export type AnswerAnalysis = {
  words: number;
  covered: string[];
  missed: string[];
  fillers: number;
  /** 0 to 100; 0 when there is no answer. */
  score: number;
};

export const TARGET_WORDS = 80;
const MIN_WORDS = 5;
const FILLER = /\b(um+|uh+|erm|you know|basically|actually|literally|kind of|sort of|i mean)\b/gi;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function analyzeAnswer(question: InterviewQuestion, text: string): AnswerAnalysis {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const covered = question.points.filter((point) => point.pattern.test(text)).map((point) => point.label);
  const missed = question.points.filter((point) => !covered.includes(point.label)).map((point) => point.label);
  const fillers = (text.match(FILLER) ?? []).length;
  if (words < MIN_WORDS) return { words, covered: [], missed: question.points.map((p) => p.label), fillers, score: 0 };

  const fillerPer100 = (fillers / words) * 100;
  const fluency = 1 - clamp01((fillerPer100 - 2) / 8);
  // Length and fluency only count in proportion to how much of the answer is on topic.
  const quality = 0.5 + 0.3 * clamp01(words / TARGET_WORDS) + 0.2 * fluency;
  const score = Math.round(100 * (covered.length / question.points.length) * quality);
  return { words, covered, missed, fillers, score };
}

export type AnsweredQuestion = {
  question: InterviewQuestion;
  answer: string;
  seconds: number;
  analysis: AnswerAnalysis;
};

export function averageAnswerScore(answered: AnsweredQuestion[]): number {
  if (!answered.length) return 0;
  return Math.round(answered.reduce((sum, item) => sum + item.analysis.score, 0) / answered.length);
}
