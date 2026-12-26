const asyncHandler = require("../../../shared/utils/asyncHandler");
const AppError = require("../../../shared/utils/AppError");
const { sendSuccess } = require("../../../shared/utils/api-response");
const { PLATFORM_CONFIG } = require("../../../shared/config/platform.config");
const { transcribeWithGroq } = require("../../../shared/infrastructure/ai/groq.provider");

// Whisper reads at most 224 tokens of prompt; this stays under it.
const MAX_HINT_CHARS = 600;

function isTranscriptionConfigured() {
  return Boolean(PLATFORM_CONFIG.ai.enabled && PLATFORM_CONFIG.ai.groqApiKey);
}

exports.getStatus = (req, res) => sendSuccess(res, { data: { serverTranscription: isTranscriptionConfigured() } });

exports.transcribe = asyncHandler(async (req, res) => {
  if (!isTranscriptionConfigured()) throw new AppError("Server transcription is not configured", 503);
  if (!req.file?.buffer?.length) throw new AppError("An audio recording is required", 400);

  let text;
  try {
    text = await transcribeWithGroq({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      prompt: String(req.body?.hint || "").slice(0, MAX_HINT_CHARS)
    });
  } catch (error) {
    throw new AppError(error.message, 502);
  }
  return sendSuccess(res, { data: { text } });
});
