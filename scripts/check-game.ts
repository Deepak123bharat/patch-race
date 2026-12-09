import assert from "node:assert/strict";
import { parseRepo, match, project, score, visible, key } from "../app/game";
import { puzzles } from "../app/puzzles";
import { chooseBlock, loadPuzzle, search } from "../app/importer";
assert.equal(parseRepo("https://github.com/Vuejs/Core.git/"), "vuejs/core");
assert.equal(parseRepo("https://github.com.evil.org/app/repo"), "");
assert.equal(parseRepo("https://github.com/a/.."), "");
assert.equal(parseRepo("https://github.com/foo/bar/issues"), "");
assert.equal(new Set(puzzles.map(key)).size, puzzles.length);
for (const p of puzzles) {
  assert(!("answer" in visible(p)));
  assert(!("answer" in project(p)));
  assert(match(p, p.answer));
  assert(!match(p, ""));
  assert(p.options.every((a) => !match(p, a)));
  assert(p.code.includes("____"));
  assert.equal(score(p, { hints: 1, mistakes: 45 }), 10);
}
const testFile = {
  filename: "tests/blank.test.ts",
  patch: "@@ -1,2 +1,2 @@\n-someTest(x)\n+someTest(y)",
};
const valid = {
  filename: "src/index.ts",
  patch: "@@ -12,3 +12,3 @@\n function check(x) {\n-  return x > 0\n+  return x >= 0\n }",
};
const sample = {
  merged_at: "2022-01-01",
  title: "fix: accept zero",
  number: 21,
  labels: [],
  comments: 4,
};
const get = async (path: string) =>
  path.includes("/files?")
    ? [testFile, valid]
    : path.startsWith("search/issues")
      ? { items: [sample], total_count: 1 }
      : sample;
assert.equal(chooseBlock([testFile, valid])?.file, valid.filename);
const r = await loadPuzzle("foo/bar", 21, get);
assert.equal(r.title, "Accept zero");
assert.equal(r.answer, "return x >= 0");
assert(!r.code.includes(r.answer));
assert(r.options.length >= 2);
assert.equal((await search("foo/bar", 1, "", "fix", get)).items[0].level, "Medium");
console.log(
  "All featured puzzles, repo normalization, scoring and diff extraction checks passed.",
);
