const express = require("express");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const speechController = require("../controllers/speech.controller");
const authMiddleware = require("../../../shared/middleware/auth.middleware");
const AppError = require("../../../shared/utils/AppError");

const router = express.Router();

// One request per spoken sentence, so this route has its own budget instead of
// eating the shared /api one (see app.js).
router.use(rateLimit({ windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false }));
router.use(authMiddleware);

// Audio stays in memory and is never written to disk. An utterance is well under 1 MB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2 },
  fileFilter: (req, file, cb) => {
    // MediaRecorder labels audio-only WebM as audio/webm, some browsers as video/webm.
    if (/^(audio\/|video\/webm)/.test(file.mimetype)) return cb(null, true);
    return cb(new AppError("Only audio recordings are accepted", 400));
  }
});

router.get("/status", speechController.getStatus);
router.post("/transcribe", upload.single("audio"), speechController.transcribe);

module.exports = router;
