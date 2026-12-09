import { parseRepo, repoLang, type Puzzle, type Card, type Level } from "./game";
type Fetcher = (path: string) => Promise<any>;
const extensions: Record<string, string> = {
  js: "JavaScript",
  jsx: "JavaScript",
  cjs: "JavaScript",
  mjs: "JavaScript",
  ts: "TypeScript",
  tsx: "TypeScript",
  vue: "Vue",
  svelte: "Svelte",
  cs: "C#",
  java: "Java",
  cpp: "C++",
  cc: "C++",
  c: "C",
  hpp: "C++",
  h: "C",
  go: "Go",
  rs: "Rust",
  rb: "Ruby",
  kt: "Kotlin",
  py: "Python",
  swift: "Swift",
  php: "PHP",
  lua: "Lua",
  css: "CSS",
  scss: "SCSS",
  html: "HTML",
  sql: "SQL",
  sh: "Shell",
  zig: "Zig",
  scala: "Scala",
  ex: "Elixir",
  dart: "Dart",
  fs: "F#",
  m: "Objective-C",
  pl: "Perl",
  hs: "Haskell",
  r: "R",
  jl: "Julia",
  clj: "Clojure",
  cshtml: "Razor",
  ml: "OCaml",
  erl: "Erlang",
  yaml: "YAML",
  yml: "YAML",
};
const langOf = (name: string) => extensions[name.split(".").pop()!.toLowerCase()];
export async function github(path: string) {
  const res = await fetch("https://api.github.com/" + path, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(typeof window === "undefined" ? { "User-Agent": "PatchRace-GitHub-Bug-Practice" } : {}),
    },
    signal: AbortSignal.timeout(10500),
  });
  if (!res.ok)
    throw Error(
      res.status === 422 || res.status === 404
        ? "GitHub could not find this public repository or pull request. Check the URL."
        : res.status === 403 || res.status === 429
          ? "GitHub’s request limit was reached. Try again in a few minutes."
          : "GitHub is unavailable right now. Please try again.",
    );
  return res.json();
}
function title(t: string) {
  return (
    t
      .replace(/^\s*(?:\[fix\]|fix(?:es|ed)?(?:\([^)]*\))?\s*:?)\s+/i, "")
      .replace(/^./, (x) => x.toUpperCase())
      .slice(0, 190) || t.slice(0, 190)
  );
}
function level(pr: any): Level {
  const labs = (pr.labels || []).map((l: any) => l.name).join(" ");
  if (/easy|good first|trivial|beginner/i.test(labs)) return "Easy";
  if (/hard|complex|challenging|advanced/i.test(labs)) return "Hard";
  return pr.comments >= 10 ? "Hard" : pr.comments >= 3 ? "Medium" : "Easy";
}
export async function search(
  repo: string,
  page: number,
  until: string,
  kind: string,
  get: Fetcher = github,
) {
  if (
    !parseRepo(repo) ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 40 ||
    !/^$|^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(until)
  )
    throw Error("Invalid search.");
  const q =
    "repo:" +
    repo +
    " is:pr is:merged " +
    (kind === "label"
      ? "label:bug"
      : kind === "regression"
        ? "regression in:title"
        : kind === "bug"
          ? "bug in:title"
          : "fix in:title") +
    (until ? " created:<" + until : "");
  const [result, details] = await Promise.all([
    get(
      "search/issues?q=" +
        encodeURIComponent(q) +
        "&sort=created&order=desc&per_page=25&page=" +
        page,
    ),
    repoLang[repo] ? null : get("repos/" + repo).catch(() => null),
  ]);
  const items: Card[] = result.items.map((pr: any) => ({
    repo,
    num: pr.number,
    title: title(pr.title),
    level: level(pr),
    lang: repoLang[repo] || details?.language || "Code",
  }));
  const more = result.total_count > page * 25 && items.length === 25;
  return {
    items,
    total: result.total_count,
    more,
    next: more && page === 40 ? result.items[24].created_at : "",
  };
}
type Block = {
  file: string;
  old: string;
  replacement: string;
  before: string;
  after: string;
  rank: number;
};
export function chooseBlock(files: any[]): Block | undefined {
  const blocks: Block[] = [];
  for (const f of files) {
    if (
      !f.patch ||
      !langOf(f.filename) ||
      /\.min\.|package-lock|\/vendor\/|\/dist\/|\.snap$|generated|\.lock$/.test(f.filename)
    )
      continue;
    const test =
      /(?:^|[\/._-])(?:__tests__|tests?|specs?|fixtures?|examples?|docs)(?:[\/._-]|$)/i.test(
        f.filename,
      );
    for (const h of f.patch.split(/^@@.*@@.*$/m)) {
      const rows = h.split("\n");
      for (let i = 0; i < rows.length; ) {
        if (!/^[-+]/.test(rows[i])) {
          i++;
          continue;
        }
        const start = i,
          old: string[] = [],
          add: string[] = [];
        while (i < rows.length && /^[-+]/.test(rows[i])) {
          (rows[i][0] === "+" ? add : old).push(rows[i].slice(1));
          i++;
        }
        const replacement = add.join("\n").trim(),
          prev = old.join("\n").trim();
        if (
          !replacement ||
          replacement === prev ||
          replacement.length > 1200 ||
          prev.length > 950 ||
          !/[\w$]/.test(replacement) ||
          /^(\/\/|\/\*|\*|# |import |from |<!--)/.test(replacement)
        )
          continue;
        const ctx = (a: string[]) =>
          a
            .filter((s) => s.startsWith(" "))
            .map((s) => s.slice(1, 270))
            .join("\n");
        const before = ctx(rows.slice(Math.max(0, start - 5), start)),
          after = ctx(rows.slice(i, i + 5));
        const rank =
          (test ? 60 : 0) +
          (prev ? 0 : 9) +
          (add.length > 3 ? 20 : 0) +
          Math.abs(48 - replacement.length) / 8 +
          (!before && !after ? 12 : 0) +
          (/(if|return|\?|[=!]==?|&&|\|\||[<>])/.test(replacement) ? 0 : 5);
        blocks.push({ file: f.filename, old: prev, replacement, before, after, rank });
      }
    }
  }
  return blocks.sort((a, b) => a.rank - b.rank)[0];
}
function distract(value: string, old: string) {
  const choices = new Set<string>();
  const add = (a: string) => {
    if (a !== value && a !== old && a.trim()) choices.add(a);
  };
  const subs: Record<string, string> = {
    "===": "!==",
    "!==": "===",
    "==": "!=",
    "!=": "==",
    ">=": ">",
    "<=": "<",
    ">": "<",
    "<": ">",
    "&&": "||",
    "||": "&&",
    "??": "||",
    true: "false",
    false: "true",
    null: "undefined",
    undefined: "null",
    None: "False",
    True: "False",
    False: "True",
    "+": "-",
    "-": "+",
    "0": "1",
    "1": "0",
    "2": "1",
    length: "size",
    push: "unshift",
    includes: "startsWith",
    trim: "trimStart",
    some: "every",
    every: "some",
    first: "last",
    last: "first",
  };
  for (const x of value.matchAll(
    /===|!==|==|!=|>=|<=|&&|\|\||\?\?|[<>]|\b(?:true|false|undefined|null|None|True|False|0|1|2|length|push|includes|trim|some|every|first|last)\b|(?<=\s)[+-](?=\s)/g,
  )) {
    add(value.slice(0, x.index) + subs[x[0]] + value.slice(x.index! + x[0].length));
  }
  if (old) add(old);
  if (value.includes("!")) add(value.replace("!", ""));
  if (/\bif\s*\(/.test(value)) add(value.replace(/\bif\s*\(/, "if (!"));
  if (value.includes("return ")) {
    add(value.replace(/return .*/, "return null;"));
    add(value.replace(/return .*/, "return false;"));
  }
  if (value.includes("?.")) add(value.replace("?.", "."));
  if (value.includes(".")) add(value.replace(/([\w$]+)\./, "this."));
  if (value.includes("\n")) {
    add(value.split("\n").slice(1).join("\n"));
    add(value.split("\n").slice(0, -1).join("\n"));
  }
  if (!choices.size) add("/* Leave this block empty */");
  return [...choices].slice(0, 3);
}
export async function loadPuzzle(
  repo: string,
  num: number,
  get: Fetcher = github,
): Promise<Puzzle> {
  if (!parseRepo(repo) || !Number.isSafeInteger(num) || num < 1)
    throw Error("Invalid challenge.");
  const path = "repos/" + repo + "/pulls/" + num;
  const [pr, files] = await Promise.all([get(path), get(path + "/files?per_page=100")]);
  if (!pr.merged_at) throw Error("Only merged fixes are playable.");
  const h = chooseBlock(files);
  if (!h)
    throw Error(
      "This change has no suitable source block in the first 100 files. Pick another fix.",
    );
  const code = [h.before, h.old ? "− " + h.old.split("\n").join("\n− ") : "", "+ ____", h.after]
    .filter(Boolean)
    .join("\n");
  const summary = String(pr.body || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#*_\x60]/g, "")
    .trim()
    .slice(0, 460);
  return {
    repo,
    num,
    title: title(pr.title),
    level: level(pr),
    lang: langOf(h.file),
    code,
    task:
      (summary ? summary + "\n\n" : "") +
      "Reconstruct the added block marked + ____. Lines starting with − show what the maintainer removed. Match the merged text or use the choices.",
    answer: h.replacement,
    options: distract(h.replacement, h.old),
    file: h.file,
    why: "This is the replacement block from the merged pull request. Open the full change to review the context and tests.",
    imported: true,
  };
}
