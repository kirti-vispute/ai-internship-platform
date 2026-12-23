import { describe, expect, test } from "vitest";
import {
  ALL_ROLE_QUESTIONS,
  INTERVIEW_QUESTIONS,
  isKnownRole,
  pickQuestions,
  QUESTIONS_PER_SESSION,
  roleQuestionCount
} from "@/lib/data/mock-interview-questions";
import { TARGET_ROLE_OPTIONS } from "@/lib/data/role-skill-profiles";
import { analyzeAnswer, averageAnswerScore } from "@/lib/mock-interview-engine";

const byId = (id: string) => [...INTERVIEW_QUESTIONS, ...ALL_ROLE_QUESTIONS].find((question) => question.id === id)!;
const TYPES = ["hr", "behavioral", "technical"] as const;

describe("pickQuestions", () => {
  test("returns a unique set of the requested type", () => {
    for (const type of TYPES) {
      const picked = pickQuestions(type);
      expect(picked).toHaveLength(QUESTIONS_PER_SESSION);
      expect(new Set(picked.map((question) => question.id)).size).toBe(QUESTIONS_PER_SESSION);
      expect(picked.every((question) => question.type === type)).toBe(true);
    }
  });

  test("is shuffled by the supplied random source", () => {
    const first = pickQuestions("hr", null, () => 0).map((question) => question.id);
    const second = pickQuestions("hr", null, () => 0.99).map((question) => question.id);
    expect(first).not.toEqual(second);
  });

  test("without a role no role-specific question appears", () => {
    for (const type of TYPES) expect(pickQuestions(type, "general").every((question) => !question.role)).toBe(true);
  });

  test("with a role every role-specific question is included, general ones fill the rest", () => {
    for (const { key } of TARGET_ROLE_OPTIONS) {
      for (const type of TYPES) {
        const picked = pickQuestions(type, key);
        expect(picked).toHaveLength(QUESTIONS_PER_SESSION);
        expect(new Set(picked.map((question) => question.id)).size).toBe(QUESTIONS_PER_SESSION);
        expect(picked.every((question) => question.type === type)).toBe(true);
        expect(picked.filter((question) => question.role === key)).toHaveLength(roleQuestionCount(type, key));
        expect(picked.every((question) => !question.role || question.role === key)).toBe(true);
      }
    }
  });

  test("a role technical interview is mostly about that role", () => {
    const picked = pickQuestions("technical", "devops_engineer");
    expect(picked.filter((question) => question.role === "devops_engineer")).toHaveLength(roleQuestionCount("technical", "devops_engineer"));
    expect(roleQuestionCount("technical", "devops_engineer")).toBeGreaterThan(QUESTIONS_PER_SESSION / 2);
  });

  test("recently asked questions are skipped while enough new ones remain", () => {
    for (const type of TYPES) {
      const first = pickQuestions(type, "frontend_developer", Math.random);
      const second = pickQuestions(type, "frontend_developer", Math.random, first.map((question) => question.id));
      const repeats = second.filter((question) => first.some((earlier) => earlier.id === question.id));
      expect(repeats).toHaveLength(0);
    }
  });

  test("when the pool runs dry the oldest questions come back first", () => {
    const pool = INTERVIEW_QUESTIONS.filter((question) => question.type === "hr").map((question) => question.id);
    const recent = [...pool]; // every general HR question seen, pool[0] the oldest
    const picked = pickQuestions("hr", null, () => 0.5, recent).map((question) => question.id);
    expect(picked.sort()).toEqual(pool.slice(0, QUESTIONS_PER_SESSION).sort());
  });

  test("a session is 15 questions and back-to-back sessions share none while the bank allows", () => {
    expect(QUESTIONS_PER_SESSION).toBe(15);
    for (const type of TYPES) {
      const recent: string[] = [];
      const asked: string[] = [];
      for (let run = 0; run < 2; run += 1) {
        const ids = pickQuestions(type, "backend_developer", Math.random, recent).map((question) => question.id);
        recent.push(...ids);
        asked.push(...ids);
      }
      expect(new Set(asked).size).toBe(2 * QUESTIONS_PER_SESSION);
    }
  });

  test("consecutive sessions differ in order and content", () => {
    const runs = new Set(Array.from({ length: 8 }, () => pickQuestions("technical", "backend_developer").map((question) => question.id).join()));
    expect(runs.size).toBeGreaterThan(1);
  });

  test("an unknown role falls back to general questions", () => {
    expect(isKnownRole("astronaut")).toBe(false);
    expect(pickQuestions("technical", "astronaut").every((question) => !question.role)).toBe(true);
  });
});

