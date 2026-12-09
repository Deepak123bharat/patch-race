import { leaderboard, rankedRace } from "../app/api/race/route";
import { configured, githubLogin, identity, logout, type AuthConfig } from "./auth";
type Env = AuthConfig & {
  DB: D1Database;
  RANK_LIMITER: RateLimit;
  MAX_RANKED_PLAYERS: string;
};
const json = (data: object, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { origin, pathname } = new URL(req.url);
    const get = req.method === "GET";
    if (req.method === "POST" && req.headers.get("Origin") !== origin) return json({ error: "Use the PatchRace site to make changes." }, 403);
    try {
      if (get && pathname === "/config.js") return new Response("window.PATCHRACE_HOSTED = true;", { headers: { "Content-Type": "application/javascript", "Cache-Control": "no-store" } });
      if (get && pathname === "/health") {
        await env.DB.prepare("SELECT 1 FROM ranked_scores LIMIT 1").first();
        return json({ ok: true });
      }
      if (get && pathname === "/api/session") return json({ loginEnabled: configured(env), user: configured(env) ? await identity(req, env) : null });
      if (req.method === "POST" && pathname === "/auth/logout") return logout();
      if (get && (pathname === "/auth/login" || pathname === "/auth/callback")) {
        if (!configured(env)) return json({ error: "GitHub sign-in has not been configured." }, 503);
        return await githubLogin(req, env);
      }
      if (get && pathname === "/api/board") {
        const cache = typeof caches === "undefined" ? undefined : (caches as CacheStorage & { default: Cache }).default;
        return await leaderboard(req, env.DB, cache);
      }
      if (req.method === "POST" && pathname === "/api/race") {
        const user = configured(env) ? await identity(req, env) : null;
        if (!user) return json({ error: "Sign in with GitHub to play a ranked challenge." }, 401);
        if (!(await env.RANK_LIMITER.limit({ key: user.id })).success) return json({ error: "Too many ranked requests. Try again in a minute." }, 429);
        const cap = Number(env.MAX_RANKED_PLAYERS);
        if (!Number.isSafeInteger(cap) || cap < 1 || cap > 10000) return json({ error: "Ranked capacity is not configured." }, 503);
        return await rankedRace(req, env.DB, user, cap);
      }
      return json({ error: "Unknown route or method." }, 404);
    } catch {
      return json({ error: "Rankings are temporarily unavailable. Guest play is available." }, 503);
    }
  },
};
