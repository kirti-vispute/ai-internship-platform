const crypto = require("crypto");
const { PLATFORM_CONFIG } = require("../../../shared/config/platform.config");
const { rankPosts } = require("./linkedin-relevance");

/**
 * Informal "we're hiring" posts on LinkedIn, matched to an intern's skills.
 *
 * LinkedIn forbids scraping and offers no posts API, so this never signs in to
 * or crawls LinkedIn: it asks a web search for public post pages and returns
 * their links. The search is either Serper (Google) or the web search tool of
 * Groq, Gemini, Claude or OpenAI, picked from the API key: the one the intern
 * enters, else one set on the server. Without any key it still returns
 * ready-made LinkedIn searches.
 *
 * An intern's key is used for that one request and is never stored or logged.
 */
const CACHE_MS = 6 * 60 * 60 * 1000; // Searches cost quota or money.
// shortcut: per-process and unbounded, move to the shared cache if interns number in thousands.
const cache = new Map();
const DAY_MS = 24 * 60 * 60 * 1000;
const MODEL_TIMEOUT_MS = 90 * 1000; // A model may run several searches.

// "Posted within" choices, in days. 0 means any time.
const WINDOWS = {
  0: {},
  1: { tbs: "qdr:d", datePosted: "past-24h" },
  7: { tbs: "qdr:w", datePosted: "past-week" },
  30: { tbs: "qdr:m", datePosted: "past-month" },
  90: { tbs: "qdr:m3" }
};

function providerOf(key) {
  if (!/^[\w.-]{20,300}$/.test(key)) return null;
  if (key.startsWith("gsk_")) return "groq";
  if (key.startsWith("sk-ant-")) return "claude";
  // Many services issue "sk-" keys; only OpenAI's shapes may be sent to OpenAI.
  if (/^sk-((proj|svcacct|admin)-[\w-]+|[A-Za-z0-9]{40,})$/.test(key)) return "openai";
  if (/^(AIza|AQ\.)/.test(key)) return "gemini";
  if (/^[a-f0-9]{40}$/.test(key)) return "serper";
  return null;
}

function isPostUrl(url) {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    return protocol === "https:" && /(^|\.)linkedin\.com$/.test(hostname) && /^\/(posts|feed\/update)\//.test(pathname);
  } catch {
    return false;
  }
}

// LinkedIn post ids carry their creation time in the top bits.
function postTime(url) {
  const id = url.match(/(?:activity|ugcPost|share)[-:](\d{19})/)?.[1];
  return id ? Number(BigInt(id) >> 22n) : 0;
}

function searchLinks(skills, role, days) {
  const { datePosted } = WINDOWS[days];
  const terms = [role, ...skills.slice(0, 4)].filter(Boolean);
  return (terms.length ? terms : ["software"]).map((term) => {
    const words = `hiring ${term.replace(/\s*\bintern(ship)?\b/gi, "").trim()} intern`;
    const when = datePosted ? `&datePosted=%22${datePosted}%22` : "";
    return {
      label: term,
      url: `https://www.linkedin.com/search/results/content/?keywords=${encodeURIComponent(words)}${when}&sortBy=%22date_posted%22`
    };
  });
}

function toPosts(items, wanted, days) {
  const oldest = days ? Date.now() - days * DAY_MS : 0;
  const seen = new Set();
  // The same advert is often posted again under a new address. A title naming its author ("… | Name") shows that.
  const titles = new Set();
  const posts = items
    .filter((item) => isPostUrl(item?.link))
    .map((item) => ({ ...item, link: item.link.split("?")[0] }))
    .filter((item) => !seen.has(item.link) && seen.add(item.link))
    .map((item) => ({ ...item, time: postTime(item.link) }))
    // A post whose date is unknown stays in: the search itself was asked for this window.
    .filter((item) => !item.time || item.time >= oldest)
    .map((item) => {
      // Some search tools title a result with its bare domain.
      const title = item.title && !/^[\w.-]+\.[a-z]{2,}$/i.test(item.title) ? item.title.normalize("NFKC") : "LinkedIn post";
      return {
        url: item.link,
        title,
        snippet: item.snippet || "",
        text: item.text || "",
        postedAt: item.time ? new Date(item.time).toISOString().slice(0, 10) : item.date || ""
      };
    })
    .filter((post) => !post.title.includes("|") || (!titles.has(post.title) && titles.add(post.title)));
  return rankPosts(posts, wanted);
}

