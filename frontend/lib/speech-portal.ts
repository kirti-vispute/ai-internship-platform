import { apiRequest } from "@/lib/api-client";

type Envelope<T> = { data: T };

let availability: Promise<boolean> | null = null;
let failuresInARow = 0;

/** Whether the server can transcribe with Whisper. Asked once per page load. */
export function serverTranscriptionAvailable() {
  availability ??= apiRequest<Envelope<{ serverTranscription: boolean }>>("/api/speech/status")
    .then((response) => response.data.serverTranscription)
    .catch(() => {
      availability = null;
      return false;
    });
  return availability;
}

export async function transcribeAudio(audio: Blob, hint: string) {
  // After repeated failures (quota, outage) stop uploading audio until the page reloads.
  if (failuresInARow >= 3) throw new Error("Server transcription is unavailable");
  const body = new FormData();
  body.append("audio", audio, "speech");
  body.append("hint", hint);
  try {
    const response = await apiRequest<Envelope<{ text: string }>>("/api/speech/transcribe", { method: "POST", body });
    failuresInARow = 0;
    return response.data.text;
  } catch (error) {
    failuresInARow += 1;
    throw error;
  }
}
