/**
 * Energy-based voice activity detector, for browsers without speech recognition.
 * Feed it one loudness reading (RMS, 0 to 1) at a time; it reports where an
 * utterance starts and ends. The threshold follows the room's noise floor, so a
 * fan does not count as speech.
 */
export function createVoiceDetector({ minThreshold = 0.012, silenceMs = 800, maxMs = 20000 } = {}) {
  let floor = 0.004;
  let startedAt: number | null = null;
  let lastVoiceAt = 0;
  let loudReadings = 0;

  return (rms: number, now: number): "start" | "end" | null => {
    const loud = rms > Math.max(minThreshold, floor * 3);
    if (!loud) floor = floor * 0.95 + rms * 0.05;

    if (startedAt === null) {
      // Two loud readings in a row: a single one is a click or a key press.
      loudReadings = loud ? loudReadings + 1 : 0;
      if (loudReadings < 2) return null;
      startedAt = now;
      lastVoiceAt = now;
      return "start";
    }
    if (loud) lastVoiceAt = now;
    if (now - lastVoiceAt < silenceMs && now - startedAt < maxMs) return null;
    startedAt = null;
    loudReadings = 0;
    return "end";
  };
}
