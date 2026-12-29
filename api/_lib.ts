import { createRemoteJWKSet, jwtVerify } from "jose";

const AUTH_URL = "https://ep-quiet-heart-bslu8vh9.neonauth.c-7.ap-southeast-1.aws.neon.tech/neondb/auth";
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function requireUser(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) throw new HttpError(401, "Please sign in again");
  jwks ??= createRemoteJWKSet(new URL(`${AUTH_URL}/.well-known/jwks.json`));
  try {
    const { payload } = await jwtVerify(token, jwks);
    // Anonymous tokens are signed by the same keys, so require a real user.
    if (!payload.sub || payload.role !== "authenticated") throw new Error("not a user");
  } catch {
    throw new HttpError(401, "Please sign in again");
  }
}

/** Sends the parts to Gemini and returns the text of the reply. */
export async function gemini(parts: unknown[], system?: string, json = false) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(system && { systemInstruction: { parts: [{ text: system }] } }),
      contents: [{ role: "user", parts }],
      ...(json && { generationConfig: { responseMimeType: "application/json" } }),
    }),
  });
  if (res.status === 429) throw new HttpError(429, "Rate limit exceeded. Please try again in a moment.");
  if (!res.ok) throw new Error(`Gemini request failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
  const data: any = await res.json();
  return (data.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? "").join("").trim();
}

export function parseJson(raw: string): any {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("The AI reply was not JSON");
  return JSON.parse(match[0]);
}

/** Wraps a function with the sign-in check and error replies. */
export function handler(name: string, run: (body: any) => Promise<unknown>) {
  return async (request: Request) => {
    try {
      await requireUser(request);
      const body = await request.json().catch(() => {
        throw new HttpError(400, "Invalid request");
      });
      return Response.json(await run(body));
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error(`${name} error:`, e instanceof Error ? e.message : e);
      return Response.json({ error: "An error occurred processing your request" }, { status: 500 });
    }
  };
}
