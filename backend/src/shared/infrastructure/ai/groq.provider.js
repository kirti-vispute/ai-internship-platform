const { PLATFORM_CONFIG } = require("../../config/platform.config");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_RETRY_WAIT_MS = 5000;

// Set after a 429 too long to wait out, so later calls fall back at once
// instead of spending the free tier's small daily request quota.
let cooldownUntil = 0;

async function completeWithGroq({ systemPrompt, userPrompt, maxTokens = 1024, temperature = 0.2, json = false }) {
  if (!PLATFORM_CONFIG.ai.groqApiKey) {
    throw new Error("Groq API key not configured");
  }
  if (Date.now() < cooldownUntil) {
    throw new Error("Groq is rate limited, cooling down");
  }

  const model = PLATFORM_CONFIG.ai.groqModel;
  const body = JSON.stringify({
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    temperature,
    max_completion_tokens: maxTokens,
    // gpt-oss spends completion tokens on hidden reasoning: without a low
    // effort setting a small budget can come back with no answer at all.
    ...(/gpt-oss/i.test(model) ? { reasoning_effort: "low", include_reasoning: false } : {}),
    ...(json ? { response_format: { type: "json_object" } } : {})
  });

  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PLATFORM_CONFIG.ai.groqApiKey}`,
        "Content-Type": "application/json"
      },
      body,
      signal: AbortSignal.timeout(20000)
    });

    if (response.ok) {
      const payload = await response.json();
      const content = String(payload?.choices?.[0]?.message?.content || "").trim();
      if (!content) {
        throw new Error("Groq returned empty content");
      }
      return { provider: "groq", model, content };
    }

    if (response.status === 429 || response.status >= 500) {
      const waitMs = (Number(response.headers?.get("retry-after")) || 1) * 1000;
      if (attempt === 0 && waitMs <= MAX_RETRY_WAIT_MS) {
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        continue;
      }
      if (response.status === 429) cooldownUntil = Date.now() + waitMs;
    }

    const errorText = await response.text();
    throw new Error(`Groq request failed (${response.status}): ${errorText.slice(0, 200)}`);
  }
}

module.exports = { completeWithGroq };