async function postJson(url, headers, body, timeoutMs) {
  const response = await fetch(url, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw Object.assign(new Error("search_refused"), { status: response.status });
  return response.json();
}

async function searchSerper(key, { q, days, country }) {
  const { tbs } = WINDOWS[days];
  const data = await postJson("https://google.serper.dev/search", { "X-API-KEY": key }, { q, gl: country, tbs, num: 20 }, 10000);
  return data.organic || [];
}

async function searchClaude(key, { prompt }) {
  const data = await postJson(
    "https://api.anthropic.com/v1/messages",
    { "x-api-key": key, "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01" },
    {
      model: "claude-opus-5-6",
      max_tokens: 16000,
      output_config: { effort: "low" },
      fallbacks: "default",
      messages: [{ role: "user", content: prompt }],
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 4, allowed_domains: ["linkedin.com/posts"] }]
    },
    MODEL_TIMEOUT_MS
  );
  const blocks = data.content || [];
  const quoted = new Map(blocks.flatMap((block) => block.citations || []).map((c) => [c.url, c.cited_text]));
  const searches = blocks.filter((block) => block.type === "web_search_tool_result");
  const results = searches.flatMap((block) => (Array.isArray(block.content) ? block.content : []));
  // A failed search comes back inside a 200, as an object in place of the result list.
  const failed = searches.find((block) => !Array.isArray(block.content));
  if (!results.length && failed) throw new Error("search_failed");
  return results.map((r) => ({ link: r.url, title: r.title, snippet: quoted.get(r.url) || "" }));
}

// A page the model opened comes as numbered lines: title, date, the author's headline, a rule, then the post.
function pageText(content) {
  return String(content || "")
    .replace(/^L\d+:[ \t]?/gm, "")
    .replace(/^[\s\S]{0,600}?\d{4}-\d\d-\d\dT[\d:.+-]+/, "")
    // The headline describes the author, not the job.
    .replace(/^\s*\*\*[\s\S]{0,300}?\n---[ \t]*\n/, "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^(URL:|https?:|```|---|#)/.test(line))
    .join(" ");
}

// A preview ends on a whole word.
const preview = (text) => (text.length > 240 ? `${text.slice(0, 240).replace(/\s+\S*$/, "")}…` : text);

// Groq's free tier: the model drives a browser, and the search results come back with it.
// Search results carry titles only; the pages it opens carry the post itself.
async function searchGroq(key, { prompt }) {
  const data = await postJson(
    "https://api.groq.com/openai/v1/chat/completions",
    { Authorization: `Bearer ${key}` },
    {
      model: "openai/gpt-oss-20b",
      messages: [{ role: "user", content: prompt }],
      tools: [{ type: "browser_search" }],
      tool_choice: "required",
      reasoning_effort: "low"
    },
    MODEL_TIMEOUT_MS
  );
  const tools = data.choices?.[0]?.message?.executed_tools || [];
  const resultsOf = (name) => tools.filter((tool) => tool.name === name).flatMap((tool) => tool.search_results?.results || []);
  const opened = new Map(resultsOf("browser.open").map((r) => [r.url, pageText(r.content)]));
  return resultsOf("browser.search").map((r) => {
    const text = (opened.get(r.url) || r.content || "").slice(0, 1500);
    return { link: r.url, title: r.title, snippet: preview(text), text };
  });
}

// For OpenAI and Gemini the cited text is the model's own answer, not the post,
// so no snippet is taken from it.
async function searchOpenai(key, { prompt }) {
  const data = await postJson(
    "https://api.openai.com/v1/responses",
    { Authorization: `Bearer ${key}` },
    {
      model: "gpt-6.3-astra",
      input: prompt,
      tools: [{ type: "web_search", filters: { allowed_domains: ["linkedin.com"] } }],
      include: ["web_search_call.action.sources"]
    },
    MODEL_TIMEOUT_MS
  );
  const output = data.output || [];
  const cited = output
    .flatMap((item) => item.content || [])
    .flatMap((part) => part.annotations || [])
    .filter((a) => a.type === "url_citation");
  const sources = output.flatMap((item) => item.action?.sources || []);
  // Cited first: they have titles, and the first copy of a link is kept.
  return [...cited, ...sources].map((r) => ({ link: r.url, title: r.title }));
}

// Gemini may hand back a Google redirect in place of the page address.
async function followGoogleRedirect(url) {
  try {
    if (new URL(url).hostname !== "vertexaisearch.cloud.google.com") return url;
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10000) });
    return response.headers.get("location") || url;
  } catch {
    return url;
  }
}

