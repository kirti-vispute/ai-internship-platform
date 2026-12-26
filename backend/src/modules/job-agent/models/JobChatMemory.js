const mongoose = require("mongoose");

// The job chat's memory: what an intern said they have and want. Append-only, so
// starting again never erases earlier answers; the newest entry is the one in use.
const jobChatMemorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    skills: [{ type: String, trim: true }],
    role: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

jobChatMemorySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("JobChatMemory", jobChatMemorySchema);
