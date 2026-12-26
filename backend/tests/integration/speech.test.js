const request = require("supertest");
const app = require("../../src/app");
const { PLATFORM_CONFIG } = require("../../src/shared/config/platform.config");
const { createInternWithProfile, authHeader } = require("../helpers/factories");

const AUDIO = Buffer.from("fake-webm-bytes");

async function intern(email) {
  const { user } = await createInternWithProfile({ user: { email } });
  return authHeader(user);
}

function upload(headers, { type = "audio/webm", hint = "What is a closure?" } = {}) {
  return request(app)
    .post("/api/speech/transcribe")
    .set(headers)
    .field("hint", hint)
    .attach("audio", AUDIO, { filename: "speech", contentType: type });
}

describe("speech transcription", () => {
  const { enabled: originalEnabled, groqApiKey: originalKey } = PLATFORM_CONFIG.ai;
  const originalFetch = global.fetch;

  // The test setup turns AI off; these tests are about the AI layer itself.
  beforeEach(() => {
    PLATFORM_CONFIG.ai.enabled = true;
  });

  afterEach(() => {
    PLATFORM_CONFIG.ai.enabled = originalEnabled;
    PLATFORM_CONFIG.ai.groqApiKey = originalKey;
    global.fetch = originalFetch;
  });

  it("requires a signed-in user", async () => {
    expect((await request(app).get("/api/speech/status")).status).toBe(401);
  });

  it("reports the server layer as off without a key and refuses audio", async () => {
    PLATFORM_CONFIG.ai.groqApiKey = "";
    const headers = await intern("speech.off@test.com");

    const status = await request(app).get("/api/speech/status").set(headers);
    expect(status.body.data).toEqual({ serverTranscription: false });
    expect((await upload(headers)).status).toBe(503);
  });

  it("sends the recording to Whisper with the question as a spelling hint", async () => {
    PLATFORM_CONFIG.ai.groqApiKey = "test-key";
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ text: " A closure keeps its scope. " }) });
    const headers = await intern("speech.on@test.com");

    const res = await upload(headers);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ text: "A closure keeps its scope." });
    const [url, init] = global.fetch.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
    expect(init.body.get("model")).toBe("whisper-large-v3-turbo");
    expect(init.body.get("prompt")).toBe("What is a closure?");
    expect(init.body.get("file").name).toBe("speech.webm");
  });

  it("answers 502 when Whisper fails and rejects files that are not audio", async () => {
    PLATFORM_CONFIG.ai.groqApiKey = "test-key";
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 429, text: async () => "rate limited" });
    const headers = await intern("speech.fail@test.com");

    expect((await upload(headers)).status).toBe(502);
    expect((await upload(headers, { type: "text/plain" })).status).toBe(400);
  });
});
