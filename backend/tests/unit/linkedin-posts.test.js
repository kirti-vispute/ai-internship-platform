const MODULE = "../../src/modules/job-agent/providers/linkedin-posts.provider";

function load(apiKey, searchKey = "") {
  jest.resetModules();
  process.env.SERPER_API_KEY = apiKey;
  process.env.LINKEDIN_SEARCH_API_KEY = searchKey;
  // eslint-disable-next-line global-require, import/no-dynamic-require
  return require(MODULE);
}

afterEach(() => {
  delete process.env.SERPER_API_KEY;
  delete process.env.LINKEDIN_SEARCH_API_KEY;
  delete global.fetch;
});

test("without a key: no request, but LinkedIn searches built from the skills", async () => {
  global.fetch = jest.fn();
  const result = await load("").fetchHiringPosts({ skills: ["React", "Node.js"] });
  expect(global.fetch).not.toHaveBeenCalled();
  expect(result.configured).toBe(false);
  expect(result.searches.map((s) => s.label)).toEqual(["React", "Node.js"]);
  expect(result.searches[0].url).toContain("linkedin.com/search/results/content/?keywords=hiring%20React%20intern");
});

test("keeps only real LinkedIn post links, ranks by matched skills, caches", async () => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({
      organic: [
        { link: "https://www.linkedin.com/posts/a_one", title: "Hiring intern", snippet: "Java needed" },
        { link: "https://in.linkedin.com/posts/b_two", title: "Hiring React intern", snippet: "Node.js a plus", date: "2 days ago" },
        { link: "https://www.linkedin.com/jobs/view/1", title: "job page" },
        { link: "https://evil-linkedin.com/posts/x", title: "lookalike" }
      ]
    })
  }));
  const provider = load("key");
  const result = await provider.fetchHiringPosts({ skills: ["React", "Node.js", "Java"] });
  expect(result.posts.map((p) => p.url)).toEqual(["https://in.linkedin.com/posts/b_two", "https://www.linkedin.com/posts/a_one"]);
  expect(result.posts[0].matchedSkills).toEqual(["React", "Node.js"]);
  await provider.fetchHiringPosts({ skills: ["React", "Node.js", "Java"] });
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test("a failed search reports an error and keeps the search links", async () => {
  global.fetch = jest.fn(async () => ({ ok: false, status: 403 }));
  const result = await load("bad").fetchHiringPosts({ skills: ["SQL"] });
  expect(result).toMatchObject({ posts: [], error: "http_403" });
  expect(result.searches).toHaveLength(1);
});

const KEYS = { claude: "sk-ant-test-0000000000000000", openai: "sk-proj-test-000000000000000000", gemini: "AIzaTest0000000000000000000", groq: "gsk_test0000000000000000000" };
// A LinkedIn post id created `days` ago.
const postLink = (days) => `https://www.linkedin.com/posts/x_hiring-activity-${BigInt(Date.now() - days * 86400000) << 22n}-ab?utm_source=share`;

test.each([
  ["claude", "api.anthropic.com", "x-api-key", { content: [{ type: "web_search_tool_result", content: [{ type: "web_search_result", url: postLink(2), title: "Hiring React intern" }, { type: "web_search_result", url: postLink(40), title: "old" }] }] }],
  ["openai", "api.openai.com", "Authorization", { output: [{ type: "web_search_call", action: { sources: [{ url: postLink(2) }, { url: postLink(40) }] } }] }],
  ["gemini", "generativelanguage.googleapis.com", "x-goog-api-key", { candidates: [{ groundingMetadata: { groundingChunks: [{ web: { uri: postLink(2), title: "linkedin.com" } }, { web: { uri: postLink(40) } }] } }] }],
  ["groq", "api.groq.com", "Authorization", { choices: [{ message: { executed_tools: [{ name: "browser.search", search_results: { results: [{ url: postLink(2), title: "Hiring React intern" }, { url: postLink(40), title: "old" }] } }] } }] }]
])("a %s key searches with that provider and drops posts older than the window", async (name, host, header, body) => {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => body }));
  const result = await load("").fetchHiringPosts({ skills: ["React"], days: "30", userKey: KEYS[name] });
  const [url, options] = global.fetch.mock.calls[0];
  expect(new URL(url).hostname).toBe(host);
  expect(options.headers[header]).toContain(KEYS[name]);
  expect(result.error).toBeNull();
  expect(result.posts).toHaveLength(1);
  expect(result.posts[0].url).not.toContain("?");
  expect(result.posts[0].postedAt).toBe(new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10));
});

