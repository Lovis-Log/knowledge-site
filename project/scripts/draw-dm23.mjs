// 生成离散数学期末复习篇的手机可读讲解配图：360 宽设计稿，内嵌宽 540，在 320px 宽度下主文字不低于 14px。
// 运行：node scripts/draw-dm23.mjs
import { writeFile } from "node:fs/promises";

const OUT = new URL("../public/images/", import.meta.url);
const FONT = "'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', Helvetica, Arial, sans-serif";
const INK = "#1b2b45";
const MUTED = "#57534c";
const GOLD = "#e7b96b";
const PAPER = "#fffdf9";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const f = (n) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))));

function svg({ w = 360, h, title, body }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 1.5}" height="${h * 1.5}" role="img" lang="zh" font-family="${FONT}">`,
    `<title>${esc(title)}</title>`,
    `<rect width="${w}" height="${h}" fill="#fbf9f5"/>`,
    ...body,
    "</svg>",
    "",
  ].join("\n");
}

function text(x, y, content, { size = 15, fill = INK, weight = "normal", anchor = "start" } = {}) {
  return `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(content)}</text>`;
}

/* ---------------- 1. 文氏图 ---------------- */
function vennSvg() {
  const W = 360;
  const margin = 10;
  const gap = 10;
  const cw = (W - margin * 2 - gap) / 2; // 165
  const ch = 132;
  const y0 = 10;
  const rowGap = 10;
  const cards = [
    { title: "并集 A∪B", kind: "union" },
    { title: "交集 A∩B", kind: "inter" },
    { title: "差集 A−B", kind: "diff" },
    { title: "补集 ~A", kind: "comp" },
    { title: "对称差 A⊕B", kind: "symdiff" },
    { title: "图例", kind: "legend" },
  ];
  const H = y0 + 3 * ch + 2 * rowGap + 10;
  const out = [];
  let clipId = 0;
  cards.forEach((card, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margin + col * (cw + gap);
    const y = y0 + row * (ch + rowGap);
    out.push(`<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="10" fill="${PAPER}" stroke="#d8d0c1" stroke-width="1"/>`);
    out.push(text(x + 12, y + 23, card.title, { size: 16, weight: "bold" }));
    if (card.kind === "legend") {
      out.push(`<rect x="${x + 18}" y="${y + 54}" width="34" height="22" rx="5" fill="${GOLD}" stroke="#b98a45" stroke-width="1"/>`);
      out.push(text(x + 62, y + 71, "金色 = 结果", { size: 15, weight: "bold" }));
      out.push(text(x + 18, y + 102, "两圆为 A、B", { size: 13.5, fill: MUTED }));
      out.push(text(x + 18, y + 120, "外框为全集 E", { size: 13.5, fill: MUTED }));
      return;
    }
    const ex = x + 9;
    const ey = y + 34;
    const ew = cw - 18; // 147
    const eh = 88;
    const er = 8;
    const r = 30;
    const cy = ey + 44;
    const c1 = x + 59;
    const c2 = x + 103;
    out.push(`<rect x="${ex}" y="${ey}" width="${ew}" height="${eh}" rx="${er}" fill="#faf4e9" stroke="#d8d0c1" stroke-width="1"/>`);
    if (card.kind === "comp") {
      out.push(`<rect x="${ex + 1}" y="${ey + 1}" width="${ew - 2}" height="${eh - 2}" rx="${er - 1}" fill="${GOLD}"/>`);
    }
    if (card.kind === "union") {
      out.push(`<circle cx="${c1}" cy="${cy}" r="${r}" fill="${GOLD}"/>`);
      out.push(`<circle cx="${c2}" cy="${cy}" r="${r}" fill="${GOLD}"/>`);
    } else if (card.kind === "inter") {
      const id = `venn-clip-a-${++clipId}`;
      out.push(`<defs><clipPath id="${id}"><circle cx="${c1}" cy="${cy}" r="${r}"/></clipPath></defs>`);
      out.push(`<circle cx="${c2}" cy="${cy}" r="${r}" fill="${GOLD}" clip-path="url(#${id})"/>`);
    } else if (card.kind === "diff") {
      out.push(`<circle cx="${c1}" cy="${cy}" r="${r}" fill="${GOLD}"/>`);
      out.push(`<circle cx="${c2}" cy="${cy}" r="${r}" fill="#faf4e9"/>`);
    } else if (card.kind === "comp") {
      out.push(`<circle cx="${c1}" cy="${cy}" r="${r}" fill="#faf4e9"/>`);
    } else if (card.kind === "symdiff") {
      const id = `venn-clip-a-${++clipId}`;
      out.push(`<circle cx="${c1}" cy="${cy}" r="${r}" fill="${GOLD}"/>`);
      out.push(`<circle cx="${c2}" cy="${cy}" r="${r}" fill="${GOLD}"/>`);
      out.push(`<defs><clipPath id="${id}"><circle cx="${c1}" cy="${cy}" r="${r}"/></clipPath></defs>`);
      out.push(`<circle cx="${c2}" cy="${cy}" r="${r}" fill="#faf4e9" clip-path="url(#${id})"/>`);
    }
    out.push(`<circle cx="${c1}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="1.8"/>`);
    out.push(`<circle cx="${c2}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="1.8"/>`);
    out.push(text(c1 - 17, cy - 12, "A", { size: 14, weight: "bold", anchor: "middle" }));
    out.push(text(c2 + 17, cy - 12, "B", { size: 14, weight: "bold", anchor: "middle" }));
    out.push(text(x + cw - 14, ey + 17, "E", { size: 14, fill: MUTED, anchor: "end" }));
  });
  return svg({ w: W, h: H, title: "并、交、差、补、对称差的文氏图：金色为运算结果", body: out });
}

