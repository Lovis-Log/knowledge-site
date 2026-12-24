import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public/images/cpp1223");
const W = 600;

const FONT_SANS = `'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', sans-serif`;
const FONT_MONO = `'Cascadia Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', monospace`;

const C = {
  bg: "#fbf8f1",
  card: "#fffdf8",
  ink: "#22314a",
  muted: "#596372",
  line: "#d6ccba",
  lineSoft: "#e8e0d2",
  goldFill: "#f4e4c5",
  goldBorder: "#b5853e",
  goldDark: "#7a5112",
  goldSoft: "#fbf1df",
  blueFill: "#dce8f6",
  blueBorder: "#7fa3cc",
  blueDark: "#1f4f85",
  blueSoft: "#eef4fb",
  greenFill: "#dcefe2",
  greenBorder: "#7eb292",
  greenDark: "#226446",
  greenSoft: "#eef7f1",
  red: "#b23c30",
  redFill: "#f8e0dc",
  redBorder: "#d69a90",
  redDark: "#8f2c22",
  grayFill: "#f0ede6",
  grayBorder: "#cbc4b6",
  grayDark: "#696458",
  purpleFill: "#e8e2f3",
  purpleBorder: "#a695c9",
  purpleDark: "#4f3d78",
};

const MAT = [
  { fill: "#f4e4c5", border: "#b5853e", dark: "#7a5112" },
  { fill: "#dce8f6", border: "#7fa3cc", dark: "#1f4f85" },
  { fill: "#dcefe2", border: "#7eb292", dark: "#226446" },
  { fill: "#f8e0dc", border: "#d69a90", dark: "#8f2c22" },
  { fill: "#e8e2f3", border: "#a695c9", dark: "#4f3d78" },
];

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unesc = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

function T(x, y, s, o = {}) {
  const {
    size = 24,
    weight = 400,
    fill = C.ink,
    anchor = "start",
    mono = false,
    opacity = 1,
  } = o;
  const attrs = [
    `x="${x}"`,
    `y="${y}"`,
    `font-size="${size}"`,
    `font-weight="${weight}"`,
    `fill="${fill}"`,
    `text-anchor="${anchor}"`,
    `font-family="${mono ? FONT_MONO : FONT_SANS}"`,
  ];
  if (opacity !== 1) attrs.push(`opacity="${opacity}"`);
  return `<text ${attrs.join(" ")}>${esc(s)}</text>`;
}

function R(x, y, w, h, o = {}) {
  const { rx = 10, fill = C.card, stroke = "none", sw = 2, dash = "" } = o;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${
    dash ? ` stroke-dasharray="${dash}"` : ""
  }/>`;
}

function L(x1, y1, x2, y2, o = {}) {
  const { stroke = C.ink, sw = 2, dash = "", marker = "" } = o;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${
    dash ? ` stroke-dasharray="${dash}"` : ""
  }${marker ? ` marker-end="url(#arr-${marker})"` : ""}/>`;
}

function P(d, o = {}) {
  const { stroke = C.ink, sw = 2, fill = "none", marker = "", dash = "" } = o;
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${
    dash ? ` stroke-dasharray="${dash}"` : ""
  }${marker ? ` marker-end="url(#arr-${marker})"` : ""}/>`;
}

function circle(cx, cy, r, o = {}) {
  const { fill = C.card, stroke = C.line, sw = 2 } = o;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

function badge(cx, cy, label, o = {}) {
  const { r = 15, fill = C.blueFill, stroke = C.blueBorder, color = C.blueDark, size = 22 } = o;
  return (
    circle(cx, cy, r, { fill, stroke, sw: 2 }) +
    T(cx, cy + size * 0.34, String(label), { size, weight: 700, fill: color, anchor: "middle", mono: true })
  );
}

function frame({ w, h, title, subtitle, titleSize = 32, subtitleSize = 24, body }) {
  const markers = [
    ["ink", C.ink],
    ["blue", C.blueDark],
    ["gold", C.goldBorder],
    ["red", C.red],
    ["green", C.greenDark],
    ["muted", C.muted],
  ]
    .map(
      ([name, color]) =>
        `<marker id="arr-${name}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="${color}"/></marker>`,
    )
    .join("");
  const H = h + 9;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img">