test("an unknown key is never sent anywhere; a refused key says so", async () => {
  global.fetch = jest.fn(async () => ({ ok: false, status: 401 }));
  const provider = load("");
  expect((await provider.fetchHiringPosts({ userKey: "sk-ms-another-service-000000000000" })).error).toBe("unsupported_key");
  expect(global.fetch).not.toHaveBeenCalled();
  expect((await provider.fetchHiringPosts({ userKey: KEYS.claude })).error).toBe("bad_key");
});

test("a server key of any supported kind lists posts without the intern entering one", async () => {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ choices: [{ message: {} }] }) }));
  const result = await load("", KEYS.groq).fetchHiringPosts({ skills: ["React"] });
  expect(new URL(global.fetch.mock.calls[0][0]).hostname).toBe("api.groq.com");
  expect(result).toMatchObject({ configured: true, error: null });
});

test("a busy Gemma model is retried on the second size", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ candidates: [] }) });
  const result = await load("").fetchHiringPosts({ userKey: KEYS.gemini });
  expect(global.fetch).toHaveBeenCalledTimes(2);
  expect(global.fetch.mock.calls[1][0]).toContain("gemma-4-26b-a4b-it");
  expect(result.error).toBeNull();
});

test("a chat message is what gets searched, in place of the saved role and location", async () => {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ organic: [] }) }));
  await load("key").fetchHiringPosts({ skills: ["React"], role: "Designer", location: "Delhi", ask: ["java intern", "remote  only"] });
  const { q } = JSON.parse(global.fetch.mock.calls[0][1].body);
  expect(q).toContain("remote only");
  expect(q).not.toContain("Delhi");
  expect(q).not.toContain("React");
});

test("drops posts meant for experienced people unless juniors are welcome too", async () => {
  const post = (id, snippet) => ({ link: `https://www.linkedin.com/posts/${id}`, title: "Hiring", snippet });
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({
      organic: [
        post("a", "Are you an experienced IT professional?"),
        post("b", "Backend developer, 3-5 years, international team"),
        post("c", "5+ yrs in Java"),
        post("d", "Internship: learn from experienced engineers"),
        post("e", "0-2 years, apply now")
      ]
    })
  }));
  const result = await load("key").fetchHiringPosts({ skills: ["Java"] });
  expect(result.posts.map((p) => p.url.slice(-1)).sort()).toEqual(["d", "e"]);
});

test("a follow-up keeps the earlier request and is not pulled towards saved skills", async () => {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ choices: [] }) }));
  await load("", KEYS.groq).fetchHiringPosts({ skills: ["Python"], ask: ["React internship", "only remote ones"] });
  const prompt = JSON.parse(global.fetch.mock.calls[0][1].body).messages[0].content;
  expect(prompt).toContain('"React internship", "only remote ones"');
  expect(prompt).not.toContain("Python");
});

test("shows the words of an opened post, without the page header or the author's headline", async () => {
  const link = postLink(2);
  const page = `L0: \nL1: URL:\nL2: ${link}\nL3: \`\`\`\nL4: # Hiring | Asha · LinkedIn\nL5: · 2026-12-17T00:00:00+00:00\nL6: \nL7: **Asha**: Java guru.\nL8: \nL9: ---\nL10: \nL11: We need a React intern.\nL12: Location: Pune`;
  const tool = (name, results) => ({ name, search_results: { results } });
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { executed_tools: [tool("browser.search", [{ url: link, title: "Hiring | Asha" }]), tool("browser.open", [{ url: link, content: page }])] } }] })
  }));
  const { posts } = await load("", KEYS.groq).fetchHiringPosts({ skills: ["React", "Java"] });
  expect(posts[0].snippet).toBe("We need a React intern. Location: Pune");
  expect(posts[0].matchedSkills).toEqual(["React"]);
});