/* ---------------- 2. 哈斯图 ---------------- */
function hasseSvg() {
  const W = 360;
  const H = 392;
  const nodes = {
    1: [180, 70],
    2: [96, 180],
    3: [264, 180],
    4: [173, 300],
    5: [283, 314],
  };
  const edges = [
    [1, 2],
    [1, 3],
    [2, 4],
    [3, 4],
    [3, 5],
  ];
  const out = [];
  out.push(text(20, 30, "A = {1, 2, 3, 4, 5}", { size: 15, fill: MUTED, weight: "bold" }));
  for (const [a, b] of edges) {
    const [x1, y1] = nodes[a];
    const [x2, y2] = nodes[b];
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`);
  }
  for (const [label, [cx, cy]] of Object.entries(nodes)) {
    out.push(`<circle cx="${cx}" cy="${cy}" r="21" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/>`);
    out.push(text(cx, cy + 7, label, { size: 20, weight: "bold", anchor: "middle" }));
  }
  out.push(text(20, 372, "↑ 向上表示更大；连线只画覆盖关系", { size: 14, fill: MUTED }));
  return svg({ w: W, h: H, title: "偏序集 A={1,2,3,4,5} 的哈斯图", body: out });
}

/* ---------------- 3. Huffman 树 ---------------- */
function huffmanSvg() {
  const W = 360;
  const H = 370;
  const nw = 58;
  const nh = 36;
  const nodes = {
    r: { x: 190, y: 44, label: "100", leaf: false },
    l: { x: 113, y: 140, label: "35", leaf: false },
    rr: { x: 267, y: 140, label: "65", leaf: false },
    fdl: { x: 67, y: 236, label: "15", leaf: false },
    c: { x: 158, y: 236, label: "c·20", leaf: true },
    be: { x: 231, y: 236, label: "30", leaf: false },
    a: { x: 302, y: 236, label: "a·35", leaf: true },
    f: { x: 34, y: 332, label: "f·5", leaf: true },
    d: { x: 100, y: 332, label: "d·10", leaf: true },
    b: { x: 196, y: 332, label: "b·15", leaf: true },
    e: { x: 266, y: 332, label: "e·15", leaf: true },
  };
  const edges = [
    ["r", "l", "0", -11],
    ["r", "rr", "1", 11],
    ["l", "fdl", "0", -11],
    ["l", "c", "1", 11],
    ["rr", "be", "0", -11],
    ["rr", "a", "1", 11],
    ["fdl", "f", "0", -11],
    ["fdl", "d", "1", 11],
    ["be", "b", "0", -11],
    ["be", "e", "1", 11],
  ];
  const out = [];
  for (const [p, ch, bit, dx] of edges) {
    const P = nodes[p];
    const C = nodes[ch];
    const x1 = P.x;
    const y1 = P.y + nh / 2;
    const x2 = C.x;
    const y2 = C.y - nh / 2;
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#486073" stroke-width="2.4"/>`);
    out.push(text((x1 + x2) / 2 + dx * 1.65, (y1 + y2) / 2 + 6, bit, { size: 16, fill: "#963d1a", weight: "bold", anchor: "middle" }));
  }
  for (const n of Object.values(nodes)) {
    out.push(`<rect x="${f(n.x - nw / 2)}" y="${f(n.y - nh / 2)}" width="${nw}" height="${nh}" rx="10" fill="${n.leaf ? "#16645d" : "#26465e"}"/>`);
    out.push(text(n.x, n.y + 6, n.label, { size: 17, fill: "#ffffff", weight: "bold", anchor: "middle" }));
  }
  return svg({ w: W, h: H, title: "Huffman 树：根 100，左边记 0，右边记 1", body: out });
}

