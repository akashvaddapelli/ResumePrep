import { neon } from "@/integrations/neon/client";

/** Calls one of the functions in /api as the signed-in user. */
export async function invoke(name: string, { body }: { body: unknown }) {
  const { data } = await neon.auth.getSession();
  const res = await fetch(`/api/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    return { data: null, error: new Error(json?.error ?? "The server could not handle the request") };
  }
  return { data: json, error: null };
}
