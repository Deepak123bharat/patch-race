import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { localRace } from "../app/browser-game";
import { puzzles } from "../app/puzzles";
import worker from "../worker/index";
import { base, project } from "../app/game";

// Exercise the browser state transitions without a network or a live account.
const memory = new Map<string, string>();
const store = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memory.set(k, v);
  },
};
const bug = puzzles[1],
  fields = project(bug);
const play = async (action: string, extra: Record<string, unknown> = {}, id = "alice") =>
  (await localRace(action, { ...fields, ...extra }, store, id)) as any;
const start = await play("start");
assert.equal(start.p.answer, undefined);
assert.equal((await play("hint")).choices.includes(bug.answer), true);
assert.equal((await play("submit", { answer: "wrong" })).r.mistakes, 1);
assert.equal((await play("start")).r.start, start.r.start);
assert.equal((await play("submit", { answer: bug.answer })).r.points, base(bug) - 35);
await play("submit", { answer: bug.answer });
assert.equal((await play("state")).board[0].solved, 1);
assert.equal((await play("state", { boardRepo: "unrelated/name" })).board.length, 0);
assert.equal((await play("state", {}, "bob")).runs.length, 0);
const other = { ...bug, repo: "test/import", num: 3, imported: true };
await localRace("start", project(other), store, "import", async () => other);
const saved = (await localRace(
  "submit",
  { ...project(other), answer: bug.answer },
  store,
  "import",
)) as any;
assert.equal(saved.r.points, base(bug));

// Run the Worker against an in-memory SQLite adapter using the real D1 SQL.
const sql = new DatabaseSync(":memory:");
sql.exec(
  readFileSync(new URL("../drizzle/0000_nappy_misty_knight.sql", import.meta.url), "utf8"),
);
sql.exec(readFileSync(new URL("../drizzle/0001_ranked_scores.sql", import.meta.url), "utf8"));
function stmt(s: string, params: any[] = []): any {
  const query = sql.prepare(s);
  return {
    bind: (...p: any[]) => stmt(s, p),
    run: () => query.run(...params),
    first: () => query.get(...params) ?? null,
    all: () => ({ results: query.all(...params) }),
  };
}
const db = {
  prepare: stmt,
  batch: (qs: any[]) => qs.map((q) => q.run()),
} as unknown as D1Database;
const origin = "https://game.example";
let allowed = true;
const env = {
  DB: db, GITHUB_CLIENT_ID: "test-client", GITHUB_CLIENT_SECRET: "test-only",
  SESSION_SECRET: crypto.randomUUID(), MAX_RANKED_PLAYERS: "2",
  RANK_LIMITER: { limit: async () => ({ success: allowed }) },
};
function request(path: string, cookie = "", data?: object, requestOrigin = origin) {
  return worker.fetch(new Request(origin + path, {
    method: data ? "POST" : "GET", headers: { Origin: requestOrigin, Cookie: cookie, "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  }), env);
}
async function login(id: number, login: string) {
  const start = await request("/auth/login");
  const authorize = new URL(start.headers.get("Location")!);
  const flowCookie = start.headers.getSetCookie()[0].split(";")[0];
  assert.equal(authorize.searchParams.get("scope"), "");
  assert.equal(authorize.searchParams.get("code_challenge_method"), "S256");
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (String(url) === "https://github.com/login/oauth/access_token") {
      const body = options?.body as URLSearchParams;
      const expected = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body.get("code_verifier")!))).toString("base64url");
      assert.equal(authorize.searchParams.get("code_challenge"), expected);
      return Response.json({ access_token: "sample-oauth-token" });
    }
    assert.equal(String(url), "https://api.github.com/user");
    return Response.json({ id, login });
  };
  try {
    const callback = await request("/auth/callback?code=sample&state=" + authorize.searchParams.get("state"), flowCookie);
    assert.equal(callback.headers.get("Location"), "/");
    const cookie = callback.headers.getSetCookie().find(v => v.startsWith("__Host-patchrace-session="))!;
    assert.match(cookie, /HttpOnly; Secure; SameSite=Lax/);
    return cookie.split(";")[0];
  } finally { globalThis.fetch = original; }
}
assert.equal((await request("/health")).status, 200);
assert.equal((await (await request("/api/session")).json() as any).user, null);
assert.equal((await request("/api/race", "", {action:"start"})).status, 401);
assert.equal((await request("/auth/callback?code=test&state=no-flow")).headers.get("Location"), "/?signin=failed");
const alice = await login(1, "alice");
const bob = await login(2, "bob");
const carol = await login(3, "carol");
assert.equal((await (await request("/api/session", alice)).json() as any).user.id, "1");
assert.equal((await request("/auth/logout", alice, {}, "https://other.example")).status, 403);
assert.match((await request("/auth/logout", alice, {})).headers.getSetCookie()[0], /Max-Age=0/);
const rows = () => sql.prepare("SELECT COUNT(*) AS n FROM ranked_scores").get()!.n;
assert.equal(rows(), 0);
async function race(action: string, cookie: string, extra: object = {}) {
  return request("/api/race", cookie, { ...fields, action, ...extra });
}
assert.equal((await race("start", alice, { repo: "sample/import" })).status, 400);
allowed = false;
assert.equal((await race("start", alice)).status, 429);
allowed = true;
assert.equal((await race("start", alice, { title: "a".repeat(65536) })).status, 413);
assert.equal(rows(), 0);
assert.equal((await race("start", alice)).status, 200);
assert.equal((await race("hint", alice)).status, 200);
assert.equal((await race("submit", alice, { answer: "wrong" })).status, 200);
assert.equal((await race("submit", alice, { answer: bug.answer, points: 9999 })).status, 200);
assert.equal((await race("submit", alice, { answer: bug.answer })).status, 200);
assert.equal(rows(), 1);
assert.equal((await race("start", bob)).status, 200);
assert.equal((await race("submit", bob, { answer: bug.answer })).status, 200);
assert.equal((await race("start", carol)).status, 503);
assert.equal((await race("start", alice, project(puzzles[0]))).status, 200);
assert.equal(rows(), 3);
const state = await (await race("state", bob)).json() as any;
assert.equal(state.runs.length, 1);
const board = await request("/api/board?repo=" + bug.repo);
assert.equal(board.headers.get("Cache-Control"), "public, max-age=60");
const ranking = (await board.json() as any).board;
assert.deepEqual(ranking.map((r: any) => [r.name, r.xp]), [["bob", base(bug)], ["alice", base(bug) - 35]]);
assert.deepEqual((await (await request("/api/board?repo=unknown/name")).json() as any).board, []);
sql.close();
console.log("Guest saves, mock GitHub login, session cookies, ranked scoring, limits and the public board passed.");
