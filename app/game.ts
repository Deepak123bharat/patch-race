export type Level = "Easy" | "Medium" | "Hard";
export type Card = { repo: string; num: number; title: string; level: Level; lang: string };
export type Puzzle = Card & {
  task: string;
  code: string;
  answer: string;
  options: string[];
  alternatives?: string[];
  why: string;
  file: string;
  imported?: boolean;
};
export type Run = Card & {
  slug: string;
  start: number;
  finish: number | null;
  mistakes: number;
  hints: number;
  points: number;
};
export const key = (p: Pick<Card, "repo" | "num">) => p.repo.toLowerCase() + "#" + p.num;
export const base = (p: Card) => ({ Easy: 100, Medium: 200, Hard: 300 })[p.level];
export function parseRepo(input: string) {
  const v = input
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .replace(/\/+$/, "")
    .replace(/\.git$/i, "");
  if (
    !/^[a-z\d][a-z\d-]{0,38}\/[a-z\d_.-]{1,100}$/i.test(v) ||
    v.endsWith("/..") ||
    v.endsWith("/.")
  )
    return "";
  return v.toLowerCase() === "react/react" ? "facebook/react" : v.toLowerCase();
}
export function shuffle<T>(v: T[]) {
  const a = v.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[j], a[i]] = [a[i], a[j]];
  }
  return a;
}
export function match(p: Puzzle, v: string) {
  const clean = (t: string) =>
    t
      .replace(/\r/g, "")
      .split("\n")
      .map((x) => x.trim())
      .join("\n")
      .trim()
      .replace(/;$/, "");
  return [p.answer, ...(p.alternatives || [])].some((a) => clean(v) === clean(a));
}
export const visible = (p: Puzzle) => {
  const { why, options, answer, alternatives, ...card } = p;
  return card;
};
export function project(p: Card) {
  const { repo, num, title, level, lang } = p;
  return { repo, num, title, level, lang };
}
export function score(p: Card, r: { mistakes: number; hints: number }) {
  return Math.max(10, base(p) - r.mistakes * 10 - r.hints * 25);
}
export function duration(t: number) {
  t = Math.floor(Math.max(0, t) / 1000);
  return [Math.floor(t / 60), t % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
export const repoLang: Record<string, string> = {
  "facebook/react": "JavaScript",
  "react/react": "JavaScript",
  "axios/axios": "JavaScript",
  "vuejs/core": "TypeScript",
  "vercel/next.js": "TypeScript",
  "vitejs/vite": "TypeScript",
  "expressjs/express": "JavaScript",
  "microsoft/roslyn": "C#",
  "microsoft/vscode": "TypeScript",
  "microsoft/typescript": "TypeScript",
};
