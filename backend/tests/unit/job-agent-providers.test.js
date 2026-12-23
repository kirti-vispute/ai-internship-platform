// Unit tests for every AI Job Agent provider adapter. Each provider's
// fetchJobs() contract is "never throws, always resolves to
// {ok, skipped, reason, jobs}" -- these tests exercise that contract
// directly against a mocked global.fetch, so no network or database access
// is needed.
//
// Provider config (enabled flags, credentials, board tokens) is read from
// PLATFORM_CONFIG at require-time and frozen, exactly like
// job-agent-feature-flag.test.js's FEATURE_FLAGS -- so toggling an env var
// between tests requires jest.resetModules() + a fresh require, not just
// reassigning process.env after the module is already loaded.
function freshRequire(modulePath) {
  jest.resetModules();
  // eslint-disable-next-line global-require, import/no-dynamic-require
  return require(modulePath);
}

function mockFetchOnce(responses) {
  const queue = Array.isArray(responses) ? [...responses] : [responses];
  global.fetch = jest.fn(() => {
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next.throws) return Promise.reject(next.throws);
    return Promise.resolve({
      ok: next.ok !== false,
      status: next.status || 200,
      json: () => Promise.resolve(next.body)
    });
  });
}

const ENV_KEYS = [
  "JOB_PROVIDER_ARBEITNOW_ENABLED",
  "JOB_PROVIDER_THEMUSE_ENABLED",
  "JOB_PROVIDER_REMOTEOK_ENABLED",
  "JOB_PROVIDER_GREENHOUSE_ENABLED",
  "JOB_PROVIDER_GREENHOUSE_BOARD_TOKENS",
  "JOB_PROVIDER_LEVER_ENABLED",
  "JOB_PROVIDER_LEVER_COMPANY_SLUGS",
  "JOB_PROVIDER_JOOBLE_ENABLED",
  "JOOBLE_API_KEY"
];
const originalEnv = {};
ENV_KEYS.forEach((k) => { originalEnv[k] = process.env[k]; });

afterEach(() => {
  ENV_KEYS.forEach((k) => {
    if (originalEnv[k] === undefined) delete process.env[k];
    else process.env[k] = originalEnv[k];
  });
  delete global.fetch;
  jest.resetModules();
});

describe("jsearch.provider (LinkedIn, Indeed, Naukri, Unstop, HireDoor only)", () => {
  const posting = (id, link, extra = {}) => ({ job_id: id, job_title: "SWE Intern", employer_name: "Acme", job_apply_link: link, job_city: "Pune", job_country: "IN", ...extra });

  test("is skipped as missing_credentials without a key", async () => {
    delete process.env.JSEARCH_API_KEY;
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/jsearch.provider");
    expect(await fetchJobs({ query: "intern" })).toEqual({ ok: true, skipped: true, reason: "missing_credentials", jobs: [] });
  });

  test("keeps only postings that can be applied to on a trusted site, and drops every other job website", async () => {
    process.env.JSEARCH_API_KEY = "test-key";
    mockFetchOnce({
      body: {
        data: [
          posting("1", "https://in.linkedin.com/jobs/view/1", { job_employment_type: "Internship", job_is_remote: true }),
          posting("2", "https://somejobs.example/2", { apply_options: [{ apply_link: "https://www.naukri.com/job-2" }] }),
          posting("3", "https://somejobs.example/3"),
          posting("4", "https://notlinkedin.com/4")
        ]
      }
    });
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/jsearch.provider");
    const { jobs } = await fetchJobs({ query: "intern" });
    expect(jobs.map((job) => [job.sourceId, job.source])).toEqual([["1", "linkedin"], ["2", "naukri"]]);
    expect(jobs[0]).toMatchObject({ jobType: "internship", workMode: "remote", location: "Pune, IN" });
    expect(jobs[1]).toMatchObject({ workMode: "", applyUrl: "https://www.naukri.com/job-2" });
  });

  test("falls back to the older /search path, and reports the HTTP status on failure", async () => {
    process.env.JSEARCH_API_KEY = "test-key";
    global.fetch = jest.fn((url) => Promise.resolve({ ok: false, status: String(url).includes("search-v2") ? 404 : 403 }));
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/jsearch.provider");
    const result = await fetchJobs({ query: "intern" });
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ ok: false, reason: "http_403", jobs: [] });
  });
});

describe("greenhouse.provider (per-company board tokens, legitimate company-career-page API)", () => {
  test("is skipped when no board tokens are configured", async () => {
    delete process.env.JOB_PROVIDER_GREENHOUSE_BOARD_TOKENS;
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/greenhouse.provider");
    const result = await fetchJobs({});
    expect(result).toEqual({ ok: true, skipped: true, reason: "no_board_tokens_configured", jobs: [] });
  });

  test("fetches every configured board and tags each job with its board token as the company", async () => {
    process.env.JOB_PROVIDER_GREENHOUSE_BOARD_TOKENS = "acme";
    mockFetchOnce({ body: { jobs: [{ id: 1, title: "SWE Intern", absolute_url: "https://acme.com/jobs/1", location: { name: "Remote" }, updated_at: "2026-01-01T00:00:00Z", content: "<p>Code</p>", departments: [{ name: "Engineering" }] }] } });
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/greenhouse.provider");
    const result = await fetchJobs({});
    expect(result.ok).toBe(true);
    expect(result.jobs[0]).toMatchObject({ source: "greenhouse", sourceId: "acme:1", companyName: "acme", workMode: "remote" });
  });

  test("one board's failure never blocks another board's jobs, and is reported in partialFailures", async () => {
    process.env.JOB_PROVIDER_GREENHOUSE_BOARD_TOKENS = "goodco,badco";
    global.fetch = jest.fn((url) => {
      if (String(url).includes("badco")) return Promise.resolve({ ok: false, status: 404 });
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ jobs: [{ id: 2, title: "Backend Dev", absolute_url: "https://goodco.com/jobs/2", location: { name: "NY" } }] }) });
    });
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/greenhouse.provider");
    const result = await fetchJobs({});
    expect(result.ok).toBe(true);
    expect(result.jobs).toHaveLength(1);
    expect(result.jobs[0].companyName).toBe("goodco");
    expect(result.partialFailures).toEqual(["greenhouse_http_404"]);
  });
});

describe("lever.provider (per-company slugs, legitimate company-career-page API)", () => {
  test("is skipped when no company slugs are configured", async () => {
    delete process.env.JOB_PROVIDER_LEVER_COMPANY_SLUGS;
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/lever.provider");
    const result = await fetchJobs({});
    expect(result).toEqual({ ok: true, skipped: true, reason: "no_company_slugs_configured", jobs: [] });
  });

  test("normalizes a configured company's postings", async () => {
    process.env.JOB_PROVIDER_LEVER_COMPANY_SLUGS = "spotify";
    mockFetchOnce({ body: [{ id: "abc", text: "Mobile Engineer", hostedUrl: "https://jobs.lever.co/spotify/abc", categories: { location: "Remote - EMEA", team: "Engineering", commitment: "Full-time" }, descriptionPlain: "Build mobile apps", createdAt: 1700000000000 }] });
    const { fetchJobs } = freshRequire("../../src/modules/job-agent/providers/lever.provider");
    const result = await fetchJobs({});
    expect(result.ok).toBe(true);
    expect(result.jobs[0]).toMatchObject({ source: "lever", sourceId: "spotify:abc", companyName: "spotify", workMode: "remote" });
  });
});
