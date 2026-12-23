// The agent's AI layer must never invent a job or a skill, and must still
// answer when the model is down or replies with junk.
jest.mock("../../src/shared/infrastructure/ai/ai-provider.router", () => ({ routeCompletion: jest.fn() }));

const { routeCompletion } = require("../../src/shared/infrastructure/ai/ai-provider.router");
const { buildShortlistBrief, analyzeJob } = require("../../src/modules/job-agent/services/job-insight.service");

const job = (id, extra = {}) => ({
  id,
  source: "linkedin",
  sourceId: id,
  title: `Role ${id}`,
  companyName: "Acme",
  fitScore: 80,
  explanation: "Matches React.",
  matchedRequiredSkills: ["React"],
  missingRequiredSkills: ["Docker"],
  eligibilityConcerns: [],
  description: "",
  ...extra
});

const internProfile = { fullName: "Asha Rao", email: "asha@example.com", mobile: "9999999999", skills: ["React"] };
const reply = (value) => routeCompletion.mockResolvedValue({ provider: "groq", content: JSON.stringify(value) });

afterEach(() => routeCompletion.mockReset());

test("drops picks for jobs that were not offered and skill gaps no job asked for", async () => {
  reply({ headline: "Start here", picks: [{ n: 2, why: "Closest fit", nextStep: "Apply" }, { n: 9, why: "Made up" }], skillGaps: ["docker", "Rust"] });
  const brief = await buildShortlistBrief({ internProfile, jobs: [job("a"), job("b")], userId: "u" });
  expect(brief.picks.map((p) => p.id)).toEqual(["b"]);
  expect(brief.skillGaps).toEqual(["Docker"]);
  expect(brief.provider).toBe("groq");
});

test("never sends the candidate's name, email or phone", async () => {
  reply({});
  await buildShortlistBrief({ internProfile, jobs: [job("a")], userId: "u" });
  expect(routeCompletion.mock.calls[0][0].userPrompt).not.toMatch(/Asha|example\.com|9999999999/);
});

test("falls back to the fit scores when the model fails or answers junk", async () => {
  routeCompletion.mockRejectedValue(new Error("429"));
  const brief = await buildShortlistBrief({ internProfile, jobs: [job("a")], userId: "u" });
  expect(brief.provider).toBe("rules");
  expect(brief.picks[0]).toMatchObject({ id: "a", why: "Matches React." });

  routeCompletion.mockResolvedValue({ provider: "groq", content: "not json" });
  const analysis = await analyzeJob({ internProfile, job: job("a"), userId: "u" });
  expect(analysis).toMatchObject({ provider: "rules", verdict: "apply" });
});

test("a role the matcher rules out stays ruled out whatever the model says", async () => {
  reply({ verdict: "apply", summary: "Great fit." });
  const analysis = await analyzeJob({ internProfile, job: job("a", { fitScore: 20, roleRelevance: { tag: "unrelated" } }), userId: "u" });
  expect(analysis.verdict).toBe("skip");
});

describe("buildShortlistBrief weak matches", () => {
  test("never tells the candidate to act on a job under 50% fit", async () => {
    const brief = await buildShortlistBrief({
      internProfile: {},
      preference: null,
      jobs: [{ id: "w", title: "Off Role", companyName: "X", fitScore: 45 }],
      userId: "u1"
    });
    expect(brief.picks).toEqual([]);
  });
});
