import { gemini, handler, HttpError, parseJson } from "./_lib.js";

const MAX_QUESTION_LENGTH = 2000;
const MAX_ANSWER_LENGTH = 5000;
const MAX_CATEGORY_LENGTH = 200;

export const POST = handler("evaluate-answer", async ({ question, answer, category, isVoice }) => {
    // Input validation
    if (!question || typeof question !== "string" || question.length > MAX_QUESTION_LENGTH) {
      throw new HttpError(400, "Invalid question (max 2000 chars)");
    }
    if (!answer || typeof answer !== "string" || answer.length > MAX_ANSWER_LENGTH) {
      throw new HttpError(400, "Invalid answer (max 5000 chars)");
    }
    if (category && (typeof category !== "string" || category.length > MAX_CATEGORY_LENGTH)) {
      throw new HttpError(400, "Invalid category");
    }

    const voiceExtra = isVoice
      ? `\nAlso evaluate communication clarity since this was a spoken answer transcribed to text. Note filler phrases, repetition, or lack of structure. Include a "clarity_note" field with one sentence about their communication clarity (e.g. "Your answer was clear and well structured" or "Try to be more concise — your answer had filler phrases"). Factor communication clarity into the confidence_score.`
      : "";

    const systemPrompt = `You are an expert interview coach. The user answered an interview question. Evaluate their answer on: clarity, relevance, confidence, and completeness.${voiceExtra}

Return a JSON object with this exact structure:
{
  "confidence_score": 0-100,
  "feedback": "2-3 sentences of constructive feedback",
  "sample_answer": "A strong model answer for this question",
  "weak_areas": ["area1", "area2"]${isVoice ? ',\n  "clarity_note": "one sentence about communication clarity"' : ""}
}

Be constructive and specific. The confidence score should reflect how well the answer would perform in a real interview.`;

    const userPrompt = `Category: ${category}
Question: ${question}
Candidate's Answer: ${answer}
${isVoice ? "Note: This answer was spoken aloud and transcribed." : ""}
Evaluate this answer. Return ONLY valid JSON.`;

    return parseJson(await gemini([{ text: userPrompt }], systemPrompt, true, true));
});
