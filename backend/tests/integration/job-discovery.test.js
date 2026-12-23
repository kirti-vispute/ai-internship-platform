// Integration tests for the discovery pipeline against the real (in-memory)
// MongoDB: per-source health, failure isolation, quota pacing, and retiring
// listings. Provider fetchJobs() functions are mocked here -- their HTTP
// parsing is covered by job-agent-providers.test.js.
process.env.JSEARCH_API_KEY = "test-key";

const request = require("supertest");
const app = require("../../src/app");
const { createInternWithProfile, authHeader } = require("../helpers/factories");
const ExternalJobListing = require("../../src/modules/job-agent/models/ExternalJobListing");
const JobProviderHealth = require("../../src/modules/job-agent/models/JobProviderHealth");

const jsearchProvider = require("../../src/modules/job-agent/providers/jsearch.provider");
const greenhouseProvider = require("../../src/modules/job-agent/providers/greenhouse.provider");
const leverProvider = require("../../src/modules/job-agent/providers/lever.provider");
const { discoverExternalJobs } = require("../../src/modules/job-agent/services/job-discovery.service");

function okJob(overrides = {}) {
  return {
    source: "linkedin",
    sourceId: "1",
    title: "Backend Intern",
    companyName: "Acme",
    location: "Pune, IN",
    workMode: "remote",
    jobType: "internship",
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: "",
    category: "",
    description: "Build things",
    applyUrl: "https://www.linkedin.com/jobs/view/1",
    postedAt: new Date(),
    raw: null,
    ...overrides
  };
}

const found = (...jobs) => ({ ok: true, skipped: false, reason: null, jobs });

beforeEach(() => {
  jest.spyOn(jsearchProvider, "fetchJobs").mockResolvedValue(found(okJob()));
  jest.spyOn(greenhouseProvider, "fetchJobs").mockResolvedValue({ ok: true, skipped: true, reason: "no_board_tokens_configured", jobs: [] });
  jest.spyOn(leverProvider, "fetchJobs").mockResolvedValue({ ok: true, skipped: true, reason: "no_company_slugs_configured", jobs: [] });
});

afterEach(() => jest.restoreAllMocks());

describe("discoverExternalJobs pipeline", () => {
  test("stores each job under the site it came from, with health per site", async () => {
    jsearchProvider.fetchJobs.mockResolvedValue(found(okJob(), okJob({ source: "naukri", sourceId: "2", applyUrl: "https://www.naukri.com/2" })));
    await discoverExternalJobs();

    expect(await ExternalJobListing.countDocuments({ isActive: true })).toBe(2);
    const naukri = await JobProviderHealth.findOne({ source: "naukri" });
    expect(naukri).toMatchObject({ status: "ok", jobsFetched: 1 });
    const indeed = await JobProviderHealth.findOne({ source: "indeed" });
    expect(indeed).toMatchObject({ status: "ok", jobsFetched: 0 });
  });

  test("does not spend a second search inside the quota interval", async () => {
    await discoverExternalJobs();
    await discoverExternalJobs();
    expect(jsearchProvider.fetchJobs).toHaveBeenCalledTimes(1);
  });

  test("a failed search is recorded, keeps existing listings, and is retried next time", async () => {
    jsearchProvider.fetchJobs.mockResolvedValue({ ok: false, skipped: false, reason: "http_429", jobs: [] });
    await discoverExternalJobs();
    await discoverExternalJobs();

    expect(jsearchProvider.fetchJobs).toHaveBeenCalledTimes(2);
    expect(await JobProviderHealth.findOne({ source: "linkedin" })).toMatchObject({ status: "failed", reason: "http_429" });
  });

  test("retires aggregated listings by age, not by absence from one search", async () => {
    await discoverExternalJobs();
    await ExternalJobListing.updateOne({ sourceId: "1" }, { $set: { fetchedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) } });
    await ExternalJobListing.create(okJob({ sourceId: "recent" }));
    await JobProviderHealth.deleteMany({});
    jsearchProvider.fetchJobs.mockResolvedValue(found());

    await discoverExternalJobs();

    const active = Object.fromEntries((await ExternalJobListing.find().lean()).map((l) => [l.sourceId, l.isActive]));
    expect(active).toEqual({ 1: false, recent: true });
  });

  test("a company board that stops listing a job retires it without deleting it", async () => {
    const posting = (id) => okJob({ source: "greenhouse", sourceId: id, applyUrl: `https://boards.greenhouse.io/acme/${id}` });
    greenhouseProvider.fetchJobs.mockResolvedValueOnce(found(posting("a"), posting("b")));
    await discoverExternalJobs();
    greenhouseProvider.fetchJobs.mockResolvedValueOnce(found(posting("b")));
    await discoverExternalJobs();

    const boards = await ExternalJobListing.find({ source: "greenhouse" }).lean();
    expect(Object.fromEntries(boards.map((l) => [l.sourceId, l.isActive]))).toEqual({ a: false, b: true });
  });
});

describe("removed job websites", () => {
  test("their leftover listings and health rows are never served", async () => {
    await ExternalJobListing.collection.insertOne({ ...okJob({ source: "remoteok", sourceId: "old", title: "Leftover Listing" }), isActive: true, fetchedAt: new Date() });
    await JobProviderHealth.create({ source: "remoteok", status: "ok" });
    await discoverExternalJobs();

    const { user } = await createInternWithProfile();
    const feed = await request(app).get("/api/job-agent/feed?limit=50").set(authHeader(user));
    expect(feed.body.data.jobs.map((job) => job.source)).toEqual(["linkedin"]);

    const providers = await request(app).get("/api/job-agent/providers").set(authHeader(user));
    expect(providers.body.data.providers.map((p) => p.source)).not.toContain("remoteok");
  });
});

describe("POST /api/job-agent/insights", () => {
  test("returns a briefing and a job analysis built from the server's own feed", async () => {
    await discoverExternalJobs();
    const { user } = await createInternWithProfile();

    const brief = await request(app).post("/api/job-agent/insights/brief").set(authHeader(user));
    expect(brief.status).toBe(200);
    expect(brief.body.data.brief.picks[0]).toMatchObject({ source: "linkedin", sourceId: "1" });

    const analysis = await request(app).post("/api/job-agent/insights/job").set(authHeader(user)).send({ jobSource: "linkedin", jobRef: "1" });
    expect(analysis.status).toBe(200);
    expect(["apply", "stretch", "skip"]).toContain(analysis.body.data.analysis.verdict);

    const missing = await request(app).post("/api/job-agent/insights/job").set(authHeader(user)).send({ jobSource: "linkedin", jobRef: "nope" });
    expect(missing.status).toBe(404);
    const bad = await request(app).post("/api/job-agent/insights/job").set(authHeader(user)).send({ jobSource: { $ne: null }, jobRef: "1" });
    expect(bad.status).toBe(400);
  });
});
