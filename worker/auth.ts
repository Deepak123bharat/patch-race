export type Identity = { id: string; login: string };
export type AuthConfig = {
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
};
export function configured(env: AuthConfig) {
  return Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && (env.SESSION_SECRET?.length ?? 0) >= 32);
}
const sessionName = "__Host-patchrace-session";
const flowName = "__Host-patchrace-login";
const encoder = new TextEncoder();
function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function decode(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
}
function signingKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function makeCookie(name: string, data: object, seconds: number, secret: string) {
  const payload = encode(encoder.encode(JSON.stringify({ ...data, expires: Date.now() + seconds * 1000 })));
  const signature = await crypto.subtle.sign("HMAC", await signingKey(secret), encoder.encode(name + "." + payload));
  return cookie(name, payload + "." + encode(new Uint8Array(signature)), seconds);
}
function cookie(name: string, value: string, seconds: number) {
  return name + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + seconds;
}
async function readCookie(req: Request, name: string, secret?: string) {
  const value = req.headers.get("Cookie")?.split(/;\s*/).find(v => v.startsWith(name + "="))?.slice(name.length + 1);
  if (!value || !secret || value.length > 4096) return null;
  try {
    const [payload, signature, extra] = value.split(".");
    if (extra !== undefined || !await crypto.subtle.verify("HMAC", await signingKey(secret), decode(signature), encoder.encode(name + "." + payload))) return null;
    const data = JSON.parse(new TextDecoder().decode(decode(payload)));
    return data.expires > Date.now() ? data : null;
  } catch {
    return null;
  }
}
export async function identity(req: Request, env: AuthConfig): Promise<Identity | null> {
  const data = await readCookie(req, sessionName, env.SESSION_SECRET);
  return data && typeof data.id === "string" && typeof data.login === "string" ? { id: data.id, login: data.login } : null;
}
function redirect(location: string, ...cookies: string[]) {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status: 303, headers });
}
export function logout() {
  return redirect("/", cookie(sessionName, "", 0), cookie(flowName, "", 0));
}
export async function githubLogin(req: Request, env: AuthConfig) {
  const callback = new URL("/auth/callback", req.url).href;
  const url = new URL(req.url);
  if (url.pathname === "/auth/login") {
    const state = crypto.randomUUID();
    const verifier = encode(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = encode(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(verifier))));
    const authorize = new URL("https://github.com/login/oauth/authorize");
    authorize.search = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID!, redirect_uri: callback, scope: "", state, code_challenge: challenge, code_challenge_method: "S256" }).toString();
    return redirect(authorize.href, await makeCookie(flowName, { state, verifier }, 600, env.SESSION_SECRET!));
  }
  const failed = () => redirect("/?signin=failed", cookie(flowName, "", 0));
  const flow = await readCookie(req, flowName, env.SESSION_SECRET);
  const code = url.searchParams.get("code");
  if (!flow || !code || flow.state !== url.searchParams.get("state")) return failed();
  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID!, client_secret: env.GITHUB_CLIENT_SECRET!, redirect_uri: callback, code, code_verifier: flow.verifier }),
    });
    if (!tokenResponse.ok) return failed();
    const { access_token } = await tokenResponse.json() as { access_token?: string };
    if (!access_token) return failed();
    const profileResponse = await fetch("https://api.github.com/user", {
      headers: { Authorization: "Bearer " + access_token, "User-Agent": "PatchRace", Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!profileResponse.ok) return failed();
    const profile = await profileResponse.json() as { id: number; login: string };
    if (!Number.isSafeInteger(profile.id) || profile.id <= 0 || typeof profile.login !== "string" || !/^[\w-]{1,39}$/.test(profile.login)) return failed();
    return redirect("/", cookie(flowName, "", 0), await makeCookie(sessionName, { id: String(profile.id), login: profile.login }, 7 * 86400, env.SESSION_SECRET!));
  } catch {
    return failed();
  }
}