<title>${esc(title)}</title>
<defs>${markers}</defs>
<rect width="${w}" height="${H}" fill="${C.bg}"/>
${T(24, 39, title, { size: titleSize, weight: 700 })}
${subtitle ? T(24, 77, subtitle, { size: subtitleSize, fill: C.muted }) : ""}
<g transform="translate(0, 9)">
${body}
</g>
</svg>`;
}

function matrix({ x, y, cell, gap, rows, style, fontSize = 28 }) {
  const step = cell + gap;
  let out = "";
  rows.forEach((row, r) => {
    row.forEach((v, c) => {
      const s = style(r, c, v);
      const cx = x + c * step + cell / 2;
      const cy = y + r * step + cell / 2;
      out += R(x + c * step, y + r * step, cell, cell, {
        rx: 8,
        fill: s.fill,
        stroke: s.border,
        sw: s.sw ?? 2,
      });
      out += T(cx, cy + fontSize * 0.35, String(v), {
        size: fontSize,
        weight: s.weight ?? (v === 0 ? 500 : 700),
        fill: s.text,
        anchor: "middle",
        mono: true,
      });
    });
  });
  return out;
}

/* 1. 22 II.1 alias pointers */
function fig01() {
  const w = 600,
    h = 402;
  let b = "";
  b += R(24, 92, 552, 140, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(42, 124, "r_d1 和 *p_d1 都访问 d1", { size: 24, weight: 700 });
  b += R(44, 140, 172, 78, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(130, 170, "d1 = 6.28", { size: 29, weight: 700, anchor: "middle" });
  b += T(130, 205, "原值 3.14", { size: 23, fill: C.muted, anchor: "middle" });
  b += R(350, 130, 206, 44, { fill: C.goldFill, stroke: C.goldBorder, rx: 10 });
  b += T(453, 159, "r_d1（引用）", { size: 26, weight: 600, anchor: "middle" });
  b += R(350, 184, 206, 44, { fill: C.blueFill, stroke: C.blueBorder, rx: 10 });
  b += T(453, 213, "p_d1（指针）", { size: 26, weight: 600, anchor: "middle" });
  b += L(350, 152, 222, 168, { stroke: C.goldBorder, sw: 2.4, marker: "gold" });
  b += L(350, 206, 222, 190, { stroke: C.blueDark, sw: 2.4, marker: "blue" });
  b += R(24, 244, 552, 140, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(42, 276, "d2：rt 与 p_d2 是同一个指针", { size: 24, weight: 700 });
  b += R(44, 296, 172, 68, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(130, 324, "d2 = 10", { size: 29, weight: 700, anchor: "middle" });
  b += T(130, 356, "原值 2", { size: 23, fill: C.muted, anchor: "middle" });
  b += R(322, 298, 234, 60, { fill: C.blueFill, stroke: C.blueBorder, rx: 12 });
  b += T(439, 319, "p_d2 / rt", { size: 25, weight: 700, anchor: "middle", mono: true });
  b += T(439, 350, "指向 d2", { size: 23, fill: C.blueDark, anchor: "middle" });
  b += L(322, 328, 222, 328, { stroke: C.blueDark, sw: 2.4, marker: "blue" });
  return frame({
    w,
    h,
    title: "引用与指针分别改了谁",
    subtitle: "r_d1 引用 d1，rt 引用指针 p_d2",
    body: b,
  });
}

/* 2. 22 II.2 ref / pointer / pointer-reference params */
function fig02() {
  const w = 600,
    h = 414;
  let b = "";
  b += R(24, 92, 276, 302, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(40, 124, "main 中的变量（最终）", { size: 24, weight: 700 });
  b += R(38, 148, 150, 76, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(113, 178, "a = 200", { size: 27, weight: 700, anchor: "middle" });
  b += T(113, 211, "c 也引用它", { size: 22, fill: C.goldDark, anchor: "middle" });
  b += R(224, 160, 56, 52, { fill: C.blueFill, stroke: C.blueBorder, rx: 10 });
  b += T(252, 194, "p", { size: 26, weight: 700, anchor: "middle", mono: true });
  b += L(224, 186, 193, 186, { stroke: C.blueDark, sw: 2.4, marker: "blue" });
  b += T(252, 236, "指向 a", { size: 23, fill: C.blueDark, anchor: "middle" });
  b += R(38, 272, 150, 76, { fill: C.card, stroke: C.line, rx: 12 });
  b += T(113, 302, "b = 50", { size: 27, weight: 700, anchor: "middle" });
  b += T(113, 335, "原值 5", { size: 22, fill: C.muted, anchor: "middle" });
  b += R(224, 284, 56, 52, { fill: C.blueFill, stroke: C.blueBorder, rx: 10 });
  b += T(252, 318, "q", { size: 26, weight: 700, anchor: "middle", mono: true });
  b += L(224, 310, 193, 310, { stroke: C.blueDark, sw: 2.4, marker: "blue" });
  b += T(252, 360, "指向 b", { size: 23, fill: C.blueDark, anchor: "middle" });
  b += R(312, 92, 264, 302, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(328, 124, "func 内的四步", { size: 24, weight: 700 });
  const steps = [
    ["t1 = t1 * 10", "a：2 → 20"],
    ["*t2 = *t2 * 10", "b：5 → 50"],
    ["rt = &t1", "p 写为 &a（仍指 a）"],
    ["*rt = *rt * 10", "a：20 → 200"],
  ];
  steps.forEach(([code, detail], i) => {
    const cy = 156 + i * 63;
    b += badge(340, cy, i + 1, { r: 15, fill: C.goldFill, stroke: C.goldBorder, color: C.goldDark });
    b += T(362, cy + 6, code, { size: 24, weight: 600, mono: true });
    b += T(362, cy + 38, detail, { size: 23, fill: C.muted });
  });
  return frame({
    w,
    h,
    title: "func(c, q, p) 的三种传参方式",
    subtitle: "t1 绑定 a；t2 复制 q；rt 绑定指针 p",
    body: b,
  });
}

/* 3. 22 II.4 char array in-place rewrite */
function fig03() {
  const w = 600,
    h = 346;
  let b = "";
  const oldChars = ["a", "b", "a", "b", "c", "d", "c"];
  const newChars = ["a", "f", "c", "f", "d", "b", "d"];
  const deltas = ["不改", "+4", "+2", "+4", "+1", "−2", "+1"];
  const step = 73;
  const start = 50;
  const cellW = 62;
  for (let i = 0; i < 7; i++) {
    const x = start + i * step;
    const cx = x + cellW / 2;
    b += T(cx, 100, `i=${i}`, { size: 23, fill: C.muted, anchor: "middle", mono: true });
    b += R(x, 108, cellW, 46, { fill: C.card, stroke: C.line, rx: 10 });
    b += T(cx, 140, oldChars[i], { size: 32, weight: 700, anchor: "middle", mono: true });
    if (i === 0) {
      b += L(cx, 158, cx, 212, { stroke: C.line, sw: 2, dash: "4 6" });
      b += R(cx - 29, 166, 58, 28, { fill: C.grayFill, stroke: C.grayBorder, rx: 9 });
      b += T(cx, 187, "不改", { size: 24, weight: 600, fill: C.grayDark, anchor: "middle" });
    } else {
      b += L(cx, 158, cx, 212, { stroke: C.goldBorder, sw: 2.4, marker: "gold" });
      b += R(cx - 25, 166, 50, 28, { fill: C.goldSoft, stroke: C.goldBorder, rx: 9 });
      b += T(cx, 187, deltas[i], { size: 24, weight: 700, fill: C.goldDark, anchor: "middle", mono: true });
    }
    b += R(x, 214, cellW, 46, {
      fill: i === 0 ? C.grayFill : C.goldFill,
      stroke: i === 0 ? C.grayBorder : C.goldBorder,
      rx: 10,
    });
    b += T(cx, 246, newChars[i], {
      size: 32,
      weight: 700,
      fill: i === 0 ? C.grayDark : C.goldDark,
      anchor: "middle",
      mono: true,
    });
  }
  b += R(24, 278, 552, 50, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(42, 311, "改写后", { size: 23, weight: 600, fill: C.goldDark });
  b += T(124, 311, "s = afcfdbd", { size: 27, weight: 700, fill: C.goldDark, mono: true });
  b += T(556, 311, "*s 仍为 'a'", { size: 23, fill: C.muted, anchor: "end" });
  return frame({
    w,
    h,
    title: "原地改写：ababcdc → afcfdbd",
    subtitle: "循环从 i=1 开始，s[0] 保持原字符 a",
    body: b,
  });
}

/* 4. 22 II.6 anti-diagonal fill */
function fig04() {
  const w = 600,
    h = 494;
  const rows = [
    [1, 3, 6, 10, 15],
    [2, 5, 9, 14, 0],
    [4, 8, 13, 0, 0],
    [7, 12, 0, 0, 0],
    [11, 0, 0, 0, 0],
  ];
  const cell = 54,
    gap = 4,
    mx = 157,
    my = 112;
  let b = "";
  for (let j = 0; j < 5; j++) {
    b += T(mx + j * (cell + gap) + cell / 2, 98, `j=${j}`, { size: 23, fill: C.muted, anchor: "middle", mono: true });
  }
  for (let r = 0; r < 5; r++) {
    b += T(mx - 12, my + r * (cell + gap) + cell / 2 + 8, `i=${r}`, {
      size: 23,
      fill: C.muted,
      anchor: "end",
      mono: true,
    });
  }
  b += matrix({
    x: mx,
    y: my,
    cell,
    gap,
    rows,
    font: 28,
    style: (r, c, v) => {
      const d = r + c;
      if (v === 0) return { fill: C.grayFill, border: C.grayBorder, text: C.grayDark, weight: 500 };
      return { fill: MAT[d].fill, border: MAT[d].border, text: MAT[d].dark, weight: 700 };
    },
  });
  const widths = [52, 64, 82, 122, 208];
  const labels = ["1", "2 3", "4 5 6", "7 8 9 10", "11 12 13 14 15"];
  let lx = 24;
  for (let d = 0; d < 5; d++) {
    const cw = widths[d];
    b += R(lx, 416, cw, 58, { fill: MAT[d].fill, stroke: MAT[d].border, rx: 10 });
    b += T(lx + 6, 438, `i=${d}`, { size: 23, weight: 600, fill: MAT[d].dark, mono: true });
    b += T(lx + 6, 461, labels[d], { size: 22, weight: 700, fill: MAT[d].dark, mono: true });
    lx += cw + 6;
  }
  return frame({
    w,
    h,
    title: "按副对角线填入 1 至 15",
    subtitle: "固定 i 时 j 从 i 递减到 0，填入 a[j][i-j] = k",
    body: b,
  });
}

/* 5. 22 II.7 two diagonals fill */
function fig05() {
  const w = 600,
    h = 434;
  const rows = [
    [1, 2, 0, 0, 0],
    [0, 3, 4, 0, 0],
    [0, 0, 5, 6, 0],
    [0, 0, 0, 7, 8],
    [0, 0, 0, 0, 9],
  ];
  const cell = 52,
    gap = 4,
    mx = 62,
    my = 110;
  let b = "";
  for (let j = 0; j < 5; j++) {
    b += T(mx + j * (cell + gap) + cell / 2, 98, `j=${j}`, { size: 23, fill: C.muted, anchor: "middle", mono: true });
  }
  for (let r = 0; r < 5; r++) {
    b += T(mx - 12, my + r * (cell + gap) + cell / 2 + 8, `i=${r}`, {
      size: 23,
      fill: C.muted,
      anchor: "end",
      mono: true,
    });
  }
  b += matrix({
    x: mx,
    y: my,
    cell,
    gap,
    rows,
    style: (r, c, v) => {
      if (v === 0) return { fill: C.grayFill, border: C.grayBorder, text: C.grayDark, weight: 500 };
      return { fill: MAT[r].fill, border: MAT[r].border, text: MAT[r].dark, weight: 700 };
    },
  });
  b += R(350, 92, 226, 326, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(366, 124, "每行写入的值", { size: 24, weight: 700 });
  const vals = ["1 2", "3 4", "5 6", "7 8", "9"];
  for (let i = 0; i < 5; i++) {
    const top = 148 + i * 42;
    b += R(366, top, 58, 32, { fill: MAT[i].fill, stroke: MAT[i].border, rx: 8 });
    b += T(395, top + 23, `i=${i}`, { size: 23, weight: 700, fill: MAT[i].dark, anchor: "middle", mono: true });
    b += T(440, top + 26, vals[i], { size: 28, weight: 700, fill: MAT[i].dark, mono: true });
  }
  b += T(366, 377, "j 只取 i 与 i+1", { size: 24, weight: 600 });
  b += T(366, 409, "末行 j < 5 截断", { size: 24, fill: C.muted });
  return frame({
    w,
    h,
    title: "两条斜线填数：a[i][j]，j = i 或 i+1",
    titleSize: 31,
    subtitle: "每行写入 2 个连续值，末行只剩 1 个；k 从 1 到 9",
    body: b,
  });
}

/* 6. 22 II.9 pointer rebind via new */
function fig06() {
  const w = 600,
    h = 446;
  let b = "";
  b += R(24, 92, 264, 274, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(40, 124, "① 调用 newvar2 之前", { size: 24, weight: 700 });
  b += R(38, 154, 134, 78, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(105, 184, "a = 180", { size: 27, weight: 700, anchor: "middle" });
  b += T(105, 218, "9 → 180", { size: 22, fill: C.muted, anchor: "middle" });
  b += R(214, 171, 54, 48, { fill: C.blueFill, stroke: C.blueBorder, rx: 10 });
  b += T(241, 203, "p", { size: 26, weight: 700, anchor: "middle", mono: true });
  b += L(214, 195, 176, 195, { stroke: C.blueDark, sw: 2.4, marker: "blue" });
  b += T(195, 184, "&a", { size: 22, weight: 600, fill: C.blueDark, anchor: "middle", mono: true });
  b += T(40, 270, "*a1 *= 20", { size: 24, weight: 600, mono: true });
  b += T(40, 300, "a：9 → 180", { size: 24, weight: 600 });
  b += T(40, 330, "p 不改向，仍指 a", { size: 23, fill: C.muted });
  b += R(312, 92, 264, 274, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(328, 124, "② new int(10) 之后", { size: 24, weight: 700 });
  b += R(328, 142, 136, 74, { fill: C.card, stroke: C.line, rx: 12 });
  b += T(396, 171, "a = 180", { size: 26, weight: 700, anchor: "middle" });
  b += T(396, 203, "p 不再指它", { size: 22, fill: C.muted, anchor: "middle" });
  b += R(328, 280, 62, 52, { fill: C.blueFill, stroke: C.blueBorder, rx: 10 });
  b += T(359, 314, "p", { size: 26, weight: 700, anchor: "middle", mono: true });
  b += R(448, 270, 116, 68, { fill: C.goldFill, stroke: C.goldBorder, rx: 12 });
  b += T(506, 297, "new int", { size: 23, weight: 700, anchor: "middle", mono: true });
  b += T(506, 324, "值 10", { size: 23, weight: 700, fill: C.goldDark, anchor: "middle" });
  b += L(390, 306, 444, 306, { stroke: C.goldBorder, sw: 2.4, marker: "gold" });
  b += L(344, 216, 344, 280, { stroke: C.red, sw: 2, dash: "5 5" });
  b += L(336, 238, 352, 254, { stroke: C.red, sw: 2.4 });
  b += L(352, 238, 336, 254, { stroke: C.red, sw: 2.4 });
  b += T(370, 252, "已断开", { size: 23, weight: 600, fill: C.redDark });
  b += R(24, 386, 552, 44, { fill: C.blueSoft, stroke: C.blueBorder, rx: 10 });
  b += T(42, 415, "输出：9 → *a1=180 → 180 → *a2=10 → 10", { size: 24, weight: 600, mono: true });
  return frame({
    w,
    h,
    title: "指针引用：p 改指堆上的 new int(10)",
    titleSize: 31,
    subtitle: "newvar1 改 a 为 180；newvar2 让 p 改指堆",
    body: b,
  });
}

/* 7. 22 IV.2 merge two sorted arrays */
function fig07() {
  const w = 600,
    h = 392;
  let b = "";
  const A = [1, 2, 5, 7];
  const B = [3, 4, 8, 9, 10, 11, 12, 13];
  const Cvals = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13];
  const fromA = new Set([0, 1, 4, 5]);
  const cellW = 46,
    step = 48,
    x0 = 64;
  b += T(38, 125, "A", { size: 26, weight: 700, anchor: "middle", mono: true });
  A.forEach((v, i) => {
    const x = x0 + i * step;
    b += R(x, 92, cellW, 44, { fill: C.goldFill, stroke: C.goldBorder, rx: 9 });
    b += T(x + cellW / 2, 122, String(v), { size: 28, weight: 700, anchor: "middle", mono: true });
  });
  b += T(x0, 160, "4 项全部取完 → i = 4（A 耗尽）", { size: 23, fill: C.muted });
  b += T(38, 209, "B", { size: 26, weight: 700, anchor: "middle", mono: true });
  B.forEach((v, i) => {
    const x = x0 + i * step;
    const tail = i >= 2;
    b += R(x, 176, cellW, 44, {
      fill: tail ? C.blueSoft : C.blueFill,
      stroke: C.blueBorder,
      rx: 9,
      dash: tail ? "5 4" : "",
    });
    b += T(x + cellW / 2, 206, String(v), { size: 26, weight: 700, anchor: "middle", mono: true });
  });
  b += T(x0, 242, "前 2 项已取走；后 6 项等待追加", { size: 23, fill: C.muted });
  b += T(38, 287, "C", { size: 26, weight: 700, anchor: "middle", mono: true });
  const cW = 40,
    cStep = 42;
  Cvals.forEach((v, i) => {
    const x = x0 + i * cStep;
    const a = fromA.has(i);
    b += R(x, 258, cW, 44, {
      fill: a ? C.goldFill : C.blueFill,
      stroke: a ? C.goldBorder : C.blueBorder,
      rx: 8,
    });
    b += T(x + cW / 2, 288, String(v), { size: 25, weight: 700, anchor: "middle", mono: true });
  });
  const bx1 = x0 + 6 * cStep;
  const bx2 = x0 + 11 * cStep + cW;
  b += P(`M${bx1} 310 V320 H${bx2} V310`, { stroke: C.blueDark, sw: 2 });
  b += T((bx1 + bx2) / 2, 344, "B 剩余 6 项直接追加", { size: 23, weight: 600, fill: C.blueDark, anchor: "middle" });
  b += R(x0, 360, 16, 16, { fill: C.goldFill, stroke: C.goldBorder, rx: 4 });
  b += T(x0 + 24, 375, "来自 A", { size: 23, fill: C.muted });
  b += R(x0 + 128, 360, 16, 16, { fill: C.blueFill, stroke: C.blueBorder, rx: 4 });
  b += T(x0 + 152, 375, "来自 B", { size: 23, fill: C.muted });
  return frame({
    w,
    h,
    title: "双指针合并 A、B 两个升序数组",
    titleSize: 30,
    subtitle: "每次取 A[i]、B[j] 中较小者写入 C，直到一方用尽",
    body: b,
  });
}

/* 8. 22 IV.4 matrix anti-diagonal sum and strip border */
function fig08() {
  const w = 600,
    h = 482;
  const rows = [
    [1, 1, 1, 1, 1],
    [2, 1, 1, 1, 1],
    [3, 2, 1, 1, 1],
    [4, 3, 2, 1, 1],
    [5, 4, 3, 2, 1],
  ];
  const cell = 50,
    gap = 4,
    mx = 48,
    my = 118;
  let b = "";
  const anti = (r, c) => r + c === 4;
  const inner = (r, c) => r >= 1 && r <= 3 && c >= 1 && c <= 3;
  b += matrix({
    x: mx,
    y: my,
    cell,
    gap,
    rows,
    fontSize: 28,
    style: (r, c, v) => {
      if (anti(r, c)) return { fill: C.goldFill, border: C.goldBorder, text: C.goldDark, weight: 700 };
      if (inner(r, c)) return { fill: C.blueFill, border: C.blueBorder, text: C.blueDark, weight: 600 };
      return { fill: C.card, border: C.line, text: C.ink, weight: 500 };
    },
  });
  b += R(mx + (cell + gap), my + (cell + gap), 3 * cell + 2 * gap, 3 * cell + 2 * gap, {
    rx: 12,
    fill: "none",
    stroke: C.blueDark,
    sw: 3.5,
  });
  const nx = 394,
    ny = 174,
    ncell = 46,
    ngap = 4;
  const innerRows = [
    [1, 1, 1],
    [2, 1, 1],
    [3, 2, 1],
  ];
  b += T(469, 150, "去边框 → 3×3", { size: 24, weight: 700, anchor: "middle" });
  b += matrix({
    x: nx,
    y: ny,
    cell: ncell,
    gap: ngap,
    rows: innerRows,
    fontSize: 26,
    style: () => ({ fill: C.blueFill, border: C.blueBorder, text: C.blueDark, weight: 600 }),
  });
  b += T(469, 350, "只保留 i, j ∈ [1, 3]", { size: 23, fill: C.muted, anchor: "middle" });
  b += T(354, 236, "去边框", { size: 22, weight: 600, fill: C.blueDark, anchor: "middle" });
  b += L(322, 250, 388, 250, { stroke: C.blueDark, sw: 2.4, marker: "blue" });
  b += R(24, 402, 552, 58, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(300, 439, "副对角线和：1 + 1 + 1 + 3 + 5 = 11", {
    size: 27,
    weight: 700,
    fill: C.goldDark,
    anchor: "middle",
  });
  return frame({
    w,
    h,
    title: "5 阶方阵：副对角线和 11，去边框得 3 阶",
    titleSize: 30,
    subtitle: "金色为副对角线 i+j=4；蓝色为内层 3×3",
    body: b,
  });
}

/* 9. 22 IV.6 ordered insert and squeeze out */
function fig09() {
  const w = 600,
    h = 398;
  let b = "";
  const x0 = 72,
    cw = 72,
    gap = 6,
    step = cw + gap;
  const centers = [...Array(6)].map((_, i) => x0 + i * step + cw / 2);
  const row = (y, vals, styles) => {
    let s = "";
    vals.forEach((v, i) => {
      const st = styles[i] ?? { fill: C.card, stroke: C.line, text: C.ink, weight: 600 };
      s += R(x0 + i * step, y, cw, 52, {
        fill: st.fill,
        stroke: st.stroke,
        rx: 10,
        sw: st.sw ?? 2,
        dash: st.dash ?? "",
      });
      s += T(centers[i], y + 35, String(v), {
        size: st.size ?? 28,
        weight: st.weight ?? 700,
        fill: st.text,
        anchor: "middle",
        mono: true,
      });
    });
    return s;
  };
  const empty = { fill: C.grayFill, stroke: C.grayBorder, text: C.grayDark, size: 23, weight: 500, dash: "5 4", mono: false };
  b += T(60, 132, "初始", { size: 24, weight: 600, anchor: "end" });
  b += row(102, [10, 20, 30, 40, 50, "空位"], {
    0: { fill: C.card, stroke: C.line, text: C.ink },
    1: { fill: C.card, stroke: C.line, text: C.ink },
    2: { fill: C.goldSoft, stroke: C.goldBorder, text: C.goldDark },
    3: { fill: C.card, stroke: C.line, text: C.ink },
    4: { fill: C.redFill, stroke: C.redBorder, text: C.redDark },
    5: empty,
  });
  b += T(72, 187, "i=2，j=4→3 倒序复制", { size: 23, weight: 600, fill: C.goldDark });
  b += T(574, 187, "50 被覆盖", { size: 24, weight: 600, fill: C.redDark, anchor: "end" });
  b += T(60, 228, "后移", { size: 24, weight: 600, anchor: "end" });
  b += row(196, [10, 20, 30, 30, 40, "空位"], {
    0: { fill: C.card, stroke: C.line, text: C.ink },
    1: { fill: C.card, stroke: C.line, text: C.ink },
    2: { fill: C.card, stroke: C.line, text: C.ink },
    3: { fill: C.blueFill, stroke: C.blueBorder, text: C.blueDark },
    4: { fill: C.blueFill, stroke: C.blueBorder, text: C.blueDark },
    5: empty,
  });
  b += T(60, 318, "结果", { size: 24, weight: 600, anchor: "end" });
  b += row(286, [10, 20, 25, 30, 40, "空位"], {
    0: { fill: C.card, stroke: C.line, text: C.ink },
    1: { fill: C.card, stroke: C.line, text: C.ink },
    2: { fill: C.goldFill, stroke: C.goldBorder, text: C.goldDark, sw: 2.6 },
    3: { fill: C.card, stroke: C.line, text: C.ink },
    4: { fill: C.card, stroke: C.line, text: C.ink },
    5: empty,
  });
  const bx1 = x0;
  const bx2 = x0 + 4 * step + cw;
  b += P(`M${bx1} 346 V354 H${bx2} V346`, { stroke: C.muted, sw: 2 });
  b += T((bx1 + bx2) / 2, 378, "只输出前 n=5 项：10 20 25 30 40", { size: 24, weight: 600, anchor: "middle" });
  return frame({
    w,
    h,
    title: "插入 25：从后往前移，50 被挤出",
    subtitle: "n=5，arr 有 6 格；i=2 是首个 arr[i] ≥ 25 的位置",
    body: b,
  });
}

/* 10. 22 IV.9 Fibonacci int overflow */
function fig10() {
  const w = 600,
    h = 392;
  const barX = 48,
    barW = 504,
    barY = 124,
    barH = 30;
  const maxV = 3e9;
  const intMax = 2147483647;
  const f46 = 1836311903;
  const f47 = 2971215073;
  const xOf = (v) => barX + (barW * v) / maxV;
  const xInt = xOf(intMax);
  const x46 = xOf(f46);
  const x47 = xOf(f47);
  let b = "";
  b += T(400, 100, "INT_MAX = 2,147,483,647", { size: 23, weight: 700, fill: C.redDark, anchor: "middle", mono: true });
  b += L(xInt, 108, xInt, 186, { stroke: C.red, sw: 2, dash: "5 5" });
  b += R(barX, barY, barW, barH, { fill: C.grayFill, stroke: C.line, rx: 8 });
  b += R(barX, barY, xInt - barX, barH, { fill: C.blueFill, stroke: C.blueBorder, rx: 8 });
  b += T(barX + (xInt - barX) / 2, barY + 21, "int 非负范围", {
    size: 23,
    weight: 600,
    fill: C.blueDark,
    anchor: "middle",
  });
  b += circle(x46, barY + barH / 2, 6, { fill: C.blueDark, stroke: C.white, sw: 2 });
  b += circle(x47, barY + barH / 2, 6, { fill: C.red, stroke: C.white, sw: 2 });
  b += T(x46, 181, "F46", { size: 22, weight: 700, fill: C.blueDark, anchor: "middle", mono: true });
  b += T(x47, 181, "F47", { size: 22, weight: 700, fill: C.redDark, anchor: "middle", mono: true });
  const cardRow = (y, label, value, good) => {
    let s = "";
    s += R(24, y, 552, 58, { fill: C.card, stroke: C.line, rx: 12 });
    s += T(40, y + 36, `${label} = ${value}`, { size: 27, weight: 700, fill: good ? C.ink : C.redDark, mono: true });
    s += R(450, y + 12, 112, 34, {
      fill: good ? C.greenFill : C.redFill,
      stroke: good ? C.greenBorder : C.redBorder,
      rx: 17,
    });
    s += T(506, y + 36, good ? "在 int 内" : "溢出", {
      size: 23,
      weight: 700,
      fill: good ? C.greenDark : C.redDark,
      anchor: "middle",
    });
    return s;
  };
  b += cardRow(196, "F46", "1,836,311,903", true);
  b += cardRow(266, "F47", "2,971,215,073", false);
  b += T(24, 370, "样例素数：", { size: 23, weight: 700, fill: C.goldDark });
  b += T(146, 370, "2 3 5 13 89 233 1597 28657", { size: 23, weight: 700, mono: true });
  return frame({
    w,
    h,
    title: "Fibonacci 数列与 32 位 int 上限",
    subtitle: "下标从 0 开始；F46 仍可表示，F47 越过 INT_MAX",
    body: b,
  });
}

/* 11. 22 IV.11 saddle point tie */
function fig11() {
  const w = 600,
    h = 432;
  let b = "";
  const mx = 52,
    my = 122,
    cell = 82,
    gap = 4;
  const rows = [
    [5, 5],
    [1, 6],
  ];
  b += T(93, 108, "列0", { size: 22, weight: 600, fill: C.muted, anchor: "middle" });
  b += T(179, 108, "列1", { size: 22, weight: 600, fill: C.muted, anchor: "middle" });
  b += T(46, 172, "行0", { size: 22, weight: 600, fill: C.muted, anchor: "end" });
  b += T(46, 258, "行1", { size: 22, weight: 600, fill: C.muted, anchor: "end" });
  b += matrix({
    x: mx,
    y: my,
    cell,
    gap,
    rows,
    fontSize: 32,
    style: (r, c, v) => {
      if (r === 0 && c === 0) return { fill: C.blueFill, border: C.blueBorder, text: C.blueDark, weight: 700 };
      if (r === 0 && c === 1) return { fill: C.goldFill, border: C.goldBorder, text: C.goldDark, weight: 700 };
      return { fill: C.card, border: C.line, text: C.ink, weight: 600 };
    },
  });
  b += T(136, 318, "首行只查 (0,0)", { size: 23, weight: 600, fill: C.blueDark, anchor: "middle" });
  b += T(136, 348, "真正鞍点是 (0,1)", { size: 23, weight: 600, fill: C.goldDark, anchor: "middle" });
  b += R(252, 92, 324, 265, { fill: C.card, stroke: C.line, rx: 14 });
  b += T(268, 126, "参考程序的实际路径", { size: 24, weight: 700 });
  const steps = [
    ["行0：最大值 5（并列）", "只记录首个 col = 0"],
    ["查列0：5 与 1 比较", "1 < 5 → 不是列最小"],
    ["行1：最大值 6", "查列1：5 < 6 → 失败"],
  ];
  steps.forEach(([t, d], i) => {
    const cy = 156 + i * 66;
    b += badge(282, cy, i + 1, { r: 15, fill: C.goldFill, stroke: C.goldBorder, color: C.goldDark, size: 22 });
    b += T(304, cy + 7, t, { size: 23, weight: 700 });
    b += T(304, cy + 39, d, { size: 23, fill: C.redDark });
  });
  b += R(24, 372, 552, 48, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(300, 402, "结果：返回 (-1,-1)，输出“没有鞍点”，漏掉 (0,1)", {
    size: 23,
    weight: 700,
    fill: C.goldDark,
    anchor: "middle",
  });
  return frame({
    w,
    h,
    title: "并列行最大值：只查首个会漏掉鞍点",
    titleSize: 31,
    subtitle: "2×2 反例：鞍点在 (0,1)，程序输出“没有鞍点”",
    body: b,
  });
}

/* 12. 23 A reverse-and-add palindrome */
function fig12() {
  const w = 600,
    h = 472;
  let b = "";
  const rowsY = [96, 158, 220, 282, 344];
  b += L(48, 122, 48, 372, { stroke: C.lineSoft, sw: 4 });
  const eqs = ["初始 87（非回文）", "87 + 78 = 165", "165 + 561 = 726", "726 + 627 = 1353", "1353 + 3531 = 4884"];
  const status = ["count = 0", "不是回文", "不是回文", "不是回文", "回文"];
  rowsY.forEach((y, i) => {
    const last = i === 4;
    const cy = y + 26;
    b += circle(48, cy, 17, {
      fill: last ? C.goldFill : i === 0 ? C.grayFill : C.blueFill,
      stroke: last ? C.goldBorder : i === 0 ? C.grayBorder : C.blueBorder,
      sw: 2,
    });
    b += T(48, cy + 8, String(i), {
      size: 23,
      weight: 700,
      fill: last ? C.goldDark : i === 0 ? C.grayDark : C.blueDark,
      anchor: "middle",
      mono: true,
    });
    b += R(82, y, 494, 52, {
      fill: last ? C.goldFill : C.card,
      stroke: last ? C.goldBorder : C.line,
      rx: 12,
      sw: last ? 2.6 : 2,
    });
    if (i === 0) {
      b += T(102, y + 35, eqs[i], { size: 26, weight: 700 });
      b += T(558, y + 35, status[i], { size: 23, fill: C.muted, anchor: "end", mono: true });
    } else {
      b += T(102, y + 35, eqs[i], { size: 28, weight: 700, mono: true });
      b += T(558, y + 35, status[i], {
        size: 23,
        weight: last ? 700 : 500,
        fill: last ? C.goldDark : C.muted,
        anchor: "end",
      });
    }
  });
  b += R(24, 412, 552, 44, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(300, 441, "输出：4 4884", { size: 27, weight: 700, fill: C.goldDark, anchor: "middle" });
  return frame({
    w,
    h,
    title: "87 反转相加：4 次得到回文数 4884",
    subtitle: "n 与 reverse(n) 相加，count 记录操作次数",
    body: b,
  });
}

/* 13. 23 B ordered linked list insertion */
function fig13() {
  const w = 600,
    h = 352;
  let b = "";
  const nodeY = 124,
    nodeH = 58,
    nodeW = 72;
  b += R(12, 132, 64, 42, { fill: C.grayFill, stroke: C.grayBorder, rx: 9 });
  b += T(44, 160, "head", { size: 22, weight: 700, anchor: "middle", mono: true });
  const nodes = [
    { x: 98, id: "3", fill: C.card, stroke: C.line },
    { x: 198, id: "5", fill: C.goldFill, stroke: C.goldBorder },
    { x: 298, id: "7", fill: C.card, stroke: C.line },
    { x: 402, id: "12", fill: C.card, stroke: C.line },
  ];
  b += L(76, 153, 96, 153, { stroke: C.ink, sw: 2.4, marker: "ink" });
  nodes.forEach((n) => {
    b += R(n.x, nodeY, nodeW, nodeH, { fill: n.fill, stroke: n.stroke, rx: 10, sw: n.id === "5" ? 2.6 : 2 });
    b += T(n.x + nodeW / 2, 162, n.id, { size: 28, weight: 700, anchor: "middle", mono: true });
  });
  b += L(170, 153, 196, 153, { stroke: C.goldDark, sw: 2.8, marker: "gold" });
  b += L(270, 153, 296, 153, { stroke: C.goldDark, sw: 2.8, marker: "gold" });
  b += L(370, 153, 400, 153, { stroke: C.ink, sw: 2.4, marker: "ink" });
  b += L(474, 153, 502, 153, { stroke: C.ink, sw: 2.4, marker: "ink" });
  b += T(510, 161, "NULL", { size: 22, weight: 700, fill: C.muted, mono: true });
  b += T(134, 112, "pre", { size: 24, weight: 700, fill: C.goldDark, anchor: "middle", mono: true });
  b += L(134, 118, 134, 123, { stroke: C.goldDark, sw: 2 });
  b += T(334, 112, "p", { size: 24, weight: 700, fill: C.goldDark, anchor: "middle", mono: true });
  b += L(334, 118, 334, 123, { stroke: C.goldDark, sw: 2 });
  b += T(234, 216, "temp", { size: 24, weight: 700, fill: C.goldDark, anchor: "middle", mono: true });
  b += L(234, 195, 234, 183, { stroke: C.goldDark, sw: 2 });
  b += T(44, 248, "temp->next = p", { size: 24, weight: 700, fill: C.goldDark, mono: true });
  b += T(268, 248, "先接上后继 7", { size: 24 });
  b += T(44, 284, "pre->next = temp", { size: 24, weight: 700, fill: C.goldDark, mono: true });
  b += T(284, 284, "再把前驱 3 接到新结点", { size: 24 });
  b += T(44, 322, "若 pre == nullptr，则 head = temp（插在表头）", { size: 23, fill: C.muted });
  return frame({
    w,
    h,
    title: "单链表有序插入：pre、p 与 temp",
    titleSize: 31,
    subtitle: "在 3 与 7 之间插入 5；已有同编号则忽略",
    body: b,
  });
}

/* 14. 23 C bitmask skill pair */
function fig14() {
  const w = 600,
    h = 586;
  let b = "";
  const students = [
    { id: 40, skill: 3, bits: [0, 0, 1, 1] },
    { id: 10, skill: 4, bits: [0, 1, 0, 0] },
    { id: 30, skill: 5, bits: [0, 1, 0, 1] },
    { id: 20, skill: 2, bits: [0, 0, 1, 0] },
  ];
  students.forEach((st, idx) => {
    const x = 24 + idx * 140;
    const cx = x + 66;
    b += R(x, 90, 132, 110, { fill: C.card, stroke: C.line, rx: 12 });
    b += T(cx, 116, `编号 ${st.id}`, { size: 23, fill: C.muted, anchor: "middle" });
    b += T(cx, 148, `技能 ${st.skill}`, { size: 24, weight: 700, anchor: "middle" });
    const bW = 26,
      bGap = 2,
      startX = cx - (4 * bW + 3 * bGap) / 2;
    st.bits.forEach((bit, k) => {
      const bx = startX + k * (bW + bGap);
      const on = bit === 1;
      b += R(bx, 160, bW, 28, {
        fill: on ? C.blueFill : C.grayFill,
        stroke: on ? C.blueBorder : C.grayBorder,
        rx: 5,
      });
      b += T(bx + bW / 2, 182, String(bit), {
        size: 24,
        weight: 700,
        fill: on ? C.blueDark : C.grayDark,
        anchor: "middle",
        mono: true,
      });
    });
  });
  b += T(24, 234, "要求 r = 7 = 0111：b2、b1、b0 三位都必须被覆盖", { size: 24, weight: 600, fill: C.goldDark });
  const colX = [34, 122, 220, 280, 394, 450];
  const headers = ["搭档", "并集 OR", "覆盖", "交集 AND", "重复", "结论"];
  b += T(24, 267, "按输入顺序枚举 6 对", { size: 23, weight: 600, fill: C.muted });
  headers.forEach((h, i) => b += T(colX[i], 299, h, { size: 23, weight: 700, fill: C.muted }));
  b += L(24, 306, 576, 306, { stroke: C.line, sw: 1.6 });
  const pairs = [
    ["40,10", "0111", "是", "0000", "0", "最优 10 40"],
    ["40,30", "0111", "是", "0001", "1", "合法 30 40"],
    ["40,20", "0011", "否", "—", "—", "淘汰"],
    ["10,30", "0101", "否", "—", "—", "淘汰"],
    ["10,20", "0110", "否", "—", "—", "淘汰"],
    ["30,20", "0111", "是", "0000", "0", "合法 20 30"],
  ];
  const rowTop0 = 308,
    rowH = 34;
  pairs.forEach((p, r) => {
    const top = rowTop0 + r * rowH;
    const valid = p[2] === "是";
    const best = r === 0;
    if (best) b += R(24, top + 1, 552, rowH - 3, { fill: C.goldSoft, stroke: C.goldBorder, rx: 8, sw: 1.8 });
    b += T(colX[0], top + 24, p[0], { size: 24, weight: 600, mono: true });
    b += T(colX[1], top + 24, p[1], { size: 24, weight: 600, mono: true, fill: valid ? C.blueDark : C.muted });
    b += T(colX[2], top + 24, p[2], { size: 24, weight: 700, fill: valid ? C.greenDark : C.redDark });
    b += T(colX[3], top + 24, p[3], { size: 24, weight: 600, mono: true, fill: valid ? C.ink : C.muted });
    b += T(colX[4], top + 24, p[4], { size: 24, weight: 600, mono: true, fill: valid ? C.ink : C.muted });
    b += T(colX[5], top + 24, p[5], {
      size: 24,
      weight: best ? 700 : 600,
      fill: best ? C.goldDark : valid ? C.greenDark : C.redDark,
    });
  });
  b += T(24, 538, "重复 0 的合法组合：(10,40) 与 (20,30)", { size: 24, weight: 600 });
  b += T(24, 573, "较小编号 10 < 20 → 输出 10 40", { size: 25, weight: 700, fill: C.goldDark });
  return frame({
    w,
    h,
    title: "技能掩码：先查覆盖，再比重复",
    titleSize: 31,
    subtitle: "第一组只需看最低 4 位，蓝色表示 1",
    body: b,
  });
}

/* 15. 23 D 0-1 knapsack descending dp */
function fig15() {
  const w = 600,
    h = 480;
  let b = "";
  const cell = 52,
    gap = 4,
    x0 = 48;
  const centers = [...Array(9)].map((_, i) => x0 + i * (cell + gap) + cell / 2);
  const drawStrip = (y, vals, styleFn, withIndices) => {
    let s = "";
    vals.forEach((v, i) => {
      const st = styleFn(i);
      s += R(x0 + i * (cell + gap), y, cell, 46, { fill: st.fill, stroke: st.stroke, rx: 9, sw: st.sw ?? 2 });
      s += T(centers[i], y + 33, String(v), { size: 28, weight: 700, fill: st.text, anchor: "middle", mono: true });
      if (withIndices) {
        s += T(centers[i], y + 68, String(i), { size: 23, fill: C.muted, anchor: "middle", mono: true });
      }
    });
    return s;
  };
  b += T(24, 102, "即将更新 j = 6 时的 dp 数组", { size: 24, weight: 700 });
  b += drawStrip(
    114,
    [0, 0, 3, 3, 3, 3, 3, 7, 7],
    (i) => {
      if (i === 3) return { fill: C.blueFill, stroke: C.blueDark, text: C.blueDark, sw: 2.8 };
      if (i === 6) return { fill: C.goldFill, stroke: C.goldBorder, text: C.goldDark, sw: 2.6 };
      if (i >= 7) return { fill: C.greenFill, stroke: C.greenBorder, text: C.greenDark };
      return { fill: C.card, stroke: C.line, text: C.ink };
    },
    true,
  );
  b += T(300, 218, "dp[6] = max(3, dp[3] + 4) = 7", {
    size: 25,
    weight: 700,
    anchor: "middle",
    mono: true,
  });
  b += T(300, 246, "j=6 时 dp[3] 在左侧，仍是本轮未改的旧值", { size: 23, fill: C.muted, anchor: "middle" });
  b += T(24, 278, "全部 4 个样例任务处理完后的 dp", { size: 24, weight: 700 });
  b += drawStrip(
    290,
    [0, 0, 3, 4, 5, 7, 8, 9, 10],
    (i) =>
      i === 8
        ? { fill: C.goldFill, stroke: C.goldBorder, text: C.goldDark, sw: 2.8 }
        : { fill: C.card, stroke: C.line, text: C.ink },
    false,
  );
  b += T(300, 360, "dp[8]=10：选 (3,4) 与 (5,6)，占用 8，收益 4+6=10", {
    size: 23,
    weight: 600,
    fill: C.goldDark,
    anchor: "middle",
  });
  b += R(24, 378, 552, 88, { fill: C.redFill, stroke: C.redBorder, rx: 12 });
  b += T(42, 410, "若改为正序 j = 3 → 8：dp[3] 先被本轮改成 4", { size: 24, weight: 700, fill: C.redDark });
  b += T(42, 440, "到 j=6 会算出 4+4=8，同一任务被重复选取", { size: 24, fill: C.redDark });
  return frame({
    w,
    h,
    title: "0-1 背包：一维 dp 为什么必须倒序",
    titleSize: 31,
    subtitle: "例：处理任务 (mem=3, val=4)，j 从 8 倒序到 3",
    body: b,
  });
}

/* 16. 23 E recursive sample split tree */
function fig16() {
  const w = 600,
    h = 478;
  let b = "";
  const nodeBox = (cx, cy, text, fill, stroke, color, yOff = 6) => {
    return (
      R(cx - 42, cy, 84, 50, { fill, stroke, rx: 12, sw: 2.2 }) +
      T(cx, cy + 34, text, { size: 29, weight: 700, fill: color, anchor: "middle", mono: true })
    );
  };
  // edges first
  b += L(300, 146, 172, 194, { stroke: C.muted, sw: 2.2, marker: "muted" });
  b += L(300, 146, 428, 194, { stroke: C.muted, sw: 2.2, marker: "muted" });
  b += L(170, 246, 76, 310, { stroke: C.muted, sw: 2.2, marker: "muted" });
  b += L(170, 246, 196, 310, { stroke: C.muted, sw: 2.2, marker: "muted" });
  b += L(430, 246, 404, 310, { stroke: C.muted, sw: 2.2, marker: "muted" });
  b += L(430, 246, 524, 310, { stroke: C.muted, sw: 2.2, marker: "muted" });
  b += nodeBox(300, 96, "11", C.blueFill, C.blueBorder, C.blueDark);
  b += nodeBox(170, 196, "5", C.blueFill, C.blueBorder, C.blueDark);
  b += nodeBox(430, 196, "6", C.blueFill, C.blueBorder, C.blueDark);
  b += T(204, 170, "a=5", { size: 23, weight: 700, fill: C.blueDark, anchor: "middle", mono: true });
  b += T(398, 170, "b=6", { size: 23, weight: 700, fill: C.goldDark, anchor: "middle", mono: true });
  const leaf = (cx, v, full) => {
    let s = "";
    s += R(cx - 42, 312, 84, 64, {
      fill: full ? C.goldFill : C.blueFill,
      stroke: full ? C.goldBorder : C.blueBorder,
      rx: 12,
    });
    s += T(cx, 337, String(v), { size: 28, weight: 700, fill: full ? C.goldDark : C.blueDark, anchor: "middle", mono: true });
    s += T(cx, 369, full ? "满额" : "非满额", {
      size: 23,
      weight: 600,
      fill: full ? C.goldDark : C.blueDark,
      anchor: "middle",
    });
    return s;
  };
  b += leaf(74, 2, false);
  b += leaf(198, 3, true);
  b += leaf(404, 3, true);
  b += leaf(526, 3, true);
  b += R(24, 392, 552, 66, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(300, 416, "共 4 个叶子，其中 3 个满额", {
    size: 24,
    weight: 600,
    anchor: "middle",
  });
  b += T(300, 451, "输出：4 3", { size: 25, weight: 700, fill: C.goldDark, anchor: "middle" });
  return frame({
    w,
    h,
    title: "样品拆分递归树：n = 11，k = 3",
    titleSize: 31,
    subtitle: "n > k 时对半拆分，n ≤ k 时停止",
    body: b,
  });
}

/* 17. 23 F interval cyclic right shift */
function fig17() {
  const w = 600,
    h = 500;
  let b = "";
  const cw = 62,
    gap = 6,
    step = cw + gap,
    x0 = 84;
  const centers = [...Array(5)].map((_, i) => x0 + i * step + cw / 2);
  const drawRow = (y, label, vals, styleFn, withIndices) => {
    let s = T(72, y + 30, label, { size: 24, weight: 700, anchor: "end" });
    vals.forEach((v, i) => {
      const st = styleFn(i);
      s += R(x0 + i * step, y, cw, 44, { fill: st.fill, stroke: st.stroke, rx: 10, sw: st.sw ?? 2 });
      s += T(centers[i], y + 31, String(v), { size: 28, weight: 700, fill: st.text ?? C.ink, anchor: "middle", mono: true });
      if (withIndices) {
        s += T(centers[i], y + 62, String(i), { size: 23, fill: C.muted, anchor: "middle", mono: true });
      }
    });
    return s;
  };
  const normal = { fill: C.card, stroke: C.line, text: C.ink };
  const sel = { fill: C.blueFill, stroke: C.blueBorder, text: C.blueDark };
  const wrap = { fill: C.goldFill, stroke: C.goldBorder, text: C.goldDark, sw: 2.6 };
  b += T(24, 104, "① l=2, r=5, k=1 → i=1, r=4, len=4, k=1", { size: 24, weight: 700 });
  b += drawRow(114, "原 a", [11, 22, 33, 44, 55], (i) => (i >= 1 ? sel : normal), true);
  b += T(84, 202, "j=1→2 | j=2→3 | j=3→4 | j=4→1", { size: 23, weight: 600, fill: C.muted, mono: true });
  b += drawRow(218, "后 a", [11, 55, 22, 33, 44], (i) => (i === 1 ? wrap : i >= 2 ? sel : normal), false);
  b += T(436, 248, "55 绕回左侧", { size: 23, weight: 600, fill: C.goldDark });
  b += L(24, 278, 576, 278, { stroke: C.lineSoft, sw: 2 });
  b += T(24, 304, "② l=1, r=3, k=5 → i=0, r=2, len=3, k=2", { size: 24, weight: 700 });
  b += drawRow(316, "前 a", [11, 55, 22, 33, 44], (i) => (i <= 2 ? sel : normal), false);
  b += drawRow(386, "后 a", [55, 22, 11, 33, 44], (i) => (i <= 2 ? wrap : normal), false);
  b += T(436, 416, "11 绕回右侧", { size: 23, weight: 600, fill: C.goldDark });
  b += R(24, 442, 552, 44, { fill: C.goldSoft, stroke: C.goldBorder, rx: 12 });
  b += T(300, 471, "输出：55 22 11 33 44", { size: 27, weight: 700, fill: C.goldDark, anchor: "middle" });
  return frame({
    w,
    h,
    title: "区间循环右移：位置映射与样例追踪",
    titleSize: 31,
    subtitle: "先转 0 基；旧 j 的新位置 = i + (j − i + k) mod len",
    body: b,
  });
}

const figures = [
  ["cpp1223-22-ii01-alias-pointers-v2.svg", fig01, 600, 402],
  ["cpp1223-22-ii02-ref-pointer-call-v2.svg", fig02, 600, 414],
  ["cpp1223-22-ii04-char-rewrite-v2.svg", fig03, 600, 346],
  ["cpp1223-22-ii06-anti-diagonal-fill-v2.svg", fig04, 600, 494],
  ["cpp1223-22-ii07-two-diagonals-v2.svg", fig05, 600, 434],
  ["cpp1223-22-ii09-pointer-rebind-v2.svg", fig06, 600, 446],
  ["cpp1223-22-iv02-merge-two-pointers-v2.svg", fig07, 600, 392],
  ["cpp1223-22-iv04-matrix-strip-v2.svg", fig08, 600, 482],
  ["cpp1223-22-iv06-insert-shift-v2.svg", fig09, 600, 398],
  ["cpp1223-22-iv09-fib-overflow-v2.svg", fig10, 600, 392],
  ["cpp1223-22-iv11-saddle-tie-v2.svg", fig11, 600, 432],
  ["cpp1223-oj23-a-reverse-add-v2.svg", fig12, 600, 472],
  ["cpp1223-oj23-b-linked-list-insert-v2.svg", fig13, 600, 352],
  ["cpp1223-oj23-c-bitmask-pair-v2.svg", fig14, 600, 586],
  ["cpp1223-oj23-d-knapsack-descending-v2.svg", fig15, 600, 480],
  ["cpp1223-oj23-e-split-tree-v2.svg", fig16, 600, 478],
  ["cpp1223-oj23-f-rotate-mapping-v2.svg", fig17, 600, 500],
];

function estimateWidth(s, size, mono) {
  let units = 0;
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (
      (cp >= 0x2e80 && cp <= 0x9fff) ||
      (cp >= 0x2460 && cp <= 0x24ff) ||
      (cp >= 0x3000 && cp <= 0x303f) ||
      (cp >= 0xff00 && cp <= 0xffef)
    ) {
      units += 1.0;
    } else if (ch === " ") {
      units += mono ? 0.6 : 0.3;
    } else if (mono) {
      units += 0.6;
    } else if (/[ilI.,:;'|!]/.test(ch)) {
      units += 0.32;
    } else if (/[mwMW@]/.test(ch)) {
      units += 0.86;
    } else if (/[A-Z]/.test(ch)) {
      units += 0.66;
    } else if (/[0-9]/.test(ch)) {
      units += 0.6;
    } else {
      units += 0.55;
    }
  }
  return units * size;
}

function validate(name, svg, w, h) {
  const issues = [];
  const re = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  let m;
  let count = 0;
  while ((m = re.exec(svg))) {
    const attrs = m[1];
    const raw = unesc(m[2]);
    const get = (k) => (attrs.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
    const x = Number(get("x"));
    const rawY = Number(get("y"));
    const y = rawY > 80 ? rawY + 9 : rawY;
    const size = Number(get("font-size"));
    const anchor = get("text-anchor") || "start";
    const mono = /Cascadia|Mono|Consolas/.test(get("font-family") || "");
    const tw = estimateWidth(raw, size, mono);
    let left = anchor === "middle" ? x - tw / 2 : anchor === "end" ? x - tw : x;
    const right = left + tw;
    count++;
    if (size < 22) issues.push(`font ${size} < 22: "${raw}"`);
    if (left < 8 || right > w - 8) issues.push(`horizontal overflow [${left.toFixed(1)}, ${right.toFixed(1)}]: "${raw}"`);
    if (y - size * 0.95 < 2 || y + size * 0.3 > h - 2) issues.push(`vertical overflow y=${y}: "${raw}"`);
  }
  if (!count) issues.push("no text");
  return issues;
}

await mkdir(outDir, { recursive: true });
let totalIssues = 0;
for (const [name, fn, w, h] of figures) {
  const svg = fn();
  const issues = validate(name, svg, w, h + 9);
  if (issues.length) {
    console.log(`\n${name} (${issues.length}):`);
    for (const issue of issues) console.log("  - " + issue);
    totalIssues += issues.length;
  }
  await writeFile(path.join(outDir, name), svg, "utf8");
}
if (totalIssues) process.exitCode = 1;
console.log(`Generated ${figures.length} SVGs, estimated text issues: ${totalIssues}`);