/* ---------------- 4. 量词分配与蕴含方向 ---------------- */
function quantifierAssignSvg() {
  const W = 360;
  const H = 390;
  const out = [];
  const row = (y, content, op, tone) => {
    const bg = tone === "eq" ? "#eef2e6" : "#f8ece3";
    const stroke = tone === "eq" ? "#cdd5bd" : "#e4c8b4";
    const opFill = tone === "eq" ? "#3f6b35" : "#a2441f";
    const parts = content.split(op);
    out.push(`<rect x="12" y="${y}" width="336" height="38" rx="8" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`);
    const spans = parts.map((p, i) => (i === 0 ? esc(p) : `<tspan fill="${opFill}">${esc(op)}</tspan>${esc(p)}`)).join("");
    out.push(`<text x="180" y="${y + 25}" font-size="16.5" fill="${INK}" font-weight="bold" text-anchor="middle">${spans}</text>`);
  };
  out.push(`<rect x="12" y="10" width="112" height="26" rx="13" fill="#e9ecdf" stroke="#cdd5bd" stroke-width="1"/>`);
  out.push(text(68, 28, "双向等价 ⇔", { size: 15, fill: "#3f6b35", weight: "bold", anchor: "middle" }));
  row(44, "∀x(A(x)∧B(x)) ⇔ ∀xA(x)∧∀xB(x)", "⇔", "eq");
  row(86, "∃x(A(x)∨B(x)) ⇔ ∃xA(x)∨∃xB(x)", "⇔", "eq");
  row(128, "∃x(A(x)→B(x)) ⇔ ∀xA(x)→∃xB(x)", "⇔", "eq");
  out.push(`<rect x="12" y="180" width="130" height="26" rx="13" fill="#f7e5d9" stroke="#e4c8b4" stroke-width="1"/>`);
  out.push(text(77, 198, "仅单向蕴含 ⇒", { size: 15, fill: "#a2441f", weight: "bold", anchor: "middle" }));
  row(214, "∀xA(x)∨∀xB(x) ⇒ ∀x(A(x)∨B(x))", "⇒", "one");
  row(256, "∃x(A(x)∧B(x)) ⇒ ∃xA(x)∧∃xB(x)", "⇒", "one");
  row(298, "∀x(A(x)→B(x)) ⇒ ∀xA(x)→∀xB(x)", "⇒", "one");
  row(340, "∃x∀yA(x,y) ⇒ ∀y∃xA(x,y)", "⇒", "one");
  return svg({ w: W, h: H, title: "量词分配与顺序蕴含：双向等价与仅单向蕴含对照", body: out });
}

/* ---------------- 5. 量词跨蕴含移出 ---------------- */
function quantifierScopeSvg() {
  const W = 360;
  const H = 306;
  const out = [];
  const row = (y, content) => {
    out.push(`<rect x="12" y="${y}" width="336" height="38" rx="8" fill="${PAPER}" stroke="#d8d0c1" stroke-width="1"/>`);
    const parts = content.split("⇔");
    const spans = `<tspan>${esc(parts[0])}</tspan><tspan fill="#3f6b35">⇔</tspan><tspan>${esc(parts[1])}</tspan>`;
    out.push(`<text x="180" y="${y + 25}" font-size="17" fill="${INK}" font-weight="bold" text-anchor="middle">${spans}</text>`);
  };
  out.push(`<rect x="12" y="10" width="174" height="26" rx="13" fill="#f7e5d9" stroke="#e4c8b4" stroke-width="1"/>`);
  out.push(text(99, 28, "前件移出：量词翻转", { size: 15, fill: "#a2441f", weight: "bold", anchor: "middle" }));
  row(44, "∃xA(x)→B ⇔ ∀x(A(x)→B)");
  row(86, "∀xA(x)→B ⇔ ∃x(A(x)→B)");
  out.push(`<rect x="12" y="136" width="174" height="26" rx="13" fill="#e3efe9" stroke="#b9d3c6" stroke-width="1"/>`);
  out.push(text(99, 154, "后件移出：量词不变", { size: 15, fill: "#1c6656", weight: "bold", anchor: "middle" }));
  row(170, "B→∀xA(x) ⇔ ∀x(B→A(x))");
  row(212, "B→∃xA(x) ⇔ ∃x(B→A(x))");
  out.push(text(180, 278, "前提：B 中不含自由变元 x", { size: 14, fill: MUTED, anchor: "middle" }));
  return svg({ w: W, h: H, title: "量词跨蕴含移出：前件翻转，后件不变", body: out });
}

