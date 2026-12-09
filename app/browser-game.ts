import {
  key,
  parseRepo,
  project,
  match,
  shuffle,
  score,
  visible,
  type Puzzle,
  type Run,
} from "./game";
import { puzzles } from "./puzzles";
import { loadPuzzle } from "./importer";
type SavedState = {
  profile: { name: string; avatar: number };
  runs: Record<string, Run>;
  imports: Record<string, Puzzle>;
};
type Fields = Record<string, unknown>;
export async function localRace(
  action: string,
  fields: Fields,
  store: Pick<Storage, "getItem" | "setItem">,
  storageKey: string,
  getPuzzle = loadPuzzle,
) {
  const read = (): SavedState =>
    JSON.parse(store.getItem(storageKey) || "null") || {
      profile: { name: "Player", avatar: 0 },
      runs: {},
      imports: {},
    };
  let data = read();
  const save = () => {
    try {
      store.setItem(storageKey, JSON.stringify(data));
    } catch {
      throw new Error("Could not save progress. Check browser storage space and permissions.");
    }
  };
  if (action === "state") {
    const runs = Object.values(data.runs).sort(
      (a, b) => (b.finish ?? b.start) - (a.finish ?? a.start),
    );
    const completed = runs.filter((r) => r.finish !== null);
    const relevant = completed.filter((r) => !fields.boardRepo || r.repo === fields.boardRepo);
    const board = relevant.length
      ? [
          {
            ...data.profile,
            me: 1,
            solved: relevant.length,
            xp: relevant.reduce((n, r) => n + r.points, 0),
            elapsed: relevant.reduce((n, r) => n + (r.finish! - r.start), 0),
            honor: 0,
          },
        ]
      : [];
    return {
      profile: data.profile,
      runs,
      board,
      repos: [...new Set(completed.map((r) => r.repo))],
    };
  }
  if (action === "profile") {
    const name = String(fields.name || "").trim(),
      avatar = Number(fields.avatar);
    if (
      !/^[\p{L}\p{N} ._-]{1,22}$/u.test(name) ||
      !Number.isInteger(avatar) ||
      avatar < 0 ||
      avatar > 5
    )
      throw Error("Use 1–22 letters, numbers, spaces, dots, hyphens or underscores.");
    data.profile = { name, avatar };
    save();
    return data.profile;
  }
  const repo = parseRepo(String(fields.repo || "")),
    num = Number(fields.num),
    slug = key({ repo, num });
  if (!repo || !Number.isSafeInteger(num) || num <= 0) throw Error("Invalid challenge.");
  let p = puzzles.find((x) => key(x) === slug) ?? data.imports[slug];
  if (!p && action === "start") {
    const imported = await getPuzzle(repo, num);
    data = read();
    p = data.imports[slug] ?? imported;
    data.imports[slug] = p;
  }
  if (!p) throw Error("Unknown challenge.");
  let r = data.runs[slug];
  if (!r) {
    if (action !== "start") throw Error("Start this challenge first.");
    r = {
      ...project(p),
      slug,
      start: Date.now(),
      finish: null,
      mistakes: 0,
      hints: 0,
      points: 0,
    };
    data.runs[slug] = r;
    save();
  }
  if (r.finish === null && action === "hint") {
    r.hints = 1;
    save();
  }
  if (r.finish === null && action === "submit") {
    if (match(p, String(fields.answer ?? ""))) {
      r.finish = Date.now();
      r.points = score(p, r);
    } else r.mistakes++;
    save();
  }
  return {
    r,
    ...(action === "start" ? { p: visible(p), now: Date.now(), honor: false } : {}),
    ...((action === "start" || action === "hint") && r.hints
      ? { choices: shuffle([p.answer, ...p.options]) }
      : {}),
    ...(r.finish !== null ? { answer: p.answer, why: p.why } : {}),
  };
}
