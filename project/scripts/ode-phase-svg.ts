#!/usr/bin/env node
/**
 * Generate bilingual static fallback SVGs for the `ode-phase-field` scene.
 *
 * The trajectory, local vector, direction field, nullclines and equilibria are
 * computed by the same pure integrator (`odetrajectory` / `odeField` /
 * `odeNullclines` / `odeEquilibria`) used by the interactive component, then
 * passed to the repository's `svg_core` / `svg_math_text` renderer.
 *
 * Run from project/:
 *   node --import tsx scripts/ode-phase-svg.ts
 */

import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  formatOdeReadoutWithEnergy,
  getOdePreset,
  odeDefaultState,
  sampleOdeField,
} from "../components/interactive/scenes/ode-phase-model";
import {
  odeEnergy,
  odeEquilibria,
  odeField,
  odeNullclines,
  odeTrajectory,
} from "../components/interactive/scenes/scene-math";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = resolve(SCRIPT_DIR, "..");
const OUT_DIR = resolve(PROJECT_DIR, "public", "images", "ode-phase");

const PYTHON_PROGRAM = String.raw`
import html
import json
import math
import sys
from pathlib import Path

scripts_dir = Path(sys.argv[2])
sys.path.insert(0, str(scripts_dir))
sys.path.insert(0, str(scripts_dir / "math-analysis-diagrams"))

from svg_core import C, Plot2D, SvgCanvas, estimate_text_width, fmt
import svg_math_text as smt

data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
lang = data["lang"]

ACC = "#6d4c14"
BLUE = "#2e658a"
GREEN = "#2f7458"
DANGER = "#9c4a2f"
INK = C["ink"]
MUTED = C["muted"]
CARD = C["card"]
TICK = C["tick"]

def txt(svg, x, y, content, size=20, fill=INK, weight="400", anchor="start", italic=False, halo=None):
    svg.text(x, y, content, size=size, fill=fill, weight=weight, anchor=anchor,
             italic=italic, halo=halo)

def fmt2(v):
    s = f"{v:.2f}"
    if s in ("-0.00", "0.00"):
        return "0.00"
    return s.replace("-", "−")

def fmt1(v):
    s = f"{v:.1f}"
    if s in ("-0.0", "0.0"):
        return "0"
    return s.replace("-", "−")

def has_cjk(text):
    return any("\u4e00" <= ch <= "\u9fff" for ch in text)

def wrap_text(text, size, max_width):
    if "\n" in text:
        out = []
        for part in text.split("\n"):
            out.extend(wrap_text(part, size, max_width))
        return out
    if has_cjk(text):
        lines, cur = [], ""
        closing = "，。；：、）】”’！？"
        for ch in text:
            trial = cur + ch
            if cur and estimate_text_width(trial, size) > max_width and ch not in closing:
                lines.append(cur.rstrip())
                cur = ch.lstrip()
            else:
                cur = trial
        if cur.strip():
            lines.append(cur.rstrip())
        return lines
    words = text.split()
    lines, cur = [], ""
    for word in words:
        trial = (cur + " " + word).strip()
        if cur and estimate_text_width(trial, size) > max_width:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines

def paragraph(svg, x, y, max_width, text, size=20, fill=INK, line_h=27, weight="400", italic=False, halo=None):
    lines = wrap_text(text, size, max_width - 6)
    yy = y
    for line in lines:
        svg.text(x, yy, line, size=size, fill=fill, weight=weight, italic=italic, halo=halo)
        yy += line_h
    return yy

def bullet(svg, x, y, max_width, text, marker="•", size=18.5, fill=INK, line_h=24, gap=7, marker_fill=None):
    indent = size * 0.95
    svg.text(x, y, marker, size=size, fill=marker_fill or ACC, weight="700")
    lines = wrap_text(text, size, max_width - indent - 2)
    yy = y
    for line in lines:
        svg.text(x + indent, yy, line, size=size, fill=fill)
        yy += line_h
    return yy + gap

meta = data["meta"]
x0, y0 = data["x0"], data["y0"]
param = data["param"]
bounds = data["bounds"]
xmin, xmax = bounds["xMin"], bounds["xMax"]
ymin, ymax = bounds["yMin"], bounds["yMax"]
local = data["local"]

if lang == "zh":
    tag = "3B1B 微分方程 · 01 · 相图"
    title = "相图上的一点，如何决定下一刻往哪走？"
    sub1 = f"阻尼摆 μ = {param:.2f}，起点 (θ₀, ω₀) = ({fmt1(x0)}, {fmt1(y0)})"
    sub2 = "方向场、局部箭头与正向 Heun 轨迹（步长 0.04，与交互图同一积分器）"
    card1 = "阻尼摆相平面：起点、局部箭头与正向轨迹"
    card2 = "方向从哪里来？"
    card3 = "轨迹为什么顺时针内旋？"
    start_label = f"起点 ({fmt1(x0)}, {fmt1(y0)})"
    local_label = "局部箭头"
    sink_label = "汇 (0, 0)"
    saddle_pos = "π 鞍点"
    saddle_neg = "−π 鞍点"
    legend = [
        ("— 正向 Heun", ACC),
        ("◎ 起点与箭头", ACC),
        ("● 稳定汇", GREEN),
        ("◆ 鞍点", DANGER),
        ("┄ 零斜线", BLUE),
    ]
    f1 = "θ′ = ω"
    f2 = "ω′ = −μω − sin θ"
    heun = r"x_{n+1} = x_n + \frac{h}{2}(k_1 + k_2)"
    box_lines = [
        f"起点 ({fmt1(x0)}, {fmt1(y0)})，μ = {param:.2f}：",
        f"ω′ ≈ {fmt2(local['vy'])}，绿色局部箭头朝下",
    ]
    bullets = [
        "轨迹处处与该点的方向场箭头相切。",
        "起点先向下进入 ω < 0，随后向左、向上、向右，形成顺时针内旋。",
        "阻尼使能量 E = ½ω² + 1 − cos θ 递减，轨迹收向原点 (0, 0)。",
    ]
    note_title = "读图要点"
    note_bullets = [
        "横轴 θ、纵轴 ω 是状态变量而非时间；相点路径不是摆锤在空间中的运动轨迹。",
        "每点方向由 (θ′, ω′) = (ω, −μω − sin θ) 决定；起点 (2.3, 0) 处箭头朝下。",
        "阻尼使能量递减，正向轨迹顺时针内旋收向原点 (0, 0)；±π 处为鞍点。",
    ]
    desc = "阻尼摆相图：横轴 θ、纵轴 ω，起点 (2.3, 0) 处局部箭头朝下，正向 Heun 轨迹顺时针内旋收向原点 (0, 0)，±π 处为鞍点。"
else:
    tag = "3B1B Differential Equations · 01 · Phase Plane"
    title = "Where does a phase-plane point go next?"
    sub1 = f"Damped pendulum μ = {param:.2f}, start (θ₀, ω₀) = ({fmt1(x0)}, {fmt1(y0)})"
    sub2 = "Direction field, local arrow and forward Heun path (step 0.04; same integrator)"
    card1 = "Damped Pendulum: Start, Arrow & Forward Path"
    card2 = "Reading the field vector"
    card3 = "Why it spirals inward"
    start_label = f"Start ({fmt1(x0)}, {fmt1(y0)})"
    local_label = "Local arrow"
    sink_label = "Sink (0, 0)"
    saddle_pos = "π saddle"
    saddle_neg = "−π saddle"
    legend = [
        ("— Forward Heun", ACC),
        ("◎ Start + arrow", ACC),
        ("● Sink", GREEN),
        ("◆ Saddle", DANGER),
        ("┄ Nullcline", BLUE),
    ]
    f1 = "θ′ = ω"
    f2 = "ω′ = −μω − sin θ"
    heun = r"x_{n+1} = x_n + \frac{h}{2}(k_1 + k_2)"
    box_lines = [
        f"Start ({fmt1(x0)}, {fmt1(y0)}), μ = {param:.2f}:",
        f"ω′ ≈ {fmt2(local['vy'])} → arrow points down",
    ]
    bullets = [
        "Tangent to the field arrows.",
        "Starts down (ω < 0), then turns left, up, right: clockwise.",
        "Damping shrinks the energy:\nE = ½ω² + 1 − cos θ → 0 at (0, 0).",
    ]
    note_title = "How to read this figure"
    note_bullets = [
        "θ and ω are state variables, not time; the phase path is not the bob's motion.",
        "At each point (θ′, ω′) = (ω, −μω − sin θ); at (2.3, 0) the arrow points down.",
        "Damping shrinks energy: the path spirals clockwise into (0, 0); ±π are saddles.",
    ]
    desc = "Damped pendulum phase portrait: axes θ and ω, start (2.3, 0) with a downward local arrow, forward Heun path spiralling clockwise into the origin (0, 0), saddles at ±π."

svg = SvgCanvas(1120, 860)

# ---------- Header ----------
tag_w = estimate_text_width(tag, 20) + 32
svg.rect(36, 20, tag_w, 34, rx=17, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.4)
txt(svg, 36 + tag_w / 2, 43, tag, size=20, fill=C["teal"], weight="700", anchor="middle")
txt(svg, 36, 94, title, size=38, fill=INK, weight="700")
txt(svg, 36, 130, sub1, size=21.5, fill=MUTED)
txt(svg, 36, 156, sub2, size=21.5, fill=MUTED)
svg.line(36, 170, 1084, 170, stroke=C["border"], stroke_width=1.5)

# ---------- Left card: phase plane ----------
lx, ly, lw, lh = 36, 184, 648, 512
svg.card(lx, ly, lw, lh, card1, title_color=C["teal"], num="①")
px, py, pw, ph = 54, 246, 612, 396
plot = Plot2D(
    svg, px, py, pw, ph, xmin, xmax, ymin, ymax,
    xlabel=meta["xLabel"], ylabel=meta["yLabel"],
    xticks=[(-4, "−4"), (-2, "−2"), (2, "2"), (4, "4")],
    yticks=[(-2, "−2"), (2, "2")],
    show_grid=True,
    show_origin=True,
)

# Nullclines (dashed, subtle)
for line in data["nullclines"]["dxZero"]:
    pts = [(plot.sx(x), plot.sy(y)) for x, y in line if ymin - 1 <= y <= ymax + 1]
    if len(pts) >= 2:
        svg.polyline(pts, stroke=BLUE, stroke_width=1.8, dash="6,5", opacity=0.38, clip=plot.clip)
for line in data["nullclines"]["dyZero"]:
    pts = [(plot.sx(x), plot.sy(y)) for x, y in line if ymin - 1 <= y <= ymax + 1]
    if len(pts) >= 2:
        svg.polyline(pts, stroke=C["plum"], stroke_width=1.8, dash="6,5", opacity=0.38, clip=plot.clip)

# Direction field: batched shafts and heads
field = data["field"]
cols, rows = field["cols"], field["rows"]
max_speed = max(field["maxSpeed"], 1e-6)
max_arrow = min(pw / cols, ph / rows) * 0.68
sx_scale = pw / (xmax - xmin)
sy_scale = ph / (ymax - ymin)
shafts = []
heads = []
for x, y, dx, dy, sp in field["samples"]:
    if sp < 1e-7:
        continue
    cxp, cyp = plot.sx(x), plot.sy(y)
    vx_px, vy_px = dx * sx_scale, -dy * sy_scale
    norm = math.hypot(vx_px, vy_px)
    if norm < 1e-9:
        continue
    ux, uy = vx_px / norm, vy_px / norm
    length = max(9.0, min(max_arrow, max_arrow * 0.86 * math.sqrt(sp / max_speed)))
    ax, ay = cxp - ux * length / 2, cyp - uy * length / 2
    bx, by = cxp + ux * length / 2, cyp + uy * length / 2
    h = min(6.2, length * 0.45)
    shafts.append(f"M {fmt(ax)} {fmt(ay)} L {fmt(bx - ux * h * 0.7)} {fmt(by - uy * h * 0.7)}")
    hx, hy = bx - ux * h, by - uy * h
    heads.append(
        f"M {fmt(bx)} {fmt(by)} L {fmt(hx - uy * h * 0.48)} {fmt(hy + ux * h * 0.48)} "
        f"L {fmt(hx + uy * h * 0.48)} {fmt(hy - ux * h * 0.48)} Z"
    )
svg.path(" ".join(shafts), stroke=TICK, stroke_width=1.5, opacity=0.55, clip=plot.clip)
svg.path(" ".join(heads), fill=TICK, stroke="none", opacity=0.55, clip=plot.clip)

# Forward Heun trajectory
traj = [(plot.sx(x), plot.sy(y)) for x, y in data["forward"]]
svg.polyline(traj, stroke=ACC, stroke_width=3.4, clip=plot.clip)
if len(traj) > 12:
    mid = int(len(traj) * 0.58)
    ax, ay = traj[mid - 1]
    bx, by = traj[mid]
    ang = math.atan2(by - ay, bx - ax)
    size = 9.5
    svg.polygon(
        [
            (bx + math.cos(ang) * size, by + math.sin(ang) * size),
            (bx + math.cos(ang + math.pi - 0.52) * size, by + math.sin(ang + math.pi - 0.52) * size),
            (bx + math.cos(ang + math.pi + 0.52) * size, by + math.sin(ang + math.pi + 0.52) * size),
        ],
        fill=ACC, stroke="none", clip=plot.clip,
    )

# Equilibria markers
for eq in data["equilibria"]:
    ex, ey = eq["x"], eq["y"]
    if ex < xmin - 1e-9 or ex > xmax + 1e-9 or ey < ymin - 1e-9 or ey > ymax + 1e-9:
        continue
    epx, epy = plot.sx(ex), plot.sy(ey)
    if eq["kind"] == "saddle":
        svg.polygon(
            [(epx, epy - 7), (epx + 7, epy), (epx, epy + 7), (epx - 7, epy)],
            fill=DANGER, stroke=CARD, stroke_width=1.8, clip=plot.clip,
        )
    elif eq["kind"] == "center":
        svg.circle(epx, epy, 6.0, fill=CARD, stroke=ACC, stroke_width=2.6, clip=plot.clip)
    else:
        svg.circle(epx, epy, 5.8, fill=GREEN, stroke=CARD, stroke_width=1.8, clip=plot.clip)

# Local direction arrow at the initial point
speed = max(local["speed"], 1e-9)
ldx, ldy = local["vx"] / speed * 0.62, local["vy"] / speed * 0.62
svg.arrow(
    plot.sx(x0), plot.sy(y0), plot.sx(x0 + ldx), plot.sy(y0 + ldy),
    color=GREEN, stroke_width=3.6, head_len=13, head_w=5.4, clip=plot.clip,
)

# Start handle ring (drawn above the local arrow)
svg.circle(plot.sx(x0), plot.sy(y0), 8.5, fill=CARD, stroke=ACC, stroke_width=3.2, clip=plot.clip)
svg.circle(plot.sx(x0), plot.sy(y0), 3.0, fill=ACC, stroke="none", clip=plot.clip)

# Plot annotations with halo
plot.label(x0, y0, start_label, dx=-12, dy=-14, size=19, fill=ACC, anchor="end", halo=CARD)
tip_x = plot.sx(x0) + 13
tip_y = plot.sy(y0 + ldy) + 23
svg.text(tip_x, tip_y, local_label, size=19, fill=GREEN, weight="700", halo=CARD)
plot.label(0, 0, sink_label, dx=16, dy=30, size=18.5, fill=GREEN, weight="700", halo=CARD)
plot.label(math.pi, 0, saddle_pos, dx=0, dy=-15, size=18.5, fill=DANGER, weight="700", anchor="middle", halo=CARD)
plot.label(-math.pi, 0, saddle_neg, dx=0, dy=-15, size=18.5, fill=DANGER, weight="700", anchor="middle", halo=CARD)

# Legend inside the left card below the plot
leg_size = 18.5
leg_x = 54
leg_y = 670
cursor = leg_x
for text, color in legend:
    w_text = estimate_text_width(text, leg_size) * 1.22
    if cursor > leg_x and cursor + w_text > 666:
        leg_y += 20
        cursor = leg_x
    txt(svg, cursor, leg_y, text, size=leg_size, fill=color, weight="600")
    cursor += w_text + 20

# ---------- Right card 2: field formula and Heun update ----------
r2x, r2y, r2w, r2h = 708, 184, 376, 256
svg.card(r2x, r2y, r2w, r2h, card2, title_color=C["teal"], num="②")
bx0 = r2x + 22
txt(svg, bx0, 282, f1, size=26, fill=INK, weight="700")
txt(svg, bx0, 312, f2, size=24, fill=INK, weight="700")
svg.text(726, 344, heun, size=20, fill=MUTED, math_font=True, max_width=None)
svg.rect(726, 360, 340, 66, rx=10, fill=C["olive_bg"], stroke=C["olive_bd"], stroke_width=1.4)
txt(svg, 740, 386, box_lines[0], size=19, fill=C["olive"], weight="600")
txt(svg, 740, 410, box_lines[1], size=19, fill=C["olive"], weight="600")

# ---------- Right card 3: why the path bends ----------
r3x, r3y, r3w, r3h = 708, 452, 376, 244
svg.card(r3x, r3y, r3w, r3h, card3, title_color=C["teal"], num="③")
yy = 542
for b in bullets:
    yy = bullet(svg, 728, yy, 340, b, size=18.5, fill=INK, line_h=24, gap=6)

# ---------- Footer: reading points ----------
fy, fh = 710, 136
svg.rect(36, fy, 1048, fh, rx=16, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.6)
svg.rect(52, fy + 16, 7, fh - 32, rx=3.5, fill=C["teal"], stroke="none")
txt(svg, 74, fy + 36, note_title, size=24, fill=C["teal"], weight="700")
for idx, b in enumerate(note_bullets):
    by = fy + 66 + idx * 30
    txt(svg, 74, by, f"• {b}", size=20, fill=INK)

raw = svg.render()
if lang == "en":
    raw = raw.replace('lang="zh-CN"', 'lang="en"', 1)
safe_title = html.escape(title)
safe_desc = html.escape(desc)
raw = raw.replace(">", f"><title>{safe_title}</title><desc>{safe_desc}</desc>", 1)
print(raw)
`;