/* ---------------- 6. EI / UI 顺序 ---------------- */
function eiUiSvg() {
  const W = 360;
  const H = 442;
  const out = [];
  // 正确卡片
  out.push(`<rect x="10" y="10" width="340" height="200" rx="12" fill="#f3f7ec" stroke="#b8c5a2" stroke-width="1.4"/>`);
  out.push(text(24, 38, "✓ 先 EI，再 UI：落到同一个 c", { size: 17, fill: "#3c6b45", weight: "bold" }));
  out.push(text(24, 70, "① ∃x(P(x)∧R(x)) —EI→ P(c)∧R(c)", { size: 16, weight: "bold" }));
  out.push(text(24, 90, "c 必须是首次出现的新常元", { size: 14, fill: MUTED }));
  out.push(text(24, 120, "② 全称前提 —UI→ 都取同一个 c", { size: 16, weight: "bold" }));
  out.push(text(24, 140, "得 P(c)→Q(c) 和 P(c)∧Q(c)∧R(c)→S(c)", { size: 14, fill: MUTED }));
  out.push(text(24, 170, "③ 得 S(c) 与 P(c) —EG→ ∃x(P(x)∧S(x))", { size: 16, weight: "bold" }));
  out.push(text(24, 190, "P(c)、Q(c)、R(c) 汇合，结论成立", { size: 14, fill: MUTED }));
  // 错误卡片
  out.push(`<rect x="10" y="220" width="340" height="212" rx="12" fill="#fbf0e8" stroke="#e0bda7" stroke-width="1.4"/>`);
  out.push(text(24, 248, "✕ 先用 UI，再 EI：常元对不上", { size: 17, fill: "#a2441f", weight: "bold" }));
  out.push(text(24, 280, "① ∀x(P(x)→Q(x)) —UI→ P(c)→Q(c)", { size: 16, weight: "bold" }));
  out.push(text(24, 300, "c 已经在此处出现", { size: 14, fill: MUTED }));
  out.push(text(24, 330, "② ∃x(P(x)∧R(x)) —EI→ P(d)∧R(d)", { size: 16, weight: "bold" }));
  out.push(text(24, 350, "EI 只能用新常元 d ≠ c", { size: 14, fill: MUTED }));
  out.push(text(24, 380, "③ P(d) 与 P(c)→Q(c) 配不上 → 断链", { size: 16, weight: "bold" }));
  out.push(text(24, 400, "补救：对全称前提再 UI(d)", { size: 14, fill: MUTED }));
  return svg({ w: W, h: H, title: "谓词推理：先 EI 后 UI 有效，先用 UI 再 EI 会断链", body: out });
}

function examSchedule() {
  const edges = ["12","13","14","17","23","24","25","27","34","36","37","45","46","56","57"];
  const slots = [[1,6],[2],[3,5],[4,7]];
  const colors = ["#a54135", "#235c87", "#8c5810", "#22634f"];
  const slot = n => slots.findIndex(group => group.includes(Number(n)));
  const points = { 1:[180,56], 2:[287,102], 3:[313,188], 4:[255,263], 5:[105,263], 6:[47,188], 7:[73,102] };
  const body = [text(180, 25, "冲突的课程必须错开", { size: 18, weight: "bold", anchor: "middle" })];
  for (const [a,b] of edges) {
    if (slot(a) === slot(b)) throw Error("Conflicting exams");
    const [x,y] = points[a], [u,v] = points[b];
    const clique = Number(b) <= 4;
    body.push(`<path d="M${x} ${y} L${u} ${v}" stroke="${clique ? INK : "#a89f90"}" stroke-width="${clique ? 3 : 1.8}"/>`);
  }
  for (const [label,[x,y]] of Object.entries(points)) {
    body.push(`<circle cx="${x}" cy="${y}" r="18" fill="${colors[slot(label)]}"/>`);
    body.push(text(x,y+7,label,{size:20,fill:"#fff",weight:"bold",anchor:"middle"}));
  }
  slots.forEach((list,i) => {
    const x = 48 + 88*i;
    body.push(text(x,318,`时段 ${i+1}`,{size:16,anchor:"middle",fill:MUTED}));
    body.push(text(x,350,list.join("、"),{size:20,anchor:"middle",fill:colors[i],weight:"bold"}));
  });
  return svg({ h: 370, title: "七门课的冲突图与四个考试时段", body });
}

const files = {
  "dm23-exams-v2.svg": examSchedule(),
  "dm23-sets-venn-v2.svg": vennSvg(),
  "dm23-sets-hasse-v2.svg": hasseSvg(),
  "dm23-huffman-v2.svg": huffmanSvg(),
  "dm23-logic-quantifier-assign-zh-v2.svg": quantifierAssignSvg(),
  "dm23-logic-quantifier-scope-zh-v2.svg": quantifierScopeSvg(),
  "dm23-logic-ei-ui-flow-zh-v2.svg": eiUiSvg(),
};

for (const [name, content] of Object.entries(files)) {
  await writeFile(new URL(name, OUT), content, "utf8");
  console.log("Wrote", name, content.length, "bytes");
}
