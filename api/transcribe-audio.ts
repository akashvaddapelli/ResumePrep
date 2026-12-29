import { gemini, handler, HttpError } from "./_lib.js";

// Vercel rejects request bodies over 4.5 MB.
const MAX_AUDIO_SIZE = 4 * 1024 * 1024;

export const POST = handler("transcribe-audio", async ({ audio, mimeType }) => {
  if (!audio || typeof audio !== "string" || audio.length > MAX_AUDIO_SIZE) {
    throw new HttpError(400, "The recording is missing or too long");
  }
  const type = typeof mimeType === "string" && mimeType.includes("webm") ? "audio/webm" : "audio/m4a";
  const text = await gemini([
    { inlineData: { mimeType: type, data: audio } },
    { text: "Transcribe this audio recording exactly as spoken. Return ONLY the transcribed text, nothing else. No quotes, no labels, no formatting — just the raw spoken words." },
  ], undefined, false, true);
  return { text };
});
