// Groq free tier: reasoning models need a low-effort setting to answer at all,
// and a long rate limit must not be retried into.
function freshProvider() {
  jest.resetModules();
  process.env.GROQ_API_KEY = "test-key";
  process.env.GROQ_MODEL = "openai/gpt-oss-20b";
  return require("../../src/shared/infrastructure/ai/groq.provider");
}

const respond = (status, body, retryAfter) => ({
  ok: status === 200,
  status,
  headers: { get: () => retryAfter },
  json: async () => body,
  text: async () => "error"
});
const answer = respond(200, { choices: [{ message: { content: "hi" } }] });

test("asks a gpt-oss model for low reasoning effort and JSON when requested", async () => {
  const { completeWithGroq } = freshProvider();
  global.fetch = jest.fn(async () => answer);
  await completeWithGroq({ systemPrompt: "s", userPrompt: "u", json: true });
  expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toMatchObject({
    reasoning_effort: "low",
    include_reasoning: false,
    max_completion_tokens: 1024,
    response_format: { type: "json_object" }
  });
});

test("retries once after a short rate limit", async () => {
  const { completeWithGroq } = freshProvider();
  global.fetch = jest.fn().mockResolvedValueOnce(respond(429, {}, "0.01")).mockResolvedValueOnce(answer);
  await expect(completeWithGroq({ systemPrompt: "s", userPrompt: "u" })).resolves.toMatchObject({ content: "hi" });
  expect(global.fetch).toHaveBeenCalledTimes(2);
});

test("after a long rate limit, stops calling Groq until it has passed", async () => {
  const { completeWithGroq } = freshProvider();
  global.fetch = jest.fn(async () => respond(429, {}, "3600"));
  await expect(completeWithGroq({ systemPrompt: "s", userPrompt: "u" })).rejects.toThrow("429");
  await expect(completeWithGroq({ systemPrompt: "s", userPrompt: "u" })).rejects.toThrow("cooling down");
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