function roundList(pts: Array<[number, number]>): Array<[number, number]> {
  return pts.map(([x, y]) => [Number(x.toFixed(4)), Number(y.toFixed(4))]);
}

function buildData(lang: "zh" | "en") {
  const presetId = "damped-pendulum" as const;
  const meta = getOdePreset(presetId);
  const state = odeDefaultState(presetId);
  const { x0, y0, param } = state;
  const bounds = meta.bounds;
  const forward = odeTrajectory(presetId, param, x0, y0, meta.dt, meta.maxSteps, bounds);
  const field = sampleOdeField(presetId, param, bounds, 17, 11);
  const nullclines = odeNullclines(presetId, param, bounds);
  const equilibria = odeEquilibria(presetId, param);
  const [vx, vy] = odeField(presetId, x0, y0, param);
  const energy = odeEnergy(presetId, x0, y0, param)?.value ?? null;
  const readout = formatOdeReadoutWithEnergy(presetId, param, x0, y0);
  return {
    lang,
    presetId,
    meta: {
      zh: meta.zh,
      en: meta.en,
      xLabel: meta.xLabel,
      yLabel: meta.yLabel,
      paramZh: meta.paramZh,
      paramEn: meta.paramEn,
    },
    param: Number(param.toFixed(4)),
    x0: Number(x0.toFixed(4)),
    y0: Number(y0.toFixed(4)),
    bounds,
    dt: meta.dt,
    maxSteps: meta.maxSteps,
    backSteps: meta.backSteps,
    forward: roundList(forward),
    field: {
      cols: field.cols,
      rows: field.rows,
      maxSpeed: Number(field.maxSpeed.toFixed(6)),
      samples: field.samples.map((s) => [
        Number(s.x.toFixed(4)),
        Number(s.y.toFixed(4)),
        Number(s.dx.toFixed(4)),
        Number(s.dy.toFixed(4)),
        Number(s.sp.toFixed(4)),
      ]),
    },
    nullclines: {
      dxZero: nullclines.dxZero.map(roundList),
      dyZero: nullclines.dyZero.map(roundList),
    },
    equilibria: equilibria.map((eq) => ({ x: eq.x, y: eq.y, kind: eq.kind })),
    local: {
      vx: Number(vx.toFixed(6)),
      vy: Number(vy.toFixed(6)),
      speed: Number(Math.hypot(vx, vy).toFixed(6)),
    },
    energy: energy === null ? null : Number(energy.toFixed(6)),
    readout,
  };
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), "ode-phase-svg-"));
  try {
    for (const lang of ["zh", "en"] as const) {
      const data = buildData(lang);
      const dataFile = join(tmp, `ode-phase-${lang}.json`);
      writeFileSync(dataFile, JSON.stringify(data), "utf8");
      const svgText = execFileSync("python", ["-X", "utf8", "-", dataFile, SCRIPT_DIR], {
        input: PYTHON_PROGRAM,
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
      });
      const outFile = join(OUT_DIR, `ode-phase-pendulum-${lang}.svg`);
      writeFileSync(outFile, svgText.trimEnd() + "\n", "utf8");
      console.log(`[ode-phase-svg] wrote ${outFile} (${Buffer.byteLength(svgText, "utf8")} bytes)`);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

main();