describe("role question bank", () => {
  test("every role has a deep bank and every id is unique", () => {
    for (const { key } of TARGET_ROLE_OPTIONS) {
      expect(ALL_ROLE_QUESTIONS.filter((question) => question.role === key && question.type === "technical").length).toBeGreaterThanOrEqual(22);
      for (const type of ["hr", "behavioral"] as const) {
        expect(ALL_ROLE_QUESTIONS.filter((question) => question.role === key && question.type === type).length).toBeGreaterThanOrEqual(7);
      }
    }
    expect(new Set(ALL_ROLE_QUESTIONS.map((question) => question.id)).size).toBe(ALL_ROLE_QUESTIONS.length);
  });

  test("every question has a prompt, a tip and at least three answer points", () => {
    for (const question of ALL_ROLE_QUESTIONS) {
      expect(question.prompt.length).toBeGreaterThan(20);
      expect(question.tip.length).toBeGreaterThan(10);
      expect(question.points.length).toBeGreaterThanOrEqual(3);
    }
  });

  test("a sound role answer covers its points, an unrelated one covers none", () => {
    const question = byId("backend_developer-auth");
    const good =
      "Authentication proves who you are and authorization decides what you can access. With JWT the server signs a token with a header and payload " +
      "after login, the client sends it on every request, it expires and a refresh token or httpOnly cookie renews it, and roles decide permissions.";
    expect(analyzeAnswer(question, good).missed).toEqual([]);
    expect(analyzeAnswer(question, "I enjoy cricket and playing the guitar on weekends and watching movies with my family at home").covered).toEqual([]);
  });

  test("profile-built questions name the role and its skills", () => {
    const question = byId("frontend_developer-why-role");
    expect(question.prompt).toContain("Frontend Developer");
    expect(analyzeAnswer(question, "I am excited by interfaces. I know react and css and built a portfolio project to practise.").covered).toContain("A skill the role relies on");
  });
});

describe("analyzeAnswer", () => {
  test("an empty or tiny answer scores zero and misses every point", () => {
    const question = byId("tech-process");
    const result = analyzeAnswer(question, "I do not know");
    expect(result.score).toBe(0);
    expect(result.missed).toHaveLength(question.points.length);
  });

  test("a full technical answer covers every point and scores high", () => {
    const answer =
      "A process has its own memory space while threads inside one process share memory and heap data. " +
      "Creating a thread is lightweight and a context switch between threads is cheaper than between processes. " +
      "For example a browser tab can be a separate process, and sharing data between threads risks a race condition " +
      "so you need a lock or mutex to synchronise access to the shared state.";
    const result = analyzeAnswer(byId("tech-process"), answer);
    expect(result.missed).toEqual([]);
    expect(result.score).toBeGreaterThanOrEqual(90);
  });

  test("a STAR answer is credited for situation, task, action and result", () => {
    const answer =
      "During my final year project our team disagreed about the database. My role was to decide how we compared the options, " +
      "so I built a quick prototype with both and I talked to everyone about the results. In the end we picked one and " +
      "delivered two weeks early, and I learned to settle disagreements with data.";
    const result = analyzeAnswer(byId("beh-conflict"), answer);
    expect(result.missed).toEqual([]);
  });

  test("a short non-answer does not earn fluency points", () => {
    expect(analyzeAnswer(byId("hr-intro"), "Honestly I do not know.").score).toBeLessThan(5);
  });

  test("an off-topic answer misses the points", () => {
    const answer = "I enjoy cricket and playing the guitar on weekends and watching movies with my family at home";
    const result = analyzeAnswer(byId("tech-url"), answer);
    expect(result.covered).toEqual([]);
    expect(result.score).toBe(0);
  });

  test("the plain word 'on' is not mistaken for O(n)", () => {
    const answer = "I enjoy cricket and playing the guitar on weekends and watching movies with my family at home";
    for (const id of ["tech-bigo", "tech-hashmap"]) expect(analyzeAnswer(byId(id), answer).covered).toEqual([]);
  });

  test("filler words lower the score", () => {
    const clean =
      "A hash function maps each key to a bucket in an array. On a collision we use chaining with a linked list per bucket. " +
      "Lookup is O(1) on average, and in the worst case O(n), so the map resizes when the load factor grows.";
    const filled = `basically actually um ${clean} you know basically literally actually um kind of sort of I mean basically`;
    const a = analyzeAnswer(byId("tech-hashmap"), clean);
    const b = analyzeAnswer(byId("tech-hashmap"), filled);
    expect(b.fillers).toBeGreaterThan(5);
    expect(b.score).toBeLessThan(a.score);
  });

  test("averageAnswerScore rounds the mean and handles no answers", () => {
    const question = byId("hr-intro");
    const item = (score: number) => ({ question, answer: "", seconds: 0, analysis: { words: 0, covered: [], missed: [], fillers: 0, score } });
    expect(averageAnswerScore([item(70), item(41)])).toBe(56);
    expect(averageAnswerScore([])).toBe(0);
  });
});
