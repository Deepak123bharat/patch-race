import { writeFileSync } from "node:fs";
let seed = 7890;
const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296,
  int = (a, b) => a + Math.floor(rand() * (b - a + 1));
const start = (w, h) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
  w +
  " " +
  h +
  '" shape-rendering="crispEdges" preserveAspectRatio="none">';
let paths = new Map();
function box(x, y, w, h, color) {
  if (w < 1 || h < 1) return;
  paths.set(
    color,
    (paths.get(color) || "") + "M" + x + " " + y + "h" + w + "v" + h + "h-" + w + "Z",
  );
}
function out() {
  let r = "";
  for (const [c, d] of paths) r += '<path fill="' + c + '" d="' + d + '"/>';
  paths.clear();
  return r;
}
let svg =
  start(480, 120) +
  `<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#252050"/><stop offset=".28" stop-color="#694091"/><stop offset=".55" stop-color="#db5d91"/><stop offset=".76" stop-color="#ff9067"/><stop offset="1" stop-color="#ffca77"/></linearGradient>
<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff5a1"/><stop offset=".5" stop-color="#ffb34b"/><stop offset="1" stop-color="#ff6d43"/></linearGradient>
<linearGradient id="fade"><stop stop-color="#17152d"/><stop offset=".28" stop-color="#17152d" stop-opacity=".99"/><stop offset=".44" stop-color="#191631" stop-opacity=".94"/><stop offset=".57" stop-color="#21183e" stop-opacity=".64"/><stop offset=".72" stop-color="#23153d" stop-opacity="0"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#ffb647"/><stop offset=".55" stop-color="#ff8042" stop-opacity=".52"/><stop offset="1" stop-color="#ff6472" stop-opacity="0"/></radialGradient></defs>
<path fill="url(#sky)" d="M0 0H480V120H0z"/><ellipse cx="382" cy="72" rx="110" ry="78" fill="url(#glow)"/>`;
for (let i = 0; i < 132; i++) {
  const x = int(190, 480),
    y = int(1, 66);
  box(x, y, 1, 1, ["#895496", "#b37ab8", "#ffc695", "#ffbdc8", "#cf90b9"][int(0, 4)]);
}
for (let i = -45; i <= 45; i++) {
  let width = Math.round(Math.sqrt(45 * 45 - i * i));
  if (i > 15 && [18, 23, 24, 30, 31, 32, 38, 39, 40, 41].includes(i)) continue;
  box(382 - width, 79 + i, 2 * width, 1, "url(#sun)");
}
svg += out();
function cloud(x, y, w, h, base, hi) {
  let height = 1;
  for (let i = 0; i < w; i += 2) {
    let f = i / w;
    let t = Math.max(
      1,
      Math.floor(
        h *
          (0.65 * Math.sin(Math.PI * f) +
            0.22 * Math.sin(7 * Math.PI * f) +
            0.15 * Math.sin(11 * Math.PI * f)),
      ),
    );
    height += Math.min(2, Math.max(-2, t - height));
    box(x + i, y - height, 2, height, base);
    box(x + i, y - 1, 2, 1, hi);
  }
  for (let k = 0; k < 9; k++)
    box(x + int(-8, w - 5), y + int(1, 5), int(2, 12), 1, k % 2 ? hi : base);
}
cloud(219, 48, 62, 9, "#76438d", "#99579c");
cloud(270, 61, 50, 9, "#b35591", "#f1879d");
cloud(282, 35, 35, 5, "#864796", "#aa579c");
cloud(431, 32, 59, 9, "#754694", "#ae619e");
cloud(415, 60, 41, 5, "#e0738d", "#ff9b85");
cloud(449, 55, 45, 9, "#d0668a", "#ff987c");
cloud(302, 76, 32, 4, "#f88682", "#ffb07d");
cloud(428, 78, 60, 6, "#ff9780", "#ffc881");
for (let i = 0; i < 24; i++) {
  let x = int(243, 474),
    y = int(60, 89);
  if (Math.abs(x - 382) > 41) box(x, y, int(3, 22), 1, "#ffab84");
}
svg += out();
function mountain(points, col, rim) {
  let jitter = 0;
  for (let k = 1; k < points.length; k++) {
    let [x1, y1] = points[k - 1],
      [x2, y2] = points[k];
    for (let x = x1; x < x2; x++) {
      if (x % 2 === 0) jitter = Math.max(-2, Math.min(2, jitter + int(-1, 1)));
      let y = Math.round(y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)) + jitter;
      box(x, y, 1, 120 - y, col);
      if (y1 < y2) box(x, y, 1, int(1, 4), rim);
    }
  }
}
mountain(
  [
    [175, 77],
    [237, 60],
    [272, 80],
    [294, 65],
    [326, 86],
    [339, 78],
    [374, 95],
    [411, 83],
    [427, 90],
    [451, 66],
    [480, 78],
  ],
  "#8e477e",
  "#c05a82",
);
svg += out();
mountain(
  [
    [173, 80],
    [246, 63],
    [287, 91],
    [309, 78],
    [348, 97],
    [389, 100],
    [437, 83],
    [452, 87],
    [480, 62],
  ],
  "#573877",
  "#774184",
);
svg += out();
function towers(x, end, min, max, col, shadow, lights) {
  while (x < end) {
    let width = int(4, 12),
      y = int(min, max) + Math.round(Math.max(0, 29 - Math.abs(x - 382)) * 0.23);
    box(x, y, width, 120 - y, col);
    box(x, y, 2, 120 - y, shadow);
    if (rand() > 0.28) box(x + 1, y - int(1, 4), width - 3, 4, col);
    if (rand() > 0.66) {
      let n = int(4, 10);
      box(x + 2, y - n, 1, n, col);
      box(x + 2, y - n, 1, 1, lights[0]);
    }
    for (let i = x + 2; i < x + width - 1; i += 2)
      for (let j = y + 2; j < 118; j += 3)
        if (rand() < 0.35) box(i, j, 1, 1, lights[int(0, lights.length - 1)]);
    x += width + int(0, 2);
  }
}
towers(204, 482, 86, 100, "#432b63", "#663873", ["#ff9a74", "#cf5a94", "#b3598c"]);
svg += out();
towers(212, 483, 96, 110, "#271e4e", "#3b2962", ["#ffb268", "#e16a87", "#74428b"]);
svg += out();
function aerial(x, y, h) {
  box(x, y, 1, h, "#1c1938");
  box(x - 1, y + 3, 3, 2, "#1c1938");
  box(x, y, 1, 1, "#ff8655");
  box(x - 2, y + 8, 5, 1, "#19182f");
  box(x - 1, y + 11, 3, h - 10, "#20183b");
}
aerial(460, 51, 36);
aerial(467, 63, 22);
aerial(286, 68, 28);
for (let [x, y, w] of [
  [175, 85, 55],
  [220, 97, 40],
  [254, 86, 23],
  [264, 91, 31],
  [295, 100, 19],
  [312, 108, 20],
  [331, 112, 35],
  [366, 116, 29],
  [395, 110, 27],
  [422, 103, 29],
  [447, 93, 11],
  [454, 81, 22],
  [472, 74, 17],
]) {
  box(x, y, w, 120 - y, "#18152f");
  box(x - 1, y, w + 2, 1, "#2a1c4d");
  box(x, y, 2, 120 - y, "#302452");
  box(x, y, w, 1, "#4f2a55");
  box(x + 2, y - 2, int(3, 8), 2, "#18152f");
  for (let dy = y + 4; dy < 120; dy += 4)
    for (let dx = x + 3; dx < x + w - 1; dx += 3)
      if (rand() < 0.6)
        box(dx, dy, 2, 2, ["#342759", "#392859", "#442a60", "#ed765e", "#633468"][int(0, 4)]);
}
svg += out() + '<path fill="url(#fade)" d="M0 0H480V120H0z"/>';
for (let [x, y] of [
  [300, 20],
  [327, 46],
  [449, 19],
  [433, 68],
  [279, 73],
  [252, 12],
  [410, 13],
  [317, 83],
  [347, 22],
  [238, 102],
]) {
  box(x - 2, y, 5, 1, "#ffbf92");
  box(x, y - 2, 1, 5, "#ffbf92");
  box(x, y, 1, 1, "#fffad2");
}
for (let i = 0; i < 67; i++) {
  let x = int(0, 307),
    y = int(0, 119);
  if (x > 236 || y < 12 || y > 107 || x < 12) box(x, y, 1, 1, x > 235 ? "#b493c5" : "#4a3863");
}
svg += out() + "</svg>";
writeFileSync("public/skyline.svg", svg);
const colors = {
  k: "#140f26",
  b: "#36193c",
  p: "#84203e",
  r: "#da2b2a",
  o: "#ff561f",
  l: "#ff8f32",
  y: "#ffdc73",
  a: "#fffdeb",
  w: "#ffffff",
  g: "#ffc064",
};
let bug = start(33, 29);
function pair(x, y, w, h, c) {
  box(x, y, w, h, colors[c]);
  if (x + w <= 16) box(33 - x - w, y, w, h, colors[c]);
}
function piece(...a) {
  for (let [x, y, w, h, c] of a) pair(x, y, w, h, c);
  bug += out();
}
piece(
  [5, 0, 4, 4, "k"],
  [8, 2, 3, 4, "k"],
  [10, 4, 3, 4, "k"],
  [6, 1, 2, 2, "o"],
  [8, 3, 2, 1, "r"],
  [4, 10, 5, 3, "k"],
  [2, 8, 3, 5, "k"],
  [1, 7, 3, 3, "k"],
  [4, 11, 2, 1, "p"],
  [1, 16, 5, 3, "k"],
  [0, 17, 3, 4, "k"],
  [3, 17, 2, 1, "p"],
  [4, 21, 5, 3, "k"],
  [2, 23, 4, 4, "k"],
  [3, 24, 1, 2, "p"],
  [9, 24, 4, 4, "k"],
  [8, 27, 4, 2, "k"],
);
piece(
  [12, 4, 9, 22, "k"],
  [9, 5, 15, 21, "k"],
  [7, 7, 19, 17, "k"],
  [5, 9, 23, 13, "k"],
  [4, 12, 25, 7, "k"],
  [11, 25, 11, 2, "k"],
);
piece([12, 6, 9, 19, "p"], [9, 7, 15, 17, "p"], [7, 9, 19, 13, "p"], [6, 12, 21, 7, "p"]);
piece([12, 6, 9, 17, "r"], [9, 7, 15, 15, "r"], [7, 9, 19, 11, "r"], [6, 12, 21, 5, "r"]);
piece(
  [13, 6, 7, 14, "o"],
  [10, 7, 13, 13, "o"],
  [8, 9, 17, 10, "o"],
  [7, 11, 19, 5, "o"],
  [11, 20, 11, 2, "o"],
  [14, 22, 5, 1, "o"],
);
piece(
  [12, 6, 9, 1, "l"],
  [10, 7, 3, 1, "l"],
  [8, 9, 2, 2, "l"],
  [7, 11, 1, 3, "l"],
  [10, 20, 2, 1, "r"],
  [15, 24, 3, 1, "b"],
  [11, 22, 2, 1, "b"],
  [9, 21, 2, 1, "b"],
  [7, 19, 2, 1, "b"],
);
box(11, 7, 3, 1, colors.y);
box(9, 8, 3, 2, colors.y);
box(8, 10, 2, 1, colors.y);
bug += out();
piece(
  [7, 12, 19, 6, "k"],
  [8, 11, 17, 8, "k"],
  [10, 10, 13, 10, "k"],
  [11, 19, 11, 2, "k"],
  [9, 12, 15, 6, "b"],
  [11, 11, 11, 8, "b"],
  [9, 13, 15, 4, "k"],
  [10, 12, 13, 7, "k"],
  [12, 18, 9, 2, "k"],
);
piece(
  [10, 13, 2, 4, "w"],
  [11, 14, 3, 4, "w"],
  [13, 15, 2, 3, "w"],
  [14, 16, 2, 2, "w"],
  [11, 17, 4, 1, "g"],
);
bug += "</svg>";
writeFileSync("public/bug.svg", bug);
const favicon =
  start(19, 16) +
  '<path fill="#fb5625" d="M3 0h2v2H3zm11 0h2v2h-2zM5 2h2v2h5V2h2v2h1v2h2V4h2v4h-3v2h3v2h-3v2h-2v2h-3v-2H8v2H5v-2H3v-2H0v-2h3V8H0V4h2v2h2V4h1z"/><path fill="#161322" d="M5 7h3v3H5zm6 0h3v3h-3z"/></svg>';
writeFileSync("public/favicon.svg", favicon);