// Gemma 4 is free on a Gemini key; the second size stands in when the first is busy.
const GEMMA_MODELS = ["gemma-4-31b-it", "gemma-4-26b-a4b-it"];

async function searchGemini(key, { prompt }) {
  let data;
  for (const model of GEMMA_MODELS) {
    try {
      data = await postJson(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        { "x-goog-api-key": key },
        { contents: [{ parts: [{ text: prompt }] }], tools: [{ google_search: {} }] },
        MODEL_TIMEOUT_MS
      );
      break;
    } catch (error) {
      if (error.status >= 500 && model !== GEMMA_MODELS.at(-1)) continue;
      throw error;
    }
  }
  const chunks = data.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  return Promise.all(chunks.map(async ({ web }) => ({ link: await followGoogleRedirect(web?.uri), title: web?.title })));
}

const SEARCHERS = { serper: searchSerper, groq: searchGroq, gemini: searchGemini, claude: searchClaude, openai: searchOpenai };

// What the intern typed in the chat, oldest first.
function chatMessages(ask) {
  return [ask]
    .flat()
    .map((message) => String(message || "").replace(/\s+/g, " ").trim().slice(0, 200))
    .filter(Boolean)
    .slice(-3);
}

async function fetchHiringPosts({ skills = [], role = "", location = "", days, userKey = "", ask = [] } = {}) {
  const { apiKey, searchKey, country } = PLATFORM_CONFIG.jobAgent.providers.linkedinPosts;
  const within = Number(Object.keys(WINDOWS).find((choice) => choice === String(days)) ?? 7);
  const key = userKey || searchKey || apiKey;
  // SERPER_API_KEY is a Serper key by name; the other two say by their shape.
  const provider = userKey || searchKey ? providerOf(key) : "serper";
  const base = { searches: searchLinks(skills, role, within), posts: [], configured: Boolean(key), error: null };
  if (!key) return base;
  if (!provider) return { ...base, error: "unsupported_key" };

  const messages = chatMessages(ask);
  const latest = messages.at(-1);
  const anyOf = (words) => (words.length ? `(${words.map((word) => `"${word}"`).join(" OR ")})` : "");
  // A typed message says what is wanted, so it replaces the saved role, location and skill filter.
  // shortcut: Serper gets only the last message, so a follow-up loses its subject there; join the messages if Serper is used.
  const q = [
    "site:linkedin.com/posts",
    anyOf(["hiring", "send your resume"]),
    anyOf(["intern", "internship", "fresher"]),
    latest || anyOf(skills.slice(0, 4)),
    latest ? "" : role,
    latest ? "" : location
  ].filter(Boolean).join(" ");
  const prompt = [
    // Without the date a model searches for the year it was trained in and finds only old posts.
    `Today is ${new Date().toISOString().slice(0, 10)}.`,
    "Search the web for public LinkedIn posts (linkedin.com/posts) in which someone is hiring an intern or fresher.",
    "Run two different searches (by role or main skill, and by place), each naming the current month and year.",
    // Saved skills would pull a typed request off its subject, so they are left out of it.
    !latest && skills.length ? `Skills: ${skills.slice(0, 6).join(", ")}.` : "",
    latest ? `The intern's messages, oldest first: ${messages.map((m) => JSON.stringify(m)).join(", ")}. Read them together: a later one narrows or corrects the earlier ones.` : "",
    !latest && role ? `Preferred role: ${role}.` : "",
    !latest && location ? `Location: ${location}.` : "",
    within ? `Only posts from the past ${within === 1 ? "24 hours" : `${within} days`}.` : "",
    "Find as many different posts as you can and reply with a short list, citing the link to each."
  ].filter(Boolean).join(" ");

  const cacheKey = [provider, crypto.createHash("sha256").update(key).digest("hex"), within, prompt, q].join("|");
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) return { ...base, posts: hit.posts };

  try {
    const items = await SEARCHERS[provider](key, { q, prompt, days: within, country });
    const posts = toPosts(items, { skills, role: latest ? "" : role, location, ask: messages }, within);
    cache.set(cacheKey, { at: Date.now(), posts });
    return { ...base, posts };
  } catch (error) {
    if (userKey && (error.status === 401 || error.status === 403)) return { ...base, error: "bad_key" };
    if (error.status === 429) return { ...base, error: "rate_limited" };
    if (error.status) return { ...base, error: `http_${error.status}` };
    if (error.message === "search_failed") return { ...base, error: "search_failed" };
    return { ...base, error: error.name === "TimeoutError" ? "timeout" : "network" };
  }
}

module.exports = { fetchHiringPosts };
