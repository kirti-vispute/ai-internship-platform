import { describe, expect, it } from "vitest";
import { englishVoices, splitForSpeech } from "@/lib/use-speech-voice";
import { createVoiceDetector } from "@/lib/voice-activity";

/** Feeds one reading every 50 ms and returns the events with their times. */
function listen(levels: Array<[loudness: number, readings: number]>, detect = createVoiceDetector()) {
  const events: Array<[string, number]> = [];
  let now = 0;
  for (const [loudness, readings] of levels) {
    for (let i = 0; i < readings; i += 1) {
      now += 50;
      const event = detect(loudness, now);
      if (event) events.push([event, now]);
    }
  }
  return events;
}

describe("voice activity detector", () => {
  it("reports one utterance, ending after the pause that follows it", () => {
    expect(listen([[0.002, 20], [0.1, 20], [0.002, 40]])).toEqual([
      ["start", 1100],
      ["end", 2800]
    ]);
  });

  it("ignores a single click and steady background noise", () => {
    expect(listen([[0.002, 20], [0.3, 1], [0.002, 20]])).toEqual([]);
    expect(listen([[0.008, 200]])).toEqual([]);
  });

  it("cuts a long monologue into pieces", () => {
    const events = listen([[0.1, 100]], createVoiceDetector({ maxMs: 2000 }));
    expect(events.map(([event]) => event)).toEqual(["start", "end", "start", "end", "start"]);
  });
});

describe("question voice", () => {
  const voice = (name: string, lang: string) => ({ name, lang });

  it("prefers natural voices, then English accents, and drops other languages", () => {
    const names = englishVoices([
      voice("Microsoft David", "en-US"),
      voice("Google UK English Female", "en-GB"),
      voice("Microsoft Aria Online (Natural)", "en-US"),
      voice("Google français", "fr-FR")
    ]).map((item) => item.name);
    expect(names).toEqual(["Microsoft Aria Online (Natural)", "Google UK English Female", "Microsoft David"]);
  });

  it("speaks sentence by sentence without breaking words like Node.js", () => {
    expect(splitForSpeech("Tell me about Node.js. Why did you choose it?")).toEqual(["Tell me about Node.js.", "Why did you choose it?"]);
    const long = splitForSpeech("word ".repeat(100));
    expect(long.every((part) => part.length <= 180)).toBe(true);
    expect(long.join(" ").split(" ")).toHaveLength(100);
  });
});
