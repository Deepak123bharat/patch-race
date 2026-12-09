declare global {
  interface Window { PATCHRACE_HOSTED?: boolean }
}
export const namespace = "patchrace:" + new URL(".", window.location.href).pathname;
export type Session = { loginEnabled: boolean; user: { id: string; login: string } | null };
export const guestSession: Session = { loginEnabled: false, user: null };

export async function rankedRequest<T>(action: string, fields: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("/api/race", {
    method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...fields, action }),
  });
  const data = await res.json() as T & { error?: string };
  if (!res.ok) throw Error(res.status === 401 ? "Your session expired. Reload to sign in again or play as a guest." : data.error || "Ranked play is unavailable.");
  return data;
}
