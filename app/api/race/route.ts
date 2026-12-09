import { puzzles } from "../../puzzles";
import { key, match, project, score, shuffle, visible } from "../../game";
import type { Identity } from "../../../worker/auth";
const response = (data: object, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const bad = (error: string, status = 400) => response({ error }, status);
const maxRequestBytes = 64 * 1024;
async function readRaceRequest(req: Request) {
  if (Number(req.headers.get("content-length")) > maxRequestBytes)
    return bad("Request too large.", 413);
  const reader = req.body?.getReader();
  if (!reader) return bad("Missing request body.");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxRequestBytes) {
        await reader.cancel();
        return bad("Request too large.", 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(text + decoder.decode());
    if (!data || typeof data !== "object" || Array.isArray(data)) return bad("Use a JSON object.");
    return data;
  } catch {
    return bad("Invalid JSON.");
  } finally {
    reader.releaseLock();
  }
}

type StoredRun = { slug: string; start: number; finish: number | null; mistakes: number; hints: number; points: number };
const catalog = new Map(puzzles.map(p => [key(p), p]));
const columns = "slug,start,finish,mistakes,hints,points";

export async function rankedRace(req: Request, db: D1Database, user: Identity, maxPlayers: number) {
  if (req.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") return bad("Use JSON.", 415);
  const data = await readRaceRequest(req);
  if (data instanceof Response) return data;
  if (data.action === "state") {
    const { results } = await db.prepare("SELECT " + columns + " FROM ranked_scores WHERE user=? ORDER BY COALESCE(finish,start) DESC").bind(user.id).all<StoredRun>();
    return response({ runs: results.flatMap(r => {
      const puzzle = catalog.get(r.slug);
      return puzzle ? [{ ...project(puzzle), ...r }] : [];
    }) });
  }
  if (!["start", "hint", "submit"].includes(data.action)) return bad("Unknown action.");
  const slug = typeof data.repo === "string" && Number.isSafeInteger(data.num) ? key({ repo: data.repo, num: data.num }) : "";
  const p = catalog.get(slug);
  if (!p) return bad("Only featured challenges award ranked points.");
  if (data.action === "start") {
    await db.batch([
      db.prepare("INSERT INTO ranked_players(github_id,login) SELECT ?,? WHERE EXISTS (SELECT 1 FROM ranked_players WHERE github_id=?) OR (SELECT COALESCE(MAX(slot),0) FROM ranked_players) < ? ON CONFLICT(github_id) DO UPDATE SET login=excluded.login WHERE login<>excluded.login")
        .bind(user.id, user.login, user.id, maxPlayers),
      db.prepare("INSERT OR IGNORE INTO ranked_scores(user,slug,start) SELECT github_id,?,? FROM ranked_players WHERE github_id=?")
        .bind(slug, Date.now(), user.id),
    ]);
  } else if (data.action === "hint") {
    await db.prepare("UPDATE ranked_scores SET hints=1 WHERE user=? AND slug=? AND finish IS NULL AND hints=0").bind(user.id, slug).run();
  } else {
    if (typeof data.answer !== "string" || data.answer.length > 3000) return bad("Invalid answer.");
    const update = match(p, data.answer)
      ? db.prepare("UPDATE ranked_scores SET finish=?, points=MAX(10,? - mistakes*10 - hints*25) WHERE user=? AND slug=? AND finish IS NULL").bind(Date.now(), score(p, { mistakes: 0, hints: 0 }), user.id, slug)
      : db.prepare("UPDATE ranked_scores SET mistakes=MIN(mistakes+1,30) WHERE user=? AND slug=? AND finish IS NULL AND mistakes<30").bind(user.id, slug);
    await update.run();
  }
  const stored = await db.prepare("SELECT " + columns + " FROM ranked_scores WHERE user=? AND slug=?").bind(user.id, slug).first<StoredRun>();
  if (!stored) return data.action === "start" ? bad("Ranked play is at capacity. Sign out to continue as a guest.", 503) : bad("Start this ranked challenge first.", 409);
  return response({
    r: { ...project(p), ...stored }, now: Date.now(),
    ...(data.action === "start" ? { p: visible(p) } : {}),
    ...(stored.hints ? { choices: shuffle([p.answer, ...p.options]) } : {}),
    ...(stored.finish ? { answer: p.answer, why: p.why } : {}),
  });
}

export async function leaderboard(req: Request, db: D1Database, cache?: Cache) {
  const url = new URL(req.url);
  const repo = url.searchParams.get("repo") || "";
  const slugs = puzzles.filter(p => !repo || p.repo === repo).map(key);
  if (!slugs.length) return Response.json({ board: [] });
  const cacheKey = new URL("/api/board", url);
  if (repo) cacheKey.searchParams.set("repo", repo);
  const hit = await cache?.match(cacheKey.href);
  if (hit) return hit;
  const placeholders = slugs.map(() => "?").join(",");
  const { results } = await db.prepare(
    "SELECT p.login AS name, SUM(s.points) AS xp, COUNT(*) AS solved, SUM(s.finish-s.start) AS elapsed " +
    "FROM ranked_scores s JOIN ranked_players p ON p.github_id=s.user WHERE s.finish IS NOT NULL AND s.slug IN (" + placeholders + ") " +
    "GROUP BY s.user ORDER BY xp DESC, elapsed ASC, s.user ASC LIMIT 100"
  ).bind(...slugs).all();
  const result = Response.json({ board: results }, { headers: { "Cache-Control": "public, max-age=60" } });
  if (cache) await cache.put(cacheKey.href, result.clone());
  return result;
}
