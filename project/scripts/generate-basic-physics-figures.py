#!/usr/bin/env python3
"""Generate the dedicated SVG teaching diagrams for the Basic Physics course.

Output: project/public/images/basic-physics/*.svg
All geometry and plotted curves are computed here so labels and data stay consistent.
Run from the repository root:  python project/scripts/generate-basic-physics-figures.py
"""
from __future__ import annotations

import math
import os
import sys
from xml.sax.saxutils import escape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svg_math_text import has_rich_math, render_math_text

W = 1120
FONT = "'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', 'Segoe UI Symbol', Helvetica, Arial, sans-serif"

BG = "#fbf9f5"
INK = "#1b2b45"
MUTED = "#57534c"
LINE = "#d8d0c1"
HAIR = "#e7e1d6"
PANEL = "#fffdf9"
BLUE = "#274c77"
BLUE_BG = "#e4eaf2"
BLUE_ST = "#c9d5e6"
RED = "#9c4a2f"
RED_BG = "#f5e6df"
GREEN = "#475c34"
GREEN_BG = "#e9ecdf"
GOLD = "#7d5a1e"
GOLD_BG = "#f3ead9"
GRAY = "#746e64"
GRAY_BG = "#f2efe9"
PURPLE = "#5b3f73"
PURPLE_BG = "#efe7f3"

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "images", "basic-physics")


def T(x, y, s, size=22, fill=INK, bold=False, anchor="start", italic=False, opacity=1.0):
    raw = str(s)
    if has_rich_math(raw, slash_fractions=True):
        return render_math_text(
            raw,
            x=x,
            y=y,
            size=size,
            fill=fill,
            weight="bold" if bold else None,
            anchor=anchor,
            font_family=FONT,
            italic=italic,
            opacity=opacity,
            slash_fractions=True,
        )
    s = escape(raw)
    w = ' font-weight="bold"' if bold else ""
    it = ' font-style="italic"' if italic else ""
    op = "" if opacity == 1.0 else f' opacity="{opacity}"'
    return (
        f'<text x="{x:.2f}" y="{y:.2f}" font-size="{size}" fill="{fill}"{w}{it} '
        f'text-anchor="{anchor}" font-family="{FONT}"{op}>{s}</text>'
    )


def line(x1, y1, x2, y2, stroke=INK, sw=2.2, dash=None, opacity=1.0, cap="round"):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    op = "" if opacity == 1.0 else f' opacity="{opacity}"'
    return (
        f'<line x1="{x1:.2f}" y1="{y1:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" '
        f'stroke="{stroke}" stroke-width="{sw}" stroke-linecap="{cap}"{d}{op}/>'
    )


def arrow(x1, y1, x2, y2, color=INK, sw=3.2, head=12, dash=None, both=False, opacity=1.0):
    dx, dy = x2 - x1, y2 - y1
    length = math.hypot(dx, dy)
    if length < 1e-6:
        return ""
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    parts = [line(x1, y1, x2 - ux * head * 0.72, y2 - uy * head * 0.72,
                  stroke=color, sw=sw, dash=dash, opacity=opacity)]
    if both:
        parts.append(line(x1 + ux * head * 0.72, y1 + uy * head * 0.72, x1, y1,
                          stroke=color, sw=sw, dash=dash, opacity=opacity))
    hb = head * 0.42
    p1 = (x2, y2)
    p2 = (x2 - ux * head + px * hb, y2 - uy * head + py * hb)
    p3 = (x2 - ux * head - px * hb, y2 - uy * head - py * hb)
    op = "" if opacity == 1.0 else f' opacity="{opacity}"'
    parts.append(
        f'<polygon points="{p1[0]:.2f},{p1[1]:.2f} {p2[0]:.2f},{p2[1]:.2f} {p3[0]:.2f},{p3[1]:.2f}" fill="{color}"{op}/>'
    )
    if both:
        p2b = (x1 + ux * head - px * hb, y1 + uy * head - py * hb)
        p3b = (x1 + ux * head + px * hb, y1 + uy * head + py * hb)
        parts.append(
            f'<polygon points="{x1:.2f},{y1:.2f} {p2b[0]:.2f},{p2b[1]:.2f} {p3b[0]:.2f},{p3b[1]:.2f}" fill="{color}"{op}/>'
        )
    return "".join(parts)


def rect(x, y, w, h, fill=PANEL, stroke=LINE, rx=16, sw=1.8, dash=None, opacity=1.0):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    op = "" if opacity == 1.0 else f' opacity="{opacity}"'
    return (
        f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{rx}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{op}/>'
    )


def circle(cx, cy, r, fill="none", stroke=INK, sw=2.2, dash=None, opacity=1.0):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    op = "" if opacity == 1.0 else f' opacity="{opacity}"'
    return (
        f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{fill}" stroke="{stroke}" '
        f'stroke-width="{sw}"{d}{op}/>'
    )


def path(d, stroke=INK, sw=2.4, fill="none", dash=None, opacity=1.0, join="round", cap="round"):
    da = f' stroke-dasharray="{dash}"' if dash else ""
    op = "" if opacity == 1.0 else f' opacity="{opacity}"'
    return (
        f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" '
        f'stroke-linejoin="{join}" stroke-linecap="{cap}"{da}{op}/>'
    )


def poly(points, fill=INK, stroke="none", sw=1, opacity=1.0, close=True):
    pts = " ".join(f"{x:.2f},{y:.2f}" for x, y in points)
    tag = "polygon" if close else "polyline"
    op = "" if opacity == 1.0 else f' opacity="{opacity}"'
    return f'<{tag} points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{op}/>'


def polyline(points, color=INK, sw=2.6, dash=None, opacity=1.0, close=False):
    d = "M " + " L ".join(f"{x:.2f} {y:.2f}" for x, y in points)
    if close:
        d += " Z"
    return path(d, stroke=color, sw=sw, dash=dash, opacity=opacity)


def arc_pts(cx, cy, r, a1, a2, n=48):
    """Math angles in degrees, CCW positive; SVG y is down."""
    pts = []
    for i in range(n + 1):
        a = math.radians(a1 + (a2 - a1) * i / n)
        pts.append((cx + r * math.cos(a), cy - r * math.sin(a)))
    return pts


def arc_arrow(cx, cy, r, a1, a2, color=INK, sw=3.0, head=11, n=42):
    pts = arc_pts(cx, cy, r, a1, a2, n)
    d = "M " + " L ".join(f"{x:.2f} {y:.2f}" for x, y in pts[:-1])
    res = path(d, stroke=color, sw=sw)
    # arrow head at end, tangent direction
    a = math.radians(a2)
    # derivative with respect to angle (ccw math -> svg): dx/dθ=-r sinθ, dy/dθ=-r cosθ
    sign = 1 if a2 > a1 else -1
    dx = -math.sin(a) * sign
    dy = -math.cos(a) * sign
    x2, y2 = pts[-1]
    ux, uy = dx, dy
    px, py = -uy, ux
    hb = head * 0.42
    p2 = (x2 - ux * head + px * hb, y2 - uy * head + py * hb)
    p3 = (x2 - ux * head - px * hb, y2 - uy * head - py * hb)
    res += f'<polygon points="{x2:.2f},{y2:.2f} {p2[0]:.2f},{p2[1]:.2f} {p3[0]:.2f},{p3[1]:.2f}" fill="{color}"/>'
    return res


def svg_doc(title, subtitle, height, body):
    head = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {height}" width="{W}" height="{height}" '
        f'role="img" lang="zh">'
        f'<rect width="{W}" height="{height}" fill="{BG}"/>'
        + T(36, 66, title, 36, INK, True)
        + T(36, 106, subtitle, 23, MUTED)
        + line(36, 128, 1084, 128, LINE, 1.5)
    )
    return head + body + "</svg>"


def panel(x, y, w, h, title=None, num=None, fill=PANEL, stroke=LINE):
    parts = [rect(x, y, w, h, fill=fill, stroke=stroke, rx=16)]
    if num is not None:
        parts.append(rect(x + 22, y + 14, 42, 32, fill=GOLD_BG, stroke="none", rx=9))
        parts.append(T(x + 43, y + 37, num, 21, GOLD, True, "middle"))
        tx = x + 78
    else:
        tx = x + 24
    if title:
        parts.append(T(tx, y + 38, title, 26, INK, True))
        parts.append(line(x + 20, y + 56, x + w - 20, y + 56, HAIR, 1.4))
    return "".join(parts)


def pill(x, y, w, h, label, fg=INK, bg=GOLD_BG, size=20, stroke="none", bold=True):
    return (
        rect(x, y, w, h, fill=bg, stroke=stroke, rx=h / 2, sw=1.5)
        + T(x + w / 2, y + h / 2 + size * 0.35, label, size, fg, bold, "middle")
    )


def tag(x, y, label, fg=BLUE, bg=BLUE_BG, size=20, pad=12, h=34):
    w = len(label) * size * 0.82 + pad * 2
    return rect(x, y, w, h, fill=bg, stroke="none", rx=9) + T(x + pad, y + h * 0.71, label, size, fg, True)


def save(name, content):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        f.write(content)



def arrow_head(x, y, dx, dy, color=INK, head=12):
    length = math.hypot(dx, dy)
    if length < 1e-6:
        return ""
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    hb = head * 0.42
    p2 = (x - ux * head + px * hb, y - uy * head + py * hb)
    p3 = (x - ux * head - px * hb, y - uy * head - py * hb)
    return f'<polygon points="{x:.2f},{y:.2f} {p2[0]:.2f},{p2[1]:.2f} {p3[0]:.2f},{p3[1]:.2f}" fill="{color}"/>'


def curve_arrow(pts, color=INK, sw=3.0, head=12, dash=None):
    res = polyline(pts, color, sw, dash=dash)
    a1, a2 = (pts[-3], pts[-1]) if len(pts) >= 3 else (pts[0], pts[-1])
    x1, y1 = a1
    x2, y2 = a2
    return res + arrow_head(x2, y2, x2 - x1, y2 - y1, color, head)


def quad_pts(p0, p1, p2, n=48):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
                    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]))
    return out


def doc2(title, subtitle, height, t1, b1, t2, b2, left_w=510, y=148):
    hp = height - y - 42
    # Many figures already put their own panel call at the start of b1 / b2.
    # Only synthesize a panel when the body does not already start with one,
    # otherwise the card, badge, heading and rule are painted twice.
    def has_panel(body, px, width):
        return body.startswith(f'<rect x="{px:.2f}" y="{y:.2f}" width="{width:.2f}"')

    left = b1 if has_panel(b1, 36, left_w) else panel(36, y, left_w, hp, t1, "1") + b1
    right = b2 if has_panel(b2, 574, 510) else panel(574, y, 510, hp, t2, "2") + b2
    return svg_doc(title, subtitle, height, left + right)

FIGURES = []


def fig(name):
    def deco(fn):
        FIGURES.append((name, fn))
        return fn
    return deco


# ---------------------------------------------------------------------------
# 01 Kinematics: Example 1.4 reversal, displacement vs distance
# ---------------------------------------------------------------------------
@fig("01-example-reversal.svg")
def f_01_reversal():
    body = []
    body.append(panel(36, 148, 510, 506, "例 1.4 的位置—时间图像", "1"))
    ox, pw = 100, 372
    base, top = 532, 258
    def X(t): return ox + pw * t
    def Y(x): return base - (x - 6.0) / 0.75 * (base - top)
    # axes
    body.append(arrow(ox - 12, base, ox + pw + 24, base, GRAY, 2.2, 10))
    body.append(arrow(ox, base + 6, ox, top - 34, GRAY, 2.2, 10))
    body.append(T(72, top - 42, "x / m", 20, GRAY, False, "start"))
    body.append(T(ox + pw + 36, base - 12, "t / s", 20, GRAY, False, "end"))
    # ticks
    for t in (0, 0.5, 1.0):
        body.append(line(X(t), base - 5, X(t), base + 5, GRAY, 1.8))
        body.append(T(X(t), base + 27, f"{t:g}", 19, MUTED, False, "middle"))
    body.append(line(ox - 5, Y(6.75), ox + 5, Y(6.75), RED, 1.8))
    body.append(T(ox - 12, Y(6.75) + 6, "6.75", 20, RED, True, "end"))
    body.append(T(ox - 12, base + 6, "6", 20, MUTED, True, "end"))
    # curve x=6+3t-3t^2
    pts = []
    for i in range(121):
        t = i / 120
        pts.append((X(t), Y(6 + 3 * t - 3 * t * t)))
    body.append(polyline(pts, BLUE, 3.4))
    # peak guide
    body.append(line(X(0.5), Y(6.75), X(0.5), base, RED, 1.6, dash="6 5", opacity=0.7))
    # points and labels
    for t in (0, 0.5, 1):
        col = RED if t == 0.5 else BLUE
        body.append(circle(X(t), Y(6 + 3 * t - 3 * t * t), 6, fill="white", stroke=col, sw=2.6))
    body.append(T(X(0.5), Y(6.75) - 38, "t = 0.5 s", 21, RED, True, "middle"))
    body.append(T(X(0.5), Y(6.75) - 14, "x = 6.75 m, v = 0", 20, RED, True, "middle"))
    body.append(T(X(0) + 10, base - 34, "t = 0", 20, BLUE, True, "start"))
    body.append(T(X(0) + 10, base - 10, "x = 6 m", 20, BLUE, True, "start"))
    body.append(T(X(1) - 8, base - 22, "t = 1 s", 20, BLUE, True, "end"))
    body.append(T(X(1) - 8, base - 48, "x = 6 m", 20, BLUE, True, "end"))
    body.append(T(70, 606, "位移只比较首末：Δx = x(1) − x(0) = 0", 21, INK, True))
    body.append(T(70, 634, "曲线中途升到 6.75 m 再折返，路程不为零。", 20, MUTED))

    # right panel: motion on x axis
    body.append(panel(574, 148, 510, 506, "折返点把路程分成两段", "2"))
    ax0, ax1, ay = 626, 1034, 342
    def A(x): return ax0 + (x - 5.9) / (6.9 - 5.9) * (ax1 - ax0)
    body.append(arrow(ax0 - 18, ay, ax1 + 10, ay, GRAY, 2.2, 10))
    body.append(T(ax1 - 4, ay - 48, "x / m", 20, GRAY, False, "end"))
    for x in (6, 6.75):
        body.append(line(A(x), ay - 8, A(x), ay + 8, GRAY, 2.0))
        body.append(T(A(x), ay + 34, f"{x:g}", 21, INK, True, "middle"))
    body.append(circle(A(6.75), ay, 8, RED, "white", 2.4))
    body.append(T(A(6.75), ay - 24, "t = 0.5 s", 20, RED, True, "middle"))
    body.append(circle(A(6), ay, 8, BLUE, "white", 2.4))
    body.append(T(A(6) + 20, ay - 22, "t = 0 与 t = 1 s", 20, BLUE, True, "start"))
    body.append(arrow(A(6.08), ay - 70, A(6.67), ay - 70, RED, 3.0, 12))
    body.append(T((A(6) + A(6.75)) / 2, ay - 84, "0→0.5 s：+0.75 m", 20, RED, True, "middle"))
    body.append(arrow(A(6.67), ay + 68, A(6.08), ay + 68, RED, 3.0, 12))
    body.append(T((A(6) + A(6.75)) / 2, ay + 102, "0.5→1 s：−0.75 m", 20, RED, True, "middle"))
    body.append(rect(604, 474, 450, 78, BLUE_BG, BLUE_ST, 12))
    body.append(T(624, 506, "位移 Δx = 0 m　平均速度 = 0", 22, BLUE, True))
    body.append(T(624, 536, "路程 s = 0.75 + 0.75 = 1.5 m", 22, RED, True))
    body.append(T(604, 592, "v = 3 − 6t，t = 0.5 s 时变号；", 20, INK, True))
    body.append(T(604, 622, "求路程必须先找区间内的转向点。", 20, MUTED))
    return svg_doc(
        "例 1.4：位移为零，为什么路程是 1.5 m？",
        "x = 6 + 3t − 3t²（SI）：v = 3 − 6t 在 t = 0.5 s 变号，位置在 6.75 m 处折返",
        690,
        "".join(body),
    )


# ---------------------------------------------------------------------------
# 03 Rocket: momentum bookkeeping before/after dt
# ---------------------------------------------------------------------------
@fig("03-rocket-momentum.svg")
def f_03_rocket():
    body = []
    body.append(panel(36, 148, 510, 420, "取火箭 + 待喷气体为系统", "1"))
    body.append(T(66, 232, "正方向（火箭前进方向）", 20, MUTED, True))
    body.append(line(70, 244, 512, 244, GRAY, 1.8))
    body.append(arrow(70, 244, 512, 244, GRAY, 2.2, 10))
    # BEFORE row
    body.append(T(66, 292, "喷气前", 24, BLUE, True))
    body.append(rect(190, 260, 170, 60, BLUE_BG, BLUE_ST, 14))
    body.append(T(275, 297, "火箭 M", 24, BLUE, True, "middle"))
    body.append(arrow(374, 290, 466, 290, BLUE, 3.4, 13))
    body.append(T(420, 268, "v", 25, BLUE, True, "middle"))
    body.append(T(190, 344, "质量 M，速度 v", 20, MUTED))
    # AFTER row
    body.append(T(66, 398, "喷出 dm 后", 24, RED, True))
    body.append(rect(200, 406, 150, 58, BLUE_BG, BLUE_ST, 14))
    body.append(T(275, 442, "M − dm", 24, BLUE, True, "middle"))
    body.append(arrow(362, 435, 470, 435, BLUE, 3.4, 13))
    body.append(T(416, 414, "v + dv", 22, BLUE, True, "middle"))
    # ejected gas cloud below-left
    body.append(circle(150, 508, 23, RED_BG, RED, 2.4))
    body.append(circle(124, 522, 16, RED_BG, RED, 2.4))
    body.append(circle(174, 524, 14, RED_BG, RED, 2.4))
    body.append(T(150, 514, "dm", 21, RED, True, "middle"))
    body.append(arrow(120, 508, 66, 508, RED, 3.2, 12))
    body.append(T(196, 502, "气体速度 v + dv − u", 20, RED, True))
    body.append(T(196, 528, "（相对火箭向后 u）", 20, RED))
    body.append(T(196, 554, "系统总质量仍为 M，动量守恒。", 20, MUTED))
    # right panel derivation
    body.append(panel(574, 148, 510, 420, "动量守恒的代数核对", "2"))
    body.append(rect(600, 230, 456, 86, BLUE_BG, BLUE_ST, 12))
    body.append(T(624, 266, "前： (M)·v", 23, BLUE, True))
    body.append(T(624, 298, "后： (M − dm)(v + dv) + dm·(v + dv − u)", 22, INK, True))
    body.append(T(600, 360, "两者相等，展开：", 21, MUTED))
    body.append(T(600, 398, "Mv = Mv + M dv − dm·v + dm·v − u dm", 22, INK))
    body.append(T(600, 440, "dm·dv、dm·v 项相消，得  M dv = u dm", 23, RED, True))
    body.append(T(600, 486, "注意：dm > 0 是喷出质量，火箭质量减少 dM = −dm。", 20, MUTED))
    body.append(T(600, 520, "所以 dv = −u dM/M > 0：火箭被气体反推加速。", 20, MUTED))
    body.append(T(600, 552, "质量比越大，末速度按对数 u ln(Mᵢ/M_f) 增长。", 20, MUTED))
    # bottom note
    body.append(rect(36, 592, 1048, 76, GOLD_BG, "none", 14))
    body.append(T(62, 626, "为什么不是把 M 当常量？", 23, GOLD, True))
    body.append(T(62, 654, "喷气时系统由「剩余火箭」变为「剩余火箭 + 气体」，必须把喷出的 dm 一并纳入系统列动量守恒。", 20, INK))
    return svg_doc(
        "火箭推力的来源：喷出气体的动量变化",
        "取火箭与 dt 内喷出的气体为系统，外力忽略；dm 为喷出的正质量，u 为气体相对火箭向后的速率",
        700,
        "".join(body),
    )


# ---------------------------------------------------------------------------
# 04 Work definition: F, Δr, angle θ, three signs
# ---------------------------------------------------------------------------
@fig("04-work-definition.svg")
def f_04_work():
    body = []
    body.append(panel(36, 148, 510, 462, "恒力的功：只有沿位移的分量做功", "1"))
    body.append(T(66, 234, "垂直分量 F sinθ 与位移垂直：不做功", 20, MUTED, True))
    ox, oy = 166, 424
    L = 250
    theta = math.radians(30)
    fx, fy = ox + L * math.cos(theta), oy - L * math.sin(theta)
    proj_x = ox + L * math.cos(theta) * math.cos(theta)
    # displacement, below baseline
    body.append(arrow(ox, oy + 28, ox + 306, oy + 28, GREEN, 3.2, 13))
    body.append(T(ox + 318, oy + 36, "Δr", 26, GREEN, True))
    # F arrow
    body.append(arrow(ox, oy, fx, fy, RED, 3.8, 15))
    body.append(T(fx + 14, fy + 6, "F", 28, RED, True))
    # projection component along displacement
    body.append(arrow(ox, oy, proj_x, oy, RED, 3.4, 13))
    body.append(T(ox + 164, oy - 14, "F cosθ", 22, RED, True, "middle"))
    # dashed drop from F tip to its projection
    body.append(line(fx, fy, proj_x, oy, GRAY, 1.8, dash="5 4"))
    # perpendicular drop illustrating F sinθ
    body.append(line(ox, oy - L * math.sin(theta), fx, oy - L * math.sin(theta), GRAY, 1.4, dash="3 4", opacity=0.55))
    body.append(arrow(ox, oy, ox, oy - L * math.sin(theta), GRAY, 2.2, 10))
    body.append(T(ox - 12, oy - 70, "F sinθ", 20, MUTED, True, "middle"))
    # angle arc
    body.append(polyline(arc_pts(ox, oy, 72, 0, 30), RED, 2.4))
    body.append(T(ox + 78, oy - 24, "θ", 25, RED, True))
    body.append(T(70, 562, "A = F cosθ · Δr = F∥ Δr", 21, INK, True))
    body.append(T(70, 592, "垂直分量 F sinθ 大小随 θ 变，但不做功。", 20, MUTED))
    # right: three cases
    body.append(panel(574, 148, 510, 462, "三种符号：看 F 与 Δr 的夹角", "2"))
    cases = [
        ("θ < 90°", 50, "正功 A > 0", "推动物体、输入能量", GREEN, GREEN_BG),
        ("θ = 90°", 90, "不做功 A = 0", "支持力、向心力", BLUE, BLUE_BG),
        ("θ > 90°", 130, "负功 A < 0", "摩擦阻力、取走能量", RED, RED_BG),
    ]
    yy = 240
    for ang, deg, title, note, col, bg in cases:
        body.append(rect(600, yy - 34, 456, 94, bg, "none", 12))
        body.append(T(624, yy + 2, ang, 24, col, True))
        body.append(T(760, yy + 2, title, 23, col, True))
        body.append(T(760, yy + 34, note, 20, MUTED))
        body.append(arrow(968, yy + 8, 1030, yy + 8, GRAY, 3.0, 11))
        rad = math.radians(deg)
        body.append(arrow(968, yy + 8, 968 + 54 * math.cos(rad), yy + 8 - 54 * math.sin(rad), col, 3.2, 11))
        yy += 112
    body.append(T(600, 574, "功是标量，正负只表示能量转移方向。", 20, MUTED, True))
    return svg_doc(
        "功的定义：力与位移夹角决定做功的正负",
        "恒力 F 作用下的元功 A = F·Δr = FΔr cosθ；法向分量不做功，只有切向投影改变动能",
        642,
        "".join(body),
    )


# ---------------------------------------------------------------------------
# 04 Conservative path independence vs friction path dependence
# ---------------------------------------------------------------------------
@fig("04-conservative-paths.svg")
def f_04_paths():
    b = []
    a, e = (146, 250), (432, 492)
    b.append(line(120, 250, 120, 540, GRAY, 1.6, dash="5 5"))
    b.append(line(120, 492, 480, 492, GRAY, 1.6, dash="5 5"))
    b.append(arrow(120, 512, 120, 242, GRAY, 2.0, 10, both=True))
    b.append(T(116, 380, "hₐ − h_b", 18, GRAY, True, "end"))
    b.append(T(88, 316, "hₐ", 20, GRAY, True))
    b.append(T(88, 466, "h_b", 20, GRAY, True))
    p1 = quad_pts(a, (270, 345), e)
    p2 = quad_pts(a, (96, 430), e)
    p3 = quad_pts(a, (360, 260), e)
    b.append(curve_arrow(p2, BLUE, 3.0, 12))
    b.append(curve_arrow(p3, GREEN, 3.0, 12))
    b.append(curve_arrow(p1, GOLD, 3.0, 12))
    b.append(circle(*a, 7, fill="white", stroke=INK, sw=2.4))
    b.append(circle(*e, 7, fill="white", stroke=INK, sw=2.4))
    b.append(T(a[0] - 10, a[1] + 8, "a", 24, INK, True, "end"))
    b.append(T(70, 226, "重力：三条路径初末位置相同", 20, INK, True))
    b.append(rect(70, 560, 442, 62, GREEN_BG, "none", 12))
    b.append(T(88, 586, "A_ab = mg(hₐ − h_b)", 23, GREEN, True))
    b.append(T(88, 612, "只由两端高度差决定，与走哪条曲线无关。", 20, MUTED))
    n1 = len(b)
    b.append(T(606, 226, "摩擦力：实际路程越长，负功越多", 20, INK, True))
    a2, e2 = (636, 300), (1018, 440)
    b.append(curve_arrow([a2, e2], BLUE, 3.2, 12))
    b.append(curve_arrow(quad_pts(a2, (820, 252), e2), RED, 3.2, 12))
    b.append(circle(*a2, 7, fill="white", stroke=INK, sw=2.4))
    b.append(circle(*e2, 7, fill="white", stroke=INK, sw=2.4))
    b.append(T(a2[0] - 16, a2[1] + 8, "a", 24, INK, True, "end"))
    b.append(T(e2[0] + 16, e2[1] + 8, "b", 24, INK, True))
    b.append(T(820, 254, "路径 1：L₁", 19, BLUE, True, "middle"))
    b.append(T(820, 584, "路径 2：L₂ > L₁", 20, RED, True, "middle"))
    b.append(rect(606, 604, 450, 64, RED_BG, "none", 12))
    b.append(T(622, 630, "A_f = −μmgL < 0", 22, RED, True))
    b.append(T(622, 656, "往返或绕圈时 L 继续累加，闭合回路 A_f ≠ 0。", 19, MUTED))
    return doc2(
        "保守力与摩擦力：路径是否影响做功",
        "左：重力做功只看始末高度；右：滑动摩擦力做功取决于实际路程（曲线为示意）",
        722,
        "重力做功与路径无关", "".join(b[:n1]),
        "摩擦力做功与路径有关", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# 04 Example 4.1 semicircle and three forces
# ---------------------------------------------------------------------------
@fig("04-semicircle-three-forces.svg")
def f_04_semicircle():
    b = []
    ox, oy = 92, 500
    R = 170
    cx, cy = ox + R, oy
    b.append(line(ox - 16, oy, ox + 2 * R + 36, oy, GRAY, 1.8))
    b.append(line(cx, cy - R - 28, cx, oy + 26, GRAY, 1.4, dash="4 4"))
    b.append(circle(cx, cy, 4, GRAY, GRAY, 1))
    b.append(path(f"M {ox} {oy} A {R} {R} 0 0 1 {ox + 2 * R} {oy}", stroke=INK, sw=3.4))
    phi = 60
    Px = cx + R * math.cos(math.radians(phi))
    Py = cy - R * math.sin(math.radians(phi))
    tvx, tvy = math.sin(math.radians(phi)), math.cos(math.radians(phi))
    b.append(circle(Px, Py, 7, fill="white", stroke=INK, sw=2.6))
    b.append(T(Px + 10, Py - 14, "P", 22, INK, True))
    b.append(arrow(Px, Py, Px + 92 * tvx, Py + 92 * tvy, GREEN, 2.6, 12, dash="7 5"))
    b.append(T(Px + 108 * tvx, Py + 108 * tvy + 6, "v", 23, GREEN, True))
    b.append(arrow(Px - 14 * tvx, Py - 14 * tvy, Px - 104 * tvx, Py - 104 * tvy, RED, 3.2, 13))
    b.append(T(Px - 116 * tvx, Py - 116 * tvy + 4, "F₃", 22, RED, True, "end"))
    dx, dy = ox - Px, oy - Py
    dl = math.hypot(dx, dy)
    b.append(arrow(Px, Py, Px + 96 * dx / dl, Py + 96 * dy / dl, GOLD, 3.2, 13))
    b.append(T(Px + 112 * dx / dl + 2, Py + 112 * dy / dl + 12, "F₂", 22, GOLD, True))
    b.append(arrow(Px, Py, Px + 96, Py, BLUE, 3.2, 13))
    b.append(T(Px + 108, Py + 8, "F₁", 22, BLUE, True))
    b.append(T(ox - 4, oy + 30, "O (0,0)", 20, INK, True, "middle"))
    b.append(T(cx + 10, oy + 30, "C (R,0)", 20, MUTED, True, "start"))
    b.append(T(ox + 2 * R + 16, oy + 32, "(2R,0)", 19, MUTED, True, "start"))
    b.append(T(380, 228, "F₂ 指向坐标原点 O，不是圆心 C", 19, GOLD, True, "middle"))
    b.append(T(66, 592, "v 沿切线；F₃ = −c v 与 v 反向。", 20, MUTED))
    n_left = len(b)
    rows = [
        ("F₁ = a t î", "随时间增大，水平向右", "A₁ = πaR² ÷ v", BLUE, BLUE_BG),
        ("F₂ = −b(xî + yĵ)", "指向 O，是保守有心力", "A₂ = −2bR²", GOLD, GOLD_BG),
        ("F₃ = −c v", "与速度反向的阻力", "A₃ = −c π R v", RED, RED_BG),
    ]
    yy = 222
    for name, desc, res, col, bg in rows:
        b.append(rect(600, yy, 456, 112, bg, "none", 12))
        b.append(T(620, yy + 34, name, 23, col, True))
        b.append(T(620, yy + 64, desc, 20, MUTED))
        b.append(T(620, yy + 94, res, 22, col, True))
        yy += 132
    b.append(T(606, 636, "三种力分别依赖 t、位置 r、速度 v；", 20, INK, True))
    b.append(T(606, 664, "F₂ 的元功为 −½b d(x²+y²)，与路径无关。", 20, MUTED))
    return doc2(
        "例 4.1：沿半圆路径，三种力各做多少功？",
        "质点以匀速率 v 从 (0,0) 沿上半圆顺时针到 (2R,0)；参数 x = R − R cosωt，y = R sinωt",
        722,
        "半圆路径与三个力", "".join(b[:n_left]),
        "分别按时间、位置、速度积分", "".join(b[n_left:]),
    )


# ---------------------------------------------------------------------------
# 04 Example 4.9 / HW04 Q7 spring + constant force + friction
# ---------------------------------------------------------------------------
@fig("04-spring-constant-force.svg")
def f_04_spring():
    b = []
    wall_x, floor_y = 96, 420
    b.append(line(wall_x, 236, wall_x, floor_y, INK, 4))
    for k in range(6):
        y = 246 + k * 30
        b.append(line(wall_x, y, wall_x - 16, y + 14, GRAY, 1.6))
    b.append(line(wall_x, floor_y, 520, floor_y, INK, 2.4))
    for x in range(wall_x + 12, 520, 22):
        b.append(line(x, floor_y, x - 10, floor_y + 12, GRAY, 1.4))
    bx0 = 176
    b.append(rect(bx0, 350, 84, 70, BLUE_BG, BLUE_ST, 10))
    b.append(T(bx0 + 42, 392, "m", 25, BLUE, True, "middle"))
    pts = [(wall_x, 385)]
    sx0, sx1 = wall_x, bx0
    n = 9
    for i in range(1, n):
        xx = sx0 + (sx1 - sx0) * i / n
        yy = 385 + (16 if i % 2 else -16)
        pts.append((xx, yy))
    pts.append((sx1, 385))
    b.append(polyline(pts, BLUE, 2.4))
    b.append(line(bx0 + 42, 436, bx0 + 42, 456, GRAY, 1.8, dash="4 3"))
    b.append(T(bx0 + 42, 476, "x = 0", 20, GRAY, True, "middle"))
    dx = 150
    b.append(rect(bx0 + dx, 350, 84, 70, "none", GRAY, 10, 1.6, dash="6 5"))
    b.append(T(bx0 + dx + 42, 380, "m", 25, GRAY, True, "middle", opacity=0.75))
    b.append(arrow(bx0 + 42, 498, bx0 + dx + 42, 498, GRAY, 1.8, 10, dash="5 4"))
    b.append(T(bx0 + 42 + dx / 2, 526, "x", 23, GRAY, True, "middle"))
    xc = bx0 + dx + 42
    b.append(arrow(xc, 338, xc + 92, 338, GREEN, 3.2, 12))
    b.append(T(xc + 100, 344, "F", 23, GREEN, True))
    b.append(arrow(xc, 304, xc - 78, 304, RED, 3.0, 12))
    b.append(T(xc - 86, 310, "kx", 22, RED, True, "end"))
    b.append(arrow(xc + 16, 270, xc - 78, 270, GOLD, 2.8, 11))
    b.append(T(xc + 24, 276, "μmg", 20, GOLD, True))
    b.append(T(66, 584, "启动条件 F > μ_s mg；滑动阶段摩擦恒为 μmg。", 20, INK, True))
    b.append(T(66, 614, "若物体反向滑动，摩擦力也随之反向。", 20, MUTED))
    n_left = len(b)
    def Y(f): return 392 - f * 1.95
    b.append(arrow(626, Y(0), 1054, Y(0), GRAY, 2.2, 10))
    b.append(arrow(642, 500, 642, 226, GRAY, 2.2, 10))
    b.append(T(1048, Y(0) + 30, "x", 22, GRAY, True, "end"))
    b.append(T(632, 220, "合力", 20, GRAY, True, "start"))
    F0 = 1.0
    def Xp(x1): return 660 + x1 * 150
    def Yp(f): return Y(0) - f * 110
    b.append(poly([(Xp(0), Yp(0)), (Xp(0), Yp(F0)), (Xp(1), Yp(0))], fill=GREEN_BG))
    b.append(poly([(Xp(1), Yp(0)), (Xp(2), Yp(-F0)), (Xp(2), Yp(0))], fill=RED_BG))
    b.append(line(Xp(0), Yp(F0), Xp(1), Yp(0), GREEN, 3.4))
    b.append(line(Xp(1), Yp(0), Xp(2), Yp(-F0), RED, 3.4))
    b.append(line(Xp(1), Yp(0) + 38, Xp(1), Yp(0), GRAY, 1.6, dash="4 4"))
    b.append(line(Xp(2), Yp(0) + 38, Xp(2), Yp(0), GRAY, 1.6, dash="4 4"))
    b.append(line(642, Yp(0), Xp(2), Yp(0), GRAY, 1.6, dash="4 4"))
    b.append(T(Xp(1), Yp(0) + 62, "x₁", 22, INK, True, "middle"))
    b.append(T(Xp(1), Yp(0) + 88, "合力为 0", 18, MUTED, False, "middle"))
    b.append(T(Xp(2), Yp(0) + 62, "2x₁", 22, INK, True, "middle"))
    b.append(T(Xp(2), Yp(0) + 88, "最远点，v = 0", 18, MUTED, False, "middle"))
    b.append(T(Xp(0.5), Yp(0) - 18, "正功", 20, GREEN, True, "middle"))
    b.append(T(Xp(1.48), Yp(0) + 18, "负功", 20, RED, True, "middle"))
    b.append(T(642, 556, "F_net = (F − μmg) − kx", 22, INK, True))
    b.append(T(642, 588, "x₁ = (F − μmg) ÷ k，x_max = 2x₁", 21, INK, True))
    b.append(T(642, 620, "两三角形面积相等：从 0 到 2x₁ 总功为零。", 19, MUTED))
    b.append(T(642, 650, "E_P = ½ k x_max² = 2(F − μmg)² ÷ k", 20, RED, True))
    return doc2(
        "恒力 + 弹簧 + 摩擦：为什么最远点在 2x₁？",
        "物体从 x = 0 由静止向右运动；F − μmg > 0，滑动阶段摩擦力恒向左",
        722,
        "受力与启动条件", "".join(b[:n_left]),
        "合力—位移图：正功与负功面积", "".join(b[n_left:]),
    )


# ---------------------------------------------------------------------------
# 05 Torque and lever arm
# ---------------------------------------------------------------------------
@fig("05-torque-lever-arm.svg")
def f_05_torque():
    b = []
    O = (108, 434)
    P = (424, 434)
    alpha = math.radians(120)
    Fx, Fy = P[0] + 176 * math.cos(alpha), P[1] - 176 * math.sin(alpha)
    ux, uy = math.cos(alpha), -math.sin(alpha)
    t = -((P[0] - O[0]) * ux + (P[1] - O[1]) * uy)
    H = (P[0] + t * ux, P[1] + t * uy)
    b.append(arrow(O[0], O[1], P[0] - 6, P[1], BLUE, 3.4, 13))
    b.append(T((O[0] + P[0]) / 2, O[1] - 16, "r", 25, BLUE, True, "middle"))
    b.append(line(P[0] + 70 * ux, P[1] + 70 * uy, P[0] + 245 * ux, P[1] + 245 * uy, RED, 1.8, dash="7 5"))
    b.append(arrow(P[0], P[1], Fx, Fy, RED, 3.6, 14))
    b.append(T(Fx + 8, Fy - 8, "F", 27, RED, True))
    b.append(arrow(O[0] + 4, O[1] + 4, H[0] + 2, H[1] + 2, GOLD, 3.0, 12))
    b.append(T((O[0] + H[0]) / 2 - 18, (O[1] + H[1]) / 2 - 16, "r⊥ = r sinα", 22, GOLD, True, "middle"))
    oh = math.hypot(O[0] - H[0], O[1] - H[1])
    ph = math.hypot(P[0] - H[0], P[1] - H[1])
    v1 = ((O[0] - H[0]) / oh, (O[1] - H[1]) / oh)
    v2 = ((P[0] - H[0]) / ph, (P[1] - H[1]) / ph)
    sq = [(H[0] + 16 * v1[0], H[1] + 16 * v1[1]),
          (H[0] + 16 * (v1[0] + v2[0]), H[1] + 16 * (v1[1] + v2[1])),
          (H[0] + 16 * v2[0], H[1] + 16 * v2[1])]
    b.append(polyline(sq, GOLD, 1.8))
    b.append(line(P[0] + 4, P[1], P[0] + 76, P[1], GRAY, 1.6, dash="5 4"))
    b.append(polyline(arc_pts(P[0], P[1], 62, 0, 120, 36), RED, 2.4))
    b.append(T(P[0] + 34, P[1] - 46, "α", 24, RED, True))
    Ft_len = 176 * math.sin(alpha)
    Fr_len = 176 * math.cos(alpha)
    b.append(arrow(P[0], P[1], P[0], P[1] - Ft_len, GREEN, 2.8, 12, dash="6 4"))
    b.append(T(P[0] + 12, P[1] - Ft_len + 6, "F_t", 20, GREEN, True))
    b.append(T(P[0] + 12, P[1] - Ft_len + 30, "= F sinα", 18, GREEN, True))
    b.append(arrow(P[0], P[1], P[0] + Fr_len, P[1], PURPLE, 2.6, 11, dash="6 4"))
    b.append(T(P[0] + Fr_len - 6, P[1] + 30, "F_r", 21, PURPLE, True))
    b.append(circle(*O, 7, fill="white", stroke=INK, sw=2.4))
    b.append(circle(*P, 6, fill="white", stroke=INK, sw=2.4))
    b.append(T(O[0] - 16, O[1] + 10, "O", 24, INK, True, "end"))
    b.append(T(P[0] - 2, P[1] + 34, "P", 24, INK, True, "middle"))
    b.append(T(68, 226, "力臂 r⊥ 是 O 到力作用线的垂直距离", 20, INK, True))
    b.append(T(68, 582, "只有切向分量 F_t 对轴产生力矩；", 20, MUTED))
    b.append(T(68, 612, "径向分量 F_r 通过轴，力矩为零。", 20, MUTED))
    n1 = len(b)
    b.append(rect(600, 214, 456, 104, BLUE_BG, BLUE_ST, 12))
    b.append(T(622, 252, "M = r F sinα = F r⊥", 28, BLUE, True))
    b.append(T(622, 290, "大小 = 力 × 力臂；方向沿转轴", 21, MUTED))
    b.append(T(622, 348, "正方向：右手螺旋定则", 23, INK, True))
    cx, cy = 842, 456
    b.append(circle(cx, cy, 92, fill="white", stroke=LINE, sw=2))
    b.append(circle(cx, cy, 10, fill=BLUE, stroke=BLUE, sw=1.4))
    b.append(T(cx, cy + 6, "·", 26, "white", True, "middle"))
    b.append(T(cx + 24, cy - 18, "轴指向读者", 19, BLUE, True))
    b.append(arc_arrow(cx, cy, 72, -25, 205, GREEN, 3.0, 12))
    b.append(T(cx, cy + 132, "逆时针取正", 19, GREEN, True, "middle"))
    b.append(T(606, 612, "若 r = 0，或 F 与 r 平行（sinα = 0），则 M = 0。", 20, MUTED, True))
    b.append(T(606, 642, "对定轴：只取力矩沿轴的投影。", 19, MUTED))
    return doc2(
        "力矩与力臂：为什么只算切向分量？",
        "转动平面内的位矢 r 与外力 F；力臂 r⊥ = r sinα 是从轴到力作用线的垂直距离",
        700,
        "r、F、α 与力臂 r⊥", "".join(b[:n1]),
        "大小、方向与为零条件", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# 05 Example 5.7 center of percussion
# ---------------------------------------------------------------------------
@fig("05-center-of-percussion.svg")
def f_05_percussion():
    b = []
    ox, oy = 150, 272
    L = 255
    b.append(line(ox - 28, oy, ox + 28, oy, INK, 4))
    b.append(circle(ox, oy, 8, fill="white", stroke=INK, sw=2.6))
    b.append(circle(ox, oy, 3.2, fill=INK, stroke=INK, sw=1))
    b.append(T(ox - 36, oy + 8, "O", 24, INK, True, "end"))
    b.append(line(ox, oy, ox, oy + L, INK, 8))
    b.append(T(ox + 18, oy + L + 8, "杆长 l", 21, INK, True))
    py = oy + 2 * L / 3
    b.append(circle(ox, py, 6, fill=RED, stroke=RED, sw=1))
    b.append(T(ox + 20, py + 4, "P：b = ⅔ l", 20, RED, True))
    b.append(arrow(58, py, ox - 14, py, RED, 3.4, 13))
    b.append(T(40, py - 16, "m, v₀", 20, RED, True))
    b.append(line(ox - 48, oy, ox - 48, py, GRAY, 1.6, dash="4 4"))
    b.append(arrow(ox - 48, oy + 1, ox - 48, oy, GRAY, 1.8, 10, both=True))
    b.append(T(ox - 60, (oy + py) / 2 + 6, "b", 22, GRAY, True, "end"))
    b.append(line(ox - 48, py, ox - 48, oy + L, GRAY, 1.6, dash="4 4"))
    b.append(arrow(ox - 48, py + 1, ox - 48, oy + L, GRAY, 1.8, 10, both=True))
    b.append(T(ox - 60, (py + oy + L) / 2 + 6, "l−b", 22, GRAY, True, "end"))
    b.append(arc_arrow(ox, oy, 70, 180, 250, BLUE, 3.0, 11))
    b.append(T(ox + 86, oy + 86, "ω（碰后）", 20, BLUE, True))
    b.append(T(68, 226, "碰撞瞬间对 O 轴角动量守恒", 20, INK, True))
    b.append(T(68, 586, "轴的支持力过 O，力矩为零；", 20, MUTED))
    b.append(T(68, 616, "但轴对杆的水平冲量不一定为零。", 20, MUTED))
    n1 = len(b)
    rows = [
        ("b < ⅔ l（撞击点偏上）", "Δp < 0", "轴对杆的冲量向左：轴要「拉住」杆", BLUE, BLUE_BG),
        ("b = ⅔ l（打击中心）", "Δp = 0", "悬点水平冲量为零，系统水平动量守恒", GREEN, GREEN_BG),
        ("b > ⅔ l（撞击点偏下）", "Δp > 0", "轴对杆的冲量向右：轴要「推」杆", RED, RED_BG),
    ]
    yy = 224
    for title, val, note, col, bg in rows:
        b.append(rect(600, yy, 456, 136, bg, "none", 14))
        b.append(T(622, yy + 36, title, 22, col, True))
        b.append(T(622, yy + 74, val, 24, col, True))
        b.append(T(622, yy + 108, note, 19, MUTED))
        yy += 152
    return doc2(
        "例 5.7：子弹射入悬杆，悬点为何可能「拉」或「推」？",
        "杆竖直悬挂，子弹在距 O 为 b 处水平射入；碰前角动量 mv₀b 守恒",
        722,
        "几何、位移与角动量轴", "".join(b[:n1]),
        "三种 b 值对应的悬点冲量方向", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# 06 SHM energy conversion
# ---------------------------------------------------------------------------
@fig("06-shm-energy.svg")
def f_06_energy():
    b = []
    # left: energy vs x
    gx, gy, gw, gh = 104, 500, 380, 250
    x0, xm = gx + gw / 2, gw / 2
    ymax = 230
    b.append(arrow(gx - 12, gy, gx + gw + 16, gy, GRAY, 2.2, 10))
    b.append(arrow(x0, gy + 10, x0, gy - gh - 14, GRAY, 2.2, 10))
    b.append(T(gx + gw + 22, gy + 6, "x", 21, GRAY, True, "start"))
    b.append(line(gx, gy - ymax, gx + gw, gy - ymax, GOLD, 3.2))
    b.append(T(gx + gw + 4, gy - ymax + 6, "E", 22, GOLD, True))
    pts_k, pts_p = [], []
    for i in range(81):
        frac = -1 + 2 * i / 80
        xpx = x0 + frac * (gw / 2)
        ek = 1 - frac * frac
        ep = frac * frac
        pts_k.append((xpx, gy - ymax * ek))
        pts_p.append((xpx, gy - ymax * ep))
    b.append(polyline(pts_k, GREEN, 3.2))
    b.append(polyline(pts_p, RED, 3.2))
    # markers
    for frac in (-1, 0, 1):
        b.append(line(x0 + frac * xm, gy, x0 + frac * xm, gy + 8, GRAY, 1.8))
        lab = "−A" if frac == -1 else ("+A" if frac == 1 else "O")
        b.append(T(x0 + frac * xm, gy + 30, lab, 20, INK, True, "middle"))
    b.append(line(88, 238, 112, 238, RED, 3.2))
    b.append(T(120, 245, "Eₚ = ½kx²", 20, RED, True))
    b.append(line(300, 238, 324, 238, GREEN, 3.2))
    b.append(T(332, 245, "Eₖ = ½k(A² − x²)", 20, GREEN, True))
    b.append(T(70, 570, "x = ±A：全为势能；x = 0：全为动能。", 20, MUTED, True))
    # right: energy vs time
    n1 = len(b)
    tx, ty, tw, th = 648, 500, 376, 250
    b.append(arrow(tx - 12, ty, tx + tw + 14, ty, GRAY, 2.2, 10))
    b.append(arrow(tx, ty + 10, tx, ty - th - 14, GRAY, 2.2, 10))
    b.append(T(tx + tw + 4, ty - 12, "t", 21, GRAY, True, "middle"))
    b.append(T(tx + 10, ty - th - 22, "能量", 20, GRAY, True))
    b.append(line(tx, ty - ymax, tx + tw, ty - ymax, GOLD, 3.2))
    b.append(T(tx + tw + 4, ty - ymax + 6, "E", 22, GOLD, True))
    ek_t, ep_t = [], []
    for i in range(161):
        u = i / 160
        xpx = tx + tw * u
        s2 = math.sin(math.pi * u) ** 2
        ek_t.append((xpx, ty - ymax * s2))
        ep_t.append((xpx, ty - ymax * (1 - s2)))
    b.append(polyline(ek_t, GREEN, 3.2))
    b.append(polyline(ep_t, RED, 3.2, dash="7 5"))
    b.append(line(tx + tw / 2, ty, tx + tw / 2, ty + 8, GRAY, 1.8))
    b.append(T(tx + tw / 2, ty + 30, "T/2", 20, INK, True, "middle"))
    b.append(T(tx + tw - 6, ty + 30, "T", 20, INK, True, "middle"))
    b.append(T(tx + tw * 0.25, ty - ymax - 12, "Eₖ", 21, GREEN, True, "middle"))
    b.append(T(tx + tw * 0.75, ty - ymax - 12, "Eₚ", 21, RED, True, "middle"))
    b.append(T(606, 570, "Eₖ、Eₚ 互补；一个周期内平均值各为 E ÷ 2。", 20, MUTED, True))
    return doc2(
        "简谐运动的能量：动能与势能此消彼长",
        "弹簧振子取平衡位置为势能零点，总能量 E = ½kA² 守恒",
        700,
        "能量随位移 x 的分布", "".join(b[:n1]),
        "能量随时间 t 的周期变化", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# 06 Rotating vector method: basic
# ---------------------------------------------------------------------------
@fig("06-rotating-vector-basic.svg")
def f_06_phasor():
    b = []
    cx, cy, R = 292, 430, 168
    # axes
    b.append(arrow(cx - R - 28, cy, cx + R + 48, cy, GRAY, 2.0, 10))
    b.append(arrow(cx, cy + R + 16, cx, cy - R - 28, GRAY, 2.0, 10))
    b.append(circle(cx, cy, R, fill="none", stroke=LINE, sw=2))
    b.append(T(cx + R + 50, cy + 28, "x", 22, GRAY, True))
    b.append(T(cx + 14, cy - R - 12, "y", 22, GRAY, True))
    alpha = math.radians(52)
    px, py = cx + R * math.cos(alpha), cy - R * math.sin(alpha)
    b.append(line(cx, cy, px, py, BLUE, 4.0))
    b.append(arrow_head(px, py, px - cx, py - cy, BLUE, 15))
    b.append(T(cx + R * 0.58 * math.cos(alpha) + 6, cy - R * 0.58 * math.sin(alpha) - 12, "A", 26, BLUE, True))
    b.append(line(px, py, px, cy, GRAY, 1.8, dash="6 5"))
    b.append(circle(px, cy, 6, fill=GREEN, stroke=GREEN, sw=1))
    b.append(line(cx, cy, px, cy, GREEN, 3.4))
    b.append(T((cx + px) / 2, cy + 32, "x = A cos(ωt + φ)", 21, GREEN, True, "middle"))
    b.append(polyline(arc_pts(cx, cy, 62, 0, 52, 30), RED, 2.4))
    b.append(T(cx + 80, cy - 20, "α = ωt + φ", 21, RED, True))
    b.append(arc_arrow(cx, cy, R + 26, 118, 148, RED, 2.8, 11))
    b.append(T(cx - 128, cy - R + 12, "ω", 24, RED, True))
    b.append(T(70, 224, "长度 = 振幅 A；夹角 = 相位 α", 20, INK, True))
    b.append(T(70, 634, "端点在 x 轴上的投影位置，就是简谐运动的位移 x。", 20, MUTED, True))
    n1 = len(b)
    rows = [
        ("矢量长度", "振幅 A", BLUE),
        ("转动角速度", "圆频率 ω", RED),
        ("与 x 轴夹角", "相位 ωt + φ", GOLD),
        ("转一圈的时间", "周期 T = 2π ÷ ω", GREEN),
        ("x 轴上的投影", "x = A cos(ωt + φ)", PURPLE),
    ]
    yy = 228
    for k, v, col in rows:
        b.append(rect(604, yy, 448, 66, PANEL, HAIR, 12, 1.5))
        b.append(T(624, yy + 42, k, 21, MUTED, True))
        b.append(T(1032, yy + 42, v, 22, col, True, "end"))
        yy += 78
    b.append(T(606, 642, "旋转矢量把相位差变成夹角，同相/反相一目了然。", 20, MUTED, True))
    return doc2(
        "旋转矢量法：把简谐振动看成匀速圆周运动的投影",
        "矢量 A 以 ω 逆时针匀速转动，端点在 x 轴上的投影作简谐运动 x = A cos(ωt + φ)",
        700,
        "旋转矢量与投影", "".join(b[:n1]),
        "五个对应关系", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# 06 Rotating vector Example 6.5
# ---------------------------------------------------------------------------
@fig("06-rotating-vector-example65.svg")
def f_06_phasor65():
    b = []
    cx, cy, R = 300, 432, 168
    b.append(arrow(cx - R - 26, cy, cx + R + 48, cy, GRAY, 2.0, 10))
    b.append(arrow(cx, cy + R + 18, cx, cy - R - 28, GRAY, 2.0, 10))
    b.append(circle(cx, cy, R, fill="none", stroke=LINE, sw=2))
    b.append(T(cx + R + 50, cy + 28, "x", 22, GRAY, True))
    b.append(T(cx + 14, cy - R - 16, "y", 22, GRAY, True))
    # initial vector at -45 deg
    a0 = math.radians(-45)
    p0 = (cx + R * math.cos(a0), cy - R * math.sin(a0))
    b.append(line(cx, cy, p0[0], p0[1], BLUE, 4.0))
    b.append(arrow_head(p0[0], p0[1], p0[0] - cx, p0[1] - cy, BLUE, 14))
    b.append(T(p0[0] - 10, p0[1] + 24, "初态 φ₀ = −45°", 20, BLUE, True, "end"))
    # +x max vector
    p1 = (cx + R, cy)
    b.append(line(cx, cy, p1[0], p1[1], GREEN, 3.0))
    b.append(arrow_head(p1[0], p1[1], R, 0, GREEN, 12))
    b.append(T(p1[0], cy - 18, "+x 最大 (0°)", 20, GREEN, True, "end"))
    # equilibrium at +90 deg (+y)
    p2 = (cx, cy - R)
    b.append(line(cx, cy, p2[0], p2[1], RED, 3.0))
    b.append(arrow_head(p2[0], p2[1], 0, -R, RED, 12))
    b.append(T(p2[0] + 16, p2[1] + 34, "x = 0 (90°)", 20, RED, True))
    # arcs
    b.append(polyline(arc_pts(cx, cy, 90, -45, 0, 30), GREEN, 3.0))
    b.append(arrow_head(cx + 90 * math.cos(0), cy, 0, -1, GREEN, 11))
    b.append(T(cx + 116, cy + 40, "π/4", 21, GREEN, True))
    b.append(polyline(arc_pts(cx, cy, 108, 0, 90, 36), RED, 3.0))
    b.append(arrow_head(cx, cy - 108, -1, 0, RED, 11))
    b.append(T(cx + 74, cy - 102, "π/2", 21, RED, True))
    # projection marker x0=0.3 when A=0.42 => 0.3/0.42*R = 126
    x0pix = cx + R * (0.3 / 0.42)
    b.append(circle(x0pix, cy, 5, fill=BLUE, stroke=BLUE, sw=1))
    b.append(T(70, 224, "A = 0.42 cm，ω = 10 rad/s；逆时针转动", 20, INK, True))
    b.append(T(70, 634, "先转 π/4，再转 π/2，共 0.236 s 到平衡位置。", 19, MUTED, True))
    n1 = len(b)
    steps = [
        ("① 初态", "φ₀ = −45°，x₀ = 0.3 cm > 0", "位于第四象限，向 +x 运动", BLUE, BLUE_BG),
        ("② 到 +x 最大", "转过 Δφ = π/4", "t₁ = (π/4) ÷ 10 = π/40 ≈ 0.079 s", GREEN, GREEN_BG),
        ("③ 到平衡位置", "从 +x 最大再转 π/2", "总转角 3π/4，t₂ = 3π/40 ≈ 0.236 s", RED, RED_BG),
    ]
    yy = 228
    for title, l1, l2, col, bg in steps:
        b.append(rect(600, yy, 456, 122, bg, "none", 14))
        b.append(T(622, yy + 32, title, 23, col, True))
        b.append(T(622, yy + 68, l1, 20, INK))
        b.append(T(622, yy + 106, l2, 19, MUTED))
        yy += 136
    b.append(T(606, 646, "角度沿逆时针量；第一次过 x = 0 取 90°。", 19, MUTED, True))
    return doc2(
        "例 6.5：用旋转矢量数转角，不必解三角方程",
        "从 φ₀ = −45° 出发，求第一次到达正最大位移和第一次经过平衡位置的时间",
        700,
        "三个关键相位的矢量位置", "".join(b[:n1]),
        "转角 → 时间", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# 07 Wave velocity direction from waveform
# ---------------------------------------------------------------------------
@fig("07-wave-velocity-direction.svg")
def f_07_wavevel():
    b = []
    lam = 336
    def wave_panel(x0, x1, base, direction):
        pts, pts2 = [], []
        A = 76
        k = 2 * math.pi / lam
        shift = 0.085 * lam * (1 if direction == 1 else -1)
        for i in range(201):
            x = x0 + (x1 - x0) * i / 200
            pts.append((x, base - A * math.sin(k * (x - x0))))
            pts2.append((x, base - A * math.sin(k * (x - x0 - shift))))
        return pts, pts2
    for side in (0, 1):
        direction = 1 if side == 0 else -1
        px = 36 if side == 0 else 574
        x0, x1, base = (86, 502, 424) if side == 0 else (624, 1040, 424)
        title = "波沿 +x 传播：上坡向下、下坡向上" if side == 0 else "波沿 −x 传播：上坡向上、下坡向下"
        b.append(panel(px, 148, 510, 510, title, str(side + 1)))
        pts, pts2 = wave_panel(x0, x1, base, direction)
        b.append(line(px + 24, base, px + 484, base, GRAY, 1.6, dash="4 4"))
        b.append(polyline(pts2, GOLD, 2.4, dash="7 5"))
        b.append(polyline(pts, BLUE, 3.4))
        ax0 = x1 - 52 if side == 0 else x1 - 76
        ax1 = x1 - 8 if side == 0 else x1 - 120
        b.append(arrow(ax0, 276, ax1, 276, BLUE, 2.8, 11))
        b.append(T((ax0 + ax1) / 2, 258, "u", 22, BLUE, True, "middle"))
        b.append(T(px + 34, 222, "实线：t 时刻；虚线：t + Δt（整体" + ("右" if side == 0 else "左") + "移）", 19, INK, True))
        for label, frac, updown in [("A", 0.125, "下" if side == 0 else "上"), ("B", 0.375, "上" if side == 0 else "下")]:
            x = x0 + frac * lam
            y = base - 76 * math.sin(2 * math.pi * frac)
            b.append(circle(x, y, 7, fill="white", stroke=INK, sw=2.4))
            b.append(T(x - 12, y - 14, label, 22, INK, True, "end"))
            if updown == "下":
                b.append(arrow(x + 14, y - 8, x + 14, y + 44, RED, 3.2, 12))
                b.append(T(x + 24, y + 46, "v 向下", 19, RED, True))
            else:
                b.append(arrow(x + 14, y + 8, x + 14, y - 44, RED, 3.2, 12))
                b.append(T(x + 24, y - 44, "v 向上", 19, RED, True))
        if side == 0:
            b.append(T(px + 34, 580, "上升段 ∂y/∂x > 0 → ∂y/∂t = −u ∂y/∂x < 0", 19, INK, True))
            b.append(T(px + 34, 612, "口诀：沿传播方向看波形，上坡向下、下坡向上。", 19, MUTED))
        else:
            b.append(T(px + 34, 580, "上升段 ∂y/∂x > 0 → ∂y/∂t = +u ∂y/∂x > 0", 19, INK, True))
            b.append(T(px + 34, 612, "判断方向：把波形沿传播方向平移一小段。", 19, MUTED))
    return svg_doc(
        "波形图上各质点的速度方向怎么判？",
        "实线为 t 时刻波形，虚线为 t + Δt 的波形；质点只上下振动，波形整体以 u 传播",
        700,
        "".join(b),
    )


# ---------------------------------------------------------------------------
# 07 Wave energy of a volume element
# ---------------------------------------------------------------------------
@fig("07-wave-energy-element.svg")
def f_07_waveenergy():
    b = []
    b.append(panel(36, 148, 510, 510, "行波中的体积元：波峰与平衡位置", "1"))
    x0, x1, base, A = 84, 512, 420, 70
    lam = 428 * 0.92
    def Y(x): return base - A * math.sin(2 * math.pi * (x - x0) / lam)
    pts = [(x0 + (x1 - x0) * i / 200, Y(x0 + (x1 - x0) * i / 200)) for i in range(201)]
    b.append(line(68, base, 526, base, GRAY, 1.6, dash="4 4"))
    b.append(polyline(pts, BLUE, 3.4))
    xc = x0 + 0.25 * lam
    xe = x0 + 0.50 * lam
    for xh, col, bg, title in [(xc, RED, RED_BG, "波峰"), (xe, GREEN, GREEN_BG, "平衡位置")]:
        yh = Y(xh)
        b.append(rect(xh - 24, 296, 48, 226, bg, "none", 10, opacity=0.55))
        b.append(line(xh, 292, xh, 526, col, 1.8, dash="5 4"))
        b.append(circle(xh, yh, 8, fill="white", stroke=col, sw=2.4))
        b.append(T(xh, 280, title, 21, col, True, "middle"))
    b.append(T(68, 232, "波形向前传播，质点在平衡位置附近振动", 19, INK, True))
    b.append(T(70, 566, "红线：波峰处无形变、无速度 → 能量为零", 20, RED, True))
    b.append(T(70, 596, "绿线：平衡位置形变最大、速度最大 → 能量最大", 20, GREEN, True))
    b.append(T(70, 626, "与弹簧振子「动能最大时势能为零」正好不同！", 19, MUTED, True))
    b.append(panel(574, 148, 510, 510, "Eₖ 与 Eₚ 同相涨落", "2"))
    gx, gy, gw, gh = 636, 486, 392, 220
    b.append(arrow(gx - 12, gy, gx + gw + 14, gy, GRAY, 2.2, 10))
    b.append(arrow(gx, gy + 10, gx, gy - gh - 22, GRAY, 2.2, 10))
    b.append(T(gx + gw + 4, gy - 10, "t", 21, GRAY, True, "middle"))
    b.append(T(gx + 8, gy - gh - 14, "能量密度", 20, GRAY, True))
    b.append(line(608, 218, 632, 218, GREEN, 3.2))
    b.append(T(640, 224, "Eₖ = Eₚ", 20, GREEN, True))
    b.append(line(806, 218, 830, 218, GOLD, 2.8))
    b.append(T(838, 224, "ΔE = Eₖ + Eₚ", 20, GOLD, True))
    pts1, pts2 = [], []
    for i in range(161):
        u = i / 160
        xpx = gx + gw * u
        s2 = math.sin(2 * math.pi * u) ** 2
        pts1.append((xpx, gy - gh * 0.5 * s2))
        pts2.append((xpx, gy - gh * s2))
    b.append(polyline(pts1, GREEN, 3.2))
    b.append(polyline(pts2, GOLD, 2.8, dash="7 5"))
    b.append(T(gx + gw / 2, gy + 30, "T/2", 19, INK, True, "middle"))
    b.append(T(gx + gw - 4, gy + 30, "T", 19, INK, True, "middle"))
    b.append(T(606, 550, "体积元总能量在 0 与最大值之间周期性变化；", 20, INK, True))
    b.append(T(606, 580, "同相、等值，说明能量随波向前传播而非局域守恒。", 19, MUTED))
    b.append(T(606, 614, "注意：能量变化周期是 T/2（sin²），不是 T。", 20, RED, True))
    return svg_doc(
        "行波的能量：为什么动能和势能同相？",
        "简谐行波中势能取决于形变，质点经过平衡位置时形变和速率都最大",
        720,
        "".join(b),
    )


# ---------------------------------------------------------------------------
# 22 Young double slit with thin film over one slit
# ---------------------------------------------------------------------------
@fig("22-slit-film-shift.svg")
def f_22_film():
    b = []
    sx, sy1, sy2 = 104, 284, 384
    screen_x, cy = 458, 384
    b.append(line(sx, 224, sx, 470, INK, 4))
    b.append(rect(sx - 3, sy1 - 12, 6, 24, fill=BG, stroke=BG, sw=1))
    b.append(rect(sx - 3, sy2 - 12, 6, 24, fill=BG, stroke=BG, sw=1))
    b.append(T(sx - 16, sy1 - 18, "S₁", 21, INK, True, "end"))
    b.append(T(sx - 16, sy2 + 32, "S₂", 21, INK, True, "end"))
    b.append(rect(sx + 8, sy1 - 11, 24, 22, GOLD_BG, GOLD, 8, 2.0))
    b.append(T(sx + 20, sy1 - 22, "膜 t, n", 19, GOLD, True, "middle"))
    b.append(line(screen_x, 224, screen_x, 488, INK, 4))
    b.append(T(screen_x + 12, 242, "屏", 21, INK, True))
    b.append(arrow(sx, 540, screen_x, 540, GRAY, 1.8, 10, both=True))
    b.append(T((sx + screen_x) / 2, 570, "D", 22, GRAY, True, "middle"))
    op_y = cy - 58
    b.append(line(sx, sy1, screen_x, cy, BLUE, 2.2, dash="6 5"))
    b.append(line(sx, sy2, screen_x, cy, RED, 2.2, dash="6 5"))
    b.append(line(sx, sy1, screen_x, op_y, BLUE, 2.0, opacity=0.45))
    b.append(line(sx, sy2, screen_x, op_y, RED, 2.0, opacity=0.45))
    b.append(circle(screen_x, cy, 6, fill=BLUE, stroke=BLUE, sw=1))
    b.append(circle(screen_x, op_y, 6, fill=GOLD, stroke=GOLD, sw=1.4))
    b.append(T(screen_x + 14, cy + 6, "O", 21, BLUE, True))
    b.append(T(screen_x + 14, op_y + 6, "O′", 21, GOLD, True))
    b.append(arrow(screen_x + 63, cy - 2, screen_x + 63, op_y + 2, GOLD, 2.6, 11))
    b.append(T(screen_x + 72, (cy + op_y) / 2 + 6, "上", 19, GOLD, True))
    b.append(T(70, 226, "上缝后放厚 t、折射率 n 的薄膜", 20, INK, True))
    b.append(T(70, 606, "到 O 的几何路程相等，但上支多走 (n−1)t 光程。", 19, MUTED, True))
    b.append(T(70, 636, "光程相等处靠近上缝，零级条纹上移到 O′。", 19, MUTED, True))
    n1 = len(b)
    b.append(panel(574, 148, 510, 510, "屏上条纹整体上移", "2"))
    fx0, fx1 = 620, 1038
    def fringe_row(y, shifted):
        b.append(rect(fx0, y - 46, fx1 - fx0, 92, "#fff", LINE, 8, 1.4))
        for k in range(-5, 6):
            yk = y - k * 20 - (26 if shifted else 0)
            if y - 45 <= yk <= y + 45:
                b.append(line(fx0 + 10, yk, fx1 - 10, yk, RED if k == 0 else GRAY, 7 if k == 0 else 3, opacity=0.85 if k == 0 else 0.45))
        b.append(line((fx0 + fx1) / 2, y - 50, (fx0 + fx1) / 2, y + 50, GRAY, 1.2, dash="4 4"))
    fringe_row(280, False)
    b.append(T(fx0, 218, "未放薄膜：零级在 O", 20, INK, True))
    fringe_row(444, True)
    b.append(T(fx0, 384, "放入薄膜：零级上移到 O′", 20, GOLD, True))
    b.append(circle((fx0 + fx1) / 2, 280, 5, fill=BLUE, stroke=BLUE, sw=1))
    b.append(circle((fx0 + fx1) / 2, 418, 5, fill=GOLD, stroke=GOLD, sw=1.4))
    b.append(arrow(980, 408, 980, 300, GOLD, 2.8, 12))
    b.append(T(994, 356, "Δx", 22, GOLD, True))
    b.append(T(606, 562, "零级条件：r₂ − [r₁ − t + nt] = 0", 21, GOLD, True))
    b.append(T(606, 594, "即上缝光程多 (n−1)t；O 点成为第 k 级亮纹。", 19, MUTED))
    b.append(T(606, 626, "图样上移 Δx = D(n−1)t ÷ d，条纹间距不变。", 19, MUTED))
    return doc2(
        "双缝上缝加薄膜：条纹为什么向上移动？",
        "薄膜只改变一条光路的光程；零级亮纹对应两束光光程相等的位置",
        720,
        "光路与 O、O′", "".join(b[:n1]),
        "屏上干涉图样的整体平移", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# 23 Rayleigh criterion, exact Airy profiles
# ---------------------------------------------------------------------------
def bessel_j1(x):
    s = 0.0
    for k in range(30):
        term = ((-1) ** k) * (x / 2) ** (2 * k + 1) / (math.factorial(k) * math.factorial(k + 1))
        s += term
        if abs(term) < 1e-14:
            break
    return s


def airy(u):
    if abs(u) < 1e-8:
        return 1.0
    val = 2 * bessel_j1(u) / u
    return val * val


@fig("23-rayleigh-criterion.svg")
def f_23_rayleigh():
    b = []
    X0 = 3.83170597  # first zero of J1
    cases = [
        ("能分辨：δθ > θ₁", 1.9, GREEN, GREEN_BG, "两峰之间有深谷"),
        ("恰能分辨：δθ = θ₁", 1.0, GOLD, GOLD_BG, "中心落在另一斑第一暗环"),
        ("不能分辨：δθ < θ₁", 0.62, RED, RED_BG, "重叠成一团，分不清两点"),
    ]
    cw = 326
    for idx, (title, sep_factor, col, bg, note) in enumerate(cases):
        x0 = 48 + idx * 342
        b.append(panel(x0, 148, cw, 510, None, str(idx + 1)))
        b.append(T(x0 + 66, 186, title, 22, col, True))
        gx, gy, gw, gh = x0 + 42, 470, cw - 72, 200
        b.append(arrow(gx - 8, gy, gx + gw + 8, gy, GRAY, 1.8, 9))
        b.append(arrow(gx, gy + 8, gx, gy - gh - 16, GRAY, 1.8, 9))
        b.append(T(gx + gw - 2, gy + 28, "角位置", 18, MUTED, True, "end"))
        b.append(T(gx + 6, gy - gh - 18, "相对光强", 18, MUTED, True))
        center = 0.0
        span = 11.0
        sep = sep_factor * X0
        pts1, pts2, pts_sum = [], [], []
        for i in range(241):
            u = -span + 2 * span * i / 240
            i1 = airy(u + sep / 2)
            i2 = airy(u - sep / 2)
            s = i1 + i2
            xpx = gx + gw * (u + span) / (2 * span)
            pts1.append((xpx, gy - gh * i1))
            pts2.append((xpx, gy - gh * i2))
            pts_sum.append((xpx, gy - gh * s))
        b.append(polyline(pts1, BLUE, 2.0, dash="6 5", opacity=0.75))
        b.append(polyline(pts2, BLUE, 2.0, dash="6 5", opacity=0.75))
        b.append(polyline(pts_sum, col, 3.2))
        # mark centers and separation
        u1 = -sep / 2
        u2 = sep / 2
        x1 = gx + gw * (u1 + span) / (2 * span)
        x2 = gx + gw * (u2 + span) / (2 * span)
        b.append(line(x1, gy - gh - 8, x1, gy + 6, col, 1.6, dash="3 4"))
        b.append(line(x2, gy - gh - 8, x2, gy + 6, col, 1.6, dash="3 4"))
        b.append(arrow(x1, gy - gh - 4, x2, gy - gh - 4, col, 2.2, 9, both=True))
        b.append(T((x1 + x2) / 2, gy - gh - 14, "δθ", 20, col, True, "middle"))
        b.append(T(x0 + 24, 528, note, 18, MUTED, True))
        b.append(T(x0 + 24, 562, "圆孔最小分辨角", 18, INK, True))
        b.append(T(x0 + 24, 594, "δθ₀ = 1.22 λ ÷ D", 21, col, True))
    b.append(T(66, 690, "虚线：两个点源各自的艾里斑光强剖面（按同一尺度）；实线：叠加后的总光强。", 19, MUTED))
    return svg_doc(
        "瑞利判据：两个艾里斑靠多近还能分辨？",
        "圆孔直径 D、波长 λ；第一暗环角半径 θ₁ = 1.22 λ ÷ D，光强按艾里斑公式计算",
        720,
        "".join(b),
    )


# ---------------------------------------------------------------------------
# 23 Single-slit diffraction intensity
# ---------------------------------------------------------------------------
@fig("23-single-slit-intensity.svg")
def f_23_singleslit():
    b = []
    gx, gy, gw, gh = 84, 500, 410, 220
    def XA(a):
        return gx + gw / 2 + (gw / 6.6) * (a / math.pi)
    b.append(arrow(gx - 48, gy, gx + gw + 30, gy, GRAY, 2.2, 10))
    b.append(arrow(gx + gw / 2, gy + 8, gx + gw / 2, gy - gh - 22, GRAY, 2.2, 10))
    b.append(T(gx - 40, 252, "相对光强 I ÷ I₀", 19, GRAY, True, "start"))
    b.append(T(gx + gw + 26, gy + 32, "α", 22, GRAY, True))
    for k in (-3, -2, -1, 1, 2, 3):
        a = k * math.pi
        xpx = XA(a)
        b.append(line(xpx, gy - 4, xpx, gy + 4, GRAY, 1.6))
        lab = {1: "π", 2: "2π", 3: "3π", -1: "−π", -2: "−2π", -3: "−3π"}[k]
        b.append(T(xpx, gy + 30, lab, 18, MUTED, False, "middle"))
    b.append(T(gx + gw / 2, gy + 30, "0", 18, MUTED, False, "middle"))
    pts = []
    for i in range(601):
        a = -3.3 * math.pi + 6.6 * math.pi * i / 600
        val = 1.0 if abs(a) < 1e-8 else (math.sin(a) / a) ** 2
        pts.append((XA(a), gy - gh * val))
    b.append(polyline(pts, BLUE, 3.2))
    for k in (-1, 1, -2, 2):
        b.append(circle(XA(k * math.pi), gy, 4, fill=RED, stroke=RED, sw=1))
    b.append(T(gx + gw / 2, gy - gh - 8, "中央明纹 I = I₀", 19, BLUE, True, "middle"))
    b.append(T(gx + gw / 2 + 46, gy - gh * 0.60, "1.0", 19, BLUE, True))
    b.append(T(70, 574, "暗纹（严格）：a sinθ = ±kλ，对应 α = ±kπ", 19, INK, True))
    b.append(T(70, 604, "中央峰高且宽，旁瓣仅 4.7%、1.6%。", 19, MUTED))
    b.append(T(70, 634, "相邻暗纹间距给出中央明纹角宽度 2λ ÷ a。", 19, MUTED))
    n1 = len(b)
    b.append(rect(600, 216, 456, 112, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 252, "I = I₀ (sinα ÷ α)²", 25, BLUE, True))
    b.append(T(620, 296, "α = π a sinθ ÷ λ", 21, MUTED))
    b.append(T(620, 360, "旁瓣放大（纵轴 0 ~ 0.055）", 21, INK, True))
    zx, zy, zw, zh = 646, 522, 380, 118
    ymaxz = 0.055
    def ZX(a):
        return zx + zw * (a - 1.02) / (4.0 - 1.02)
    b.append(arrow(zx - 8, zy, zx + zw + 10, zy, GRAY, 1.8, 9))
    b.append(arrow(zx - 8, zy + 4, zx - 8, zy - zh - 12, GRAY, 1.8, 9))
    b.append(T(zx - 16, zy - zh - 8, "0.055", 17, MUTED, False, "end"))
    zpts = []
    for i in range(801):
        a = 1.02 + (4.0 - 1.02) * i / 800
        val = min((math.sin(a * math.pi) / (a * math.pi)) ** 2, ymaxz)
        zpts.append((ZX(a), zy - zh * val / ymaxz))
    b.append(polyline(zpts, BLUE, 2.6))
    for a, lab in [(1.0, "π"), (2.0, "2π"), (3.0, "3π"), (4.0, "4π")]:
        b.append(line(ZX(a), zy, ZX(a), zy + 4, GRAY, 1.5))
        b.append(T(ZX(a), zy + 25, lab, 17, MUTED, False, "middle"))
    for ap, label in [(1.4303, "1.43π：4.7%"), (2.4590, "2.46π：1.6%")]:
        xp = ZX(ap)
        yp = zy - zh * min((math.sin(ap * math.pi) / (ap * math.pi)) ** 2, ymaxz) / ymaxz
        b.append(circle(xp, yp, 4, fill=GOLD, stroke=GOLD, sw=1))
        b.append(T(xp, yp - 10, label, 17, GOLD, True, "middle"))
    b.append(T(606, 584, "精确峰位满足 tanα = α：", 19, INK, True))
    b.append(T(606, 612, "±1.43π (4.7%)、±2.46π (1.6%)…", 19, MUTED))
    b.append(T(606, 642, "半波带法给近似峰位，暗纹位置才严格。", 18, MUTED))
    return doc2(
        "单缝衍射光强分布：中央明纹与旁瓣差多少？",
        "相对光强 I ÷ I₀ = (sinα ÷ α)²，α = πa sinθ ÷ λ；暗纹在 α = ±kπ",
        700,
        "光强曲线（全幅）", "".join(b[:n1]),
        "公式与旁瓣放大", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# HW01 Q2: reversal, displacement -3 m vs distance 5 m
# ---------------------------------------------------------------------------
@fig("hw01-x-t-reversal.svg")
def f_hw01_q2():
    b = []
    b.append(panel(36, 148, 510, 510, "x = t² − 4t + 5 的图像", "1"))
    ox, base, top = 98, 520, 282
    def X(t): return ox + 118 * t
    def Y(x): return base - (x / 5.2) * (base - top)
    b.append(arrow(ox - 12, base, ox + 390, base, GRAY, 2.2, 10))
    b.append(arrow(ox, base + 6, ox, top - 44, GRAY, 2.2, 10))
    b.append(T(86, 268, "x / m", 19, GRAY, True, "end"))
    b.append(T(ox + 396, base - 12, "t / s", 19, GRAY, True, "end"))
    for t in (0, 1, 2, 3):
        b.append(line(X(t), base - 4, X(t), base + 4, GRAY, 1.6))
        b.append(T(X(t), base + 26, str(t), 18, MUTED, False, "middle"))
    for xv in (1, 2, 5):
        b.append(line(ox - 4, Y(xv), ox + 4, Y(xv), GRAY, 1.6))
        b.append(T(ox - 10, Y(xv) + 6, str(xv), 18, MUTED, False, "end"))
    pts = [(X(3 * i / 120), Y((3 * i / 120) ** 2 - 4 * (3 * i / 120) + 5)) for i in range(121)]
    b.append(polyline(pts, BLUE, 3.4))
    for t, lab, col, dx, dy, anc in [
        (0, "t=0: x=5 m", BLUE, 10, -12, "start"),
        (2, "t=2 s: x=1 m, v=0", RED, 0, 38, "middle"),
        (3, "t=3 s: x=2 m", GREEN, -10, -14, "end"),
    ]:
        xv = t * t - 4 * t + 5
        b.append(circle(X(t), Y(xv), 6, fill="white", stroke=col, sw=2.6))
        b.append(T(X(t) + dx, Y(xv) + dy, lab, 19, col, True, anc))
    b.append(T(70, 230, "v = 2t − 4：t = 2 s 时速度变号并折返", 20, INK, True))
    b.append(T(70, 600, "位移只看 x(3) − x(0)；路程要加上折返多走的部分。", 19, MUTED, True))
    b.append(T(70, 630, "位移是矢量（带符号），路程是标量且只增不减。", 19, MUTED, True))
    n1 = len(b)
    b.append(panel(574, 148, 510, 510, "在 x 轴上的实际运动", "2"))
    ax0, ax1, ay = 626, 1040, 350
    def AX(xv): return ax0 + (xv - 0.6) / 4.8 * (ax1 - ax0)
    b.append(arrow(ax0 - 16, ay, ax1 + 6, ay, GRAY, 2.2, 10))
    for xv in (1, 2, 5):
        b.append(line(AX(xv), ay - 7, AX(xv), ay + 7, GRAY, 2.0))
        b.append(T(AX(xv), ay + 32, str(xv), 20, INK, True, "middle"))
    b.append(circle(AX(5), ay, 8, BLUE, "white", 2.4))
    b.append(T(AX(5), ay - 26, "t = 0", 20, BLUE, True, "middle"))
    b.append(circle(AX(1), ay, 8, RED, "white", 2.4))
    b.append(T(AX(1), ay - 26, "t = 2", 20, RED, True, "middle"))
    b.append(circle(AX(2), ay, 8, GREEN, "white", 2.4))
    b.append(T(AX(2), ay - 26, "t = 3", 20, GREEN, True, "middle"))
    b.append(arrow(AX(4.9), ay - 72, AX(1.1), ay - 72, RED, 3.0, 12))
    b.append(T((AX(1) + AX(5)) / 2, ay - 88, "第一段路程：5 → 1，共 4 m", 20, RED, True, "middle"))
    b.append(arrow(AX(1.12), ay + 82, AX(1.88), ay + 82, GREEN, 3.0, 12))
    b.append(T((AX(1) + AX(2)) / 2 + 64, ay + 116, "折返：1 → 2，共 1 m", 20, GREEN, True, "middle"))
    b.append(rect(604, 500, 450, 64, BLUE_BG, BLUE_ST, 12))
    b.append(T(624, 526, "位移 Δx = 2 − 5 = −3 m", 23, BLUE, True))
    b.append(T(624, 554, "路程 s = 4 + 1 = 5 m", 23, RED, True))
    b.append(T(604, 604, "答案 D：位移 −3 m，路程 5 m。", 21, INK, True))
    return svg_doc(
        "位移 −3 m、路程 5 m：折返怎样把路程「加长」？",
        "质点沿 x 轴运动 x = t² − 4t + 5（SI）；前三秒内先向 −x 运动，t = 2 s 后折返",
        700,
        "".join(b),
    )

# ---------------------------------------------------------------------------
# HW01 Q5: relative wind vector triangles
# ---------------------------------------------------------------------------
@fig("hw01-relative-wind.svg")
def f_hw01_q5():
    b = []
    for side, vp in [(0, 4), (1, 8)]:
        px = 36 if side == 0 else 574
        b.append(panel(px, 148, 510, 510, f"人以 {vp} km/h 向东走", str(side + 1)))
        ox, oy, sc = px + 108, 336, 18
        b.append(arrow(ox - 50, oy, ox + 220, oy, GRAY, 1.8, 9))
        b.append(arrow(ox, oy + 154, ox, oy - 96, GRAY, 1.8, 9))
        b.append(T(ox + 224, oy - 10, "东", 18, GRAY, True, "end"))
        b.append(T(ox - 10, oy - 98, "北", 18, GRAY, True, "end"))
        tx = ox + vp * sc
        b.append(arrow(ox, oy, tx, oy, GREEN, 3.2, 12))
        b.append(T((ox + tx) / 2, oy - 12, f"v人 = ({vp}, 0)", 19, GREEN, True, "middle"))
        ex, ey = ox + 4 * sc, oy + 4 * sc
        b.append(arrow(tx, oy, ex, ey, RED, 3.2, 12))
        if side == 0:
            b.append(T(tx + 14, oy + 32, "感觉风 (0, −4)", 19, RED, True))
            b.append(T(tx + 14, oy + 56, "从正北吹来", 18, MUTED, True))
        else:
            b.append(T(tx + 18, oy + 42, "感觉风 (−4, −4)", 19, RED, True))
            b.append(T(tx + 18, oy + 66, "从东北吹来", 18, MUTED, True))
        b.append(arrow(ox, oy, ex, ey, BLUE, 3.4, 13))
        b.append(T(ex + 16, ey + 30, "实际风 W = (4, −4)", 19, BLUE, True))
        b.append(T(ex + 16, ey + 54, "从西北方吹来", 18, MUTED, True))
    b.append(rect(604, 506, 448, 62, BLUE_BG, BLUE_ST, 12))
    b.append(T(622, 532, "v风地 = v风人 + v人地", 22, BLUE, True))
    b.append(T(622, 556, "x：Wₓ − 4 = 0；第二次 Wₓ − 8 = W_y", 18, MUTED))
    b.append(T(604, 612, "W = (4, −4)，|W| = 4√2 km/h，来自西北。", 21, INK, True))
    b.append(T(604, 642, "两次观察共用同一个实际风速矢量 W。", 19, MUTED))
    return svg_doc(
        "相对风速：两次观察如何锁定同一个实际风矢量？",
        "取东为 x 正向、北为 y 正向；人感觉到的风是风相对人的速度 v风地 − v人地",
        700,
        "".join(b),
    )

# ---------------------------------------------------------------------------
# HW01 Q6: oblique projectile at P, curvature radius
# ---------------------------------------------------------------------------
@fig("hw01-projectile-P.svg")
def f_hw01_q6():
    b = []
    b.append(panel(36, 148, 510, 510, "P 点的加速度分解", "1"))
    ox, oy = 100, 560
    def PX(u): return ox + 320 * u
    def PY(u): return oy - 900 * (u - u * u)
    pts = [(PX(i / 100), PY(i / 100)) for i in range(101)]
    b.append(line(70, 560, 530, 560, GRAY, 1.4, dash="4 4"))
    b.append(polyline(pts, BLUE, 3.2))
    u = 0.397
    px, py = PX(u), PY(u)
    dx, dy = 320, -900 * (1 - 2 * u)
    dl = math.hypot(dx, dy)
    ux, uy = dx / dl, dy / dl
    nx, ny = -uy, ux
    if ny < 0:
        nx, ny = -nx, -ny
    b.append(circle(px, py, 7, fill="white", stroke=INK, sw=2.6))
    b.append(T(px - 12, py - 12, "P", 24, INK, True, "end"))
    # tangent dashed and velocity
    b.append(line(px - 90 * ux, py - 90 * uy, px + 150 * ux, py + 150 * uy, GREEN, 1.4, dash="5 4", opacity=0.55))
    b.append(arrow(px, py, px + 110 * ux, py + 110 * uy, GREEN, 3.2, 13))
    b.append(T(px + 118 * ux, py + 118 * uy - 4, "v", 24, GREEN, True))
    b.append(T(px - 92 * ux - 4, py - 92 * uy - 10, "切线", 18, GREEN, True, "end"))
    # gravity
    b.append(arrow(px, py, px, py + 126, RED, 3.6, 14))
    b.append(T(px - 12, py + 128, "mg（g 向下）", 19, RED, True, "end"))
    # tangential component opposite v (down-left)
    b.append(arrow(px, py, px - 68 * ux, py - 68 * uy, GOLD, 3.0, 12, dash="6 4"))
    b.append(T(px - 70 * ux - 2, py - 78 * uy + 34, "切向：g sin30°", 17, GOLD, True, "end"))
    # normal component along n
    b.append(arrow(px, py, px + 108 * nx, py + 108 * ny, PURPLE, 3.0, 12, dash="6 4"))
    b.append(T(px + 116 * nx + 2, py + 116 * ny + 8, "法向：g cos30°", 18, PURPLE, True))
    # curvature center and radius
    ccx, ccy = px + 150 * nx, py + 150 * ny
    b.append(line(px, py, ccx, ccy, GRAY, 1.4, dash="4 4"))
    b.append(circle(ccx, ccy, 4, fill=GRAY, stroke=GRAY, sw=1))
    b.append(T(ccx + 8, ccy + 36, "曲率中心", 18, GRAY, True))
    b.append(T(px + 18 * nx + 8, py + 36 * ny, "ρ", 20, GRAY, True))
    # right angle mark
    b.append(polyline([(px + 24 * ux, py + 24 * uy), (px + 24 * ux + 24 * nx, py + 24 * uy + 24 * ny), (px + 24 * nx, py + 24 * ny)], GRAY, 1.6))
    b.append(T(70, 226, "抛物线轨迹；P 点速度 v 与水平成 30°", 19, INK, True))
    b.append(T(70, 626, "将重力加速度 g 分解到切向和法向。", 19, MUTED, True))
    n1 = len(b)
    b.append(rect(600, 216, 456, 104, RED_BG, "none", 12))
    b.append(T(622, 252, "只受重力：a = g 竖直向下", 23, RED, True))
    b.append(T(622, 286, "g 分解为沿切线 a_t 与沿法线 a_n", 20, MUTED))
    b.append(rect(600, 340, 456, 176, BLUE_BG, BLUE_ST, 12))
    b.append(T(622, 380, "切向：a_t = −g sin30° = −g ÷ 2", 23, BLUE, True))
    b.append(T(622, 416, "负号表示与运动方向相反（减速）", 19, MUTED))
    b.append(T(622, 458, "法向：a_n = g cos30° = √3g ÷ 2", 23, PURPLE, True))
    b.append(T(622, 494, "指向轨迹凹侧，负责改变速度方向", 19, MUTED))
    b.append(T(604, 570, "ρ = v² ÷ a_n = 2v² ÷ (√3 g)", 24, INK, True))
    b.append(T(604, 610, "速率在 P 点逐渐减小，所以 a_t 与 v 反向。", 20, MUTED))
    b.append(T(604, 642, "若误把 g 全当切向，会漏掉曲率对应的法向分量。", 19, MUTED))
    return doc2(
        "斜抛轨迹上一点：切向加速度与曲率半径",
        "P 点速度大小为 v、方向与水平成 30°；加速度竖直向下，大小为 g",
        700,
        "轨迹、切线与法线", "".join(b[:n1]),
        "把 g 投影到切向和法向", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW01 Q14: airplane circular dive
# ---------------------------------------------------------------------------
@fig("hw01-plane-dive.svg")
def f_hw01_q14():
    b = []
    b.append(panel(36, 148, 510, 510, "圆弧俯冲的几何与加速度分量", "1"))
    cx, cy, R = 238, 508, 175
    b.append(circle(cx, cy, 4, fill=GRAY, stroke=GRAY, sw=1))
    b.append(T(cx, cy + 28, "圆心", 18, GRAY, True, "middle"))
    A_th, B_th = 90, 42
    Ax, Ay = cx + R * math.cos(math.radians(A_th)), cy - R * math.sin(math.radians(A_th))
    Bx, By = cx + R * math.cos(math.radians(B_th)), cy - R * math.sin(math.radians(B_th))
    arc = [(cx + R * math.cos(math.radians(A_th - (A_th - B_th) * i / 60)),
            cy - R * math.sin(math.radians(A_th - (A_th - B_th) * i / 60))) for i in range(61)]
    # dashed radii for clarity
    b.append(line(cx, cy, Ax, Ay, GRAY, 1.2, dash="4 4", opacity=0.7))
    b.append(line(cx, cy, Bx, By, PURPLE, 1.4, dash="5 4", opacity=0.6))
    b.append(curve_arrow(arc, BLUE, 3.4, 13))
    b.append(circle(Ax, Ay, 6, fill="white", stroke=BLUE, sw=2.4))
    b.append(T(Ax - 14, Ay + 6, "A", 23, BLUE, True, "end"))
    b.append(circle(Bx, By, 6, fill="white", stroke=RED, sw=2.4))
    b.append(T(Bx + 10, By - 8, "B", 23, RED, True))
    b.append(arrow(Ax, Ay, Ax + 76, Ay, BLUE, 3.0, 12))
    b.append(T(Ax + 82, Ay + 6, "v_A 水平", 18, BLUE, True))
    th = math.radians(B_th)
    tvx, tvy = math.sin(th), math.cos(th)
    nvx, nvy = (cx - Bx) / R, (cy - By) / R
    b.append(arrow(Bx, By, Bx + 72 * tvx, By + 72 * tvy, RED, 3.0, 12))
    b.append(T(Bx + 76 * tvx + 6, By + 76 * tvy + 18, "v_B", 19, RED, True))
    b.append(arrow(Bx, By, Bx + 86 * tvx, By + 86 * tvy, GOLD, 2.8, 11, dash="6 4"))
    b.append(T(Bx + 76 * tvx + 20, By + 86 * tvy + 40, "a_t（加速）", 17, GOLD, True))
    b.append(arrow(Bx, By, Bx + 94 * nvx, By + 94 * nvy, PURPLE, 3.0, 12))
    b.append(T(Bx + 98 * nvx - 18, By + 98 * nvy + 30, "a_n（指向圆心）", 17, PURPLE, True))
    # right angle at B between tangent and radius
    b.append(polyline([(Bx + 20 * tvx, By + 20 * tvy), (Bx + 20 * tvx + 20 * nvx, By + 20 * tvy + 20 * nvy), (Bx + 20 * nvx, By + 20 * nvy)], GRAY, 1.4))
    b.append(T(70, 226, "半径 r = 3.5 km；A → B 为顺时针圆弧", 20, INK, True))
    b.append(T(70, 626, "切向 a_t 沿速度方向；法向 a_n 指向圆心。", 19, MUTED, True))
    n1 = len(b)
    b.append(rect(600, 214, 456, 118, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 250, "v_A = 1940 km/h ≈ 539 m/s", 22, BLUE, True))
    b.append(T(620, 282, "v_B = 2192 km/h ≈ 609 m/s", 22, RED, True))
    b.append(T(620, 312, "Δt = 3 s，r = 3.5 × 10³ m", 20, MUTED))
    b.append(rect(600, 352, 456, 142, GREEN_BG, "none", 12))
    b.append(T(620, 388, "a_t = (v_B − v_A) ÷ Δt ≈ 23.3 m/s²", 21, GREEN, True))
    b.append(T(620, 424, "a_n = v_B² ÷ r ≈ 106 m/s²", 21, PURPLE, True))
    b.append(T(620, 462, "a = √(a_n² + a_t²) ≈ 109 m/s²", 22, INK, True))
    b.append(T(606, 538, "与法向夹角 β：tanβ = a_t ÷ a_n ≈ 0.22", 20, INK, True))
    b.append(T(606, 572, "β ≈ 12.4°，总加速度偏向速度一侧。", 20, MUTED))
    b.append(rect(600, 602, 456, 68, GOLD_BG, "none", 12))
    b.append(T(620, 630, "s = v_A t + ½ a_t t² ≈ 1722 m ≈ 1.72 km", 20, GOLD, True))
    b.append(T(620, 656, "也等于 rΔθ，Δθ = s ÷ r ≈ 0.49 rad。", 19, MUTED))
    return doc2(
        "飞机圆弧俯冲：法向加速度为何远大于切向？",
        "A 点速度水平、B 点速度沿切线；匀变速率圆周运动，切向加速度大小恒定",
        700,
        "圆弧轨迹与 B 点加速度", "".join(b[:n1]),
        "数值核对与方向", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW01 Q15: river crossing with linear flow profile
# ---------------------------------------------------------------------------
@fig("hw01-river-crossing.svg")
def f_hw01_q15():
    b = []
    b.append(panel(36, 148, 1048, 540, "河水流速随离岸距离线性变化：前半程轨迹是抛物线", "1"))
    x0, y_bank, y_far, d = 120, 520, 250, 270
    # water shading
    b.append(rect(70, y_far, 560, y_bank - y_far, fill=BLUE_BG, stroke="none", rx=10, opacity=0.55))
    for y in (y_far, y_bank):
        b.append(line(60, y, 650, y, INK, 3.2))
    b.append(T(58, y_far - 14, "对岸", 20, INK, True))
    b.append(T(58, y_bank + 28, "出发岸", 20, INK, True))
    # y axis arrow upward
    b.append(arrow(x0, y_bank + 6, x0, y_far - 24, GRAY, 2.0, 10))
    b.append(T(x0 - 12, y_far - 26, "y", 22, GRAY, True, "end"))
    b.append(arrow(x0 - 12, y_bank + 30, x0 + 260, y_bank + 30, GRAY, 2.0, 10))
    b.append(T(x0 + 266, y_bank + 36, "x", 22, GRAY, True))
    # width d
    b.append(arrow(640, y_bank, 640, y_far, GRAY, 1.8, 10, both=True))
    b.append(T(652, (y_bank + y_far) / 2 + 6, "d", 22, GRAY, True))
    # center line
    ymid = (y_bank + y_far) / 2
    b.append(line(60, ymid, 650, ymid, GRAY, 1.4, dash="6 5"))
    b.append(T(634, ymid - 10, "河心", 18, MUTED, True, "end"))
    # trajectory: x start 120; drift total 150 px, center drift 75
    drift = 150
    def X(eta):  # eta from near bank 0..1
        if eta <= 0.5:
            return x0 + drift * (eta ** 2)
        return x0 + drift * (0.5 - 0.5 * ((1 - eta) / 0.5) ** 2 + 0.25)
    def Yy(eta): return y_bank - eta * d
    pts = [(X(i / 200), Yy(i / 200)) for i in range(201)]
    b.append(curve_arrow(pts, RED, 3.4, 13))
    xc, yc = X(0.5), Yy(0.5)
    b.append(circle(xc, yc, 6, fill="white", stroke=RED, sw=2.4))
    b.append(T(xc + 14, yc + 52, "河心 (v₀d ÷ 4u)", 18, RED, True))
    b.append(T(305, y_far + 38, "对岸 x = v₀d ÷ 2u", 18, RED, True))
    # boat velocity and flow arrows
    b.append(arrow(x0 + 32, y_bank - 8, x0 + 32, y_bank - 72, GREEN, 3.0, 12))
    b.append(T(x0 + 42, y_bank - 54, "u（垂直河岸）", 19, GREEN, True))
    b.append(arrow(x0 + 8, y_bank - 12, x0 + 66, y_bank - 12, BLUE, 2.8, 11))
    b.append(T(x0 + 74, y_bank - 4, "v_w（随 y 增大）", 19, BLUE, True))
    # flow profile at right side
    px, py0, py1 = 860, y_bank, y_far
    b.append(line(px, y_bank + 12, px, y_far - 24, GRAY, 2.0))
    b.append(T(px, y_far - 34, "流速剖面 v_w(y)", 20, INK, True, "middle"))
    b.append(T(px - 12, y_bank + 24, "0", 18, MUTED, False, "end"))
    b.append(T(px + 22, y_bank + 24, "近岸", 18, MUTED, True))
    for eta in [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0]:
        y = y_bank - eta * d
        vw = 2 * eta if eta <= 0.5 else 2 * (1 - eta)
        b.append(arrow(px, y, px + vw * 160, y, BLUE, 2.6, 10))
    b.append(T(px + 146, ymid - 14, "v₀（河心最大）", 19, BLUE, True, "middle"))
    # formula box
    b.append(rect(700, 550, 378, 130, GOLD_BG, "none", 14))
    b.append(T(718, 581, "半程：v_w = 2v₀y ÷ d", 21, GOLD, True))
    b.append(T(718, 619, "dx ÷ dy = v_w ÷ u", 21, INK, True))
    b.append(T(718, 661, "x = v₀ y² ÷ (ud)（抛物线）", 21, RED, True))
    b.append(T(70, 606, "过河心后流速对称减小，轨迹反向弯曲；到对岸总漂移为河心处的 2 倍。", 20, MUTED, True))
    b.append(T(70, 642, "船速 u 始终垂直河岸；水流只造成横向 x 方向漂移。", 20, MUTED, True))
    return svg_doc(
        "渡河问题：流速沿河宽变化时，轨迹为什么是两段抛物线？",
        "河宽 d，流速在两岸为 0、河心为 v₀，且随离岸距离线性增大；船对水速度 u 垂直于河岸",
        720,
        "".join(b),
    )


# ---------------------------------------------------------------------------
# HW03 Q3: sand on moving conveyor belt
# ---------------------------------------------------------------------------
@fig("hw03-sand-conveyor.svg")
def f_hw03_q3():
    b = []
    b.append(panel(36, 148, 510, 510, "沙子落到运动的传送带上", "1"))
    b.append(rect(78, 430, 420, 34, BLUE_BG, BLUE_ST, 12))
    b.append(arrow(150, 412, 320, 412, GREEN, 3.0, 12))
    b.append(T(322, 406, "带速 3 m/s", 20, GREEN, True))
    b.append(line(250, 286, 250, 430, GRAY, 1.6, dash="5 5"))
    b.append(circle(250, 286, 8, fill=RED, stroke=RED, sw=1.5))
    b.append(T(236, 276, "沙子", 20, RED, True, "end"))
    b.append(arrow(274, 300, 274, 402, RED, 3.0, 12))
    b.append(T(288, 356, "|v_y| = √(2gh) = 4 m/s", 20, RED, True))
    b.append(T(70, 226, "h = 0.8 m；落在带上后水平速度变为 3 m/s", 19, INK, True))
    b.append(T(72, 512, "竖直速度 4 m/s → 0；水平速度 0 → 3 m/s。", 20, MUTED, True))
    b.append(T(72, 542, "传送带对沙子的平均作用力提供这个速度变化。", 19, MUTED, True))
    n1 = len(b)
    b.append(panel(574, 148, 510, 510, "速度变化矢量：Δv = (3, 4)", "2"))
    ox, oy, sc = 704, 384, 30
    b.append(arrow(ox - 40, oy, ox + 280, oy, GRAY, 1.8, 9))
    b.append(arrow(ox, oy + 150, ox, oy - 108, GRAY, 1.8, 9))
    b.append(T(ox + 280, oy - 14, "右", 18, GRAY, True, "end"))
    b.append(T(ox - 12, oy - 108, "上", 18, GRAY, True, "end"))
    b.append(arrow(ox, oy, ox, oy + 4 * sc, RED, 3.0, 12))
    b.append(T(ox - 12, oy + 4 * sc - 30, "v前 = (0, −4)", 19, RED, True, "end"))
    b.append(arrow(ox, oy, ox + 3 * sc, oy, GREEN, 3.0, 12))
    b.append(T(ox + 2 * sc, oy - 18, "v后 = (3, 0)", 19, GREEN, True, "middle"))
    b.append(arrow(ox, oy + 4 * sc, ox + 3 * sc, oy, BLUE, 3.6, 14))
    b.append(T(ox + 3 * sc + 12, oy + 4 * sc + 36, "Δv = (3, 4)", 21, BLUE, True))
    b.append(line(ox + 3 * sc, oy, ox + 3 * sc, oy + 4 * sc, GRAY, 1.6, dash="5 4"))
    b.append(line(ox, oy + 4 * sc, ox + 3 * sc, oy + 4 * sc, GRAY, 1.6, dash="5 4"))
    b.append(polyline(arc_pts(ox, oy + 4 * sc, 48, 0, math.degrees(math.atan2(4, 3)), 24), BLUE, 2.2))
    b.append(T(ox + 3 * sc + 14, oy + 4 * sc - 14, "α = 53°", 19, BLUE, True))
    b.append(rect(600, 562, 456, 70, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 590, "平均作用力方向与 Δv 相同：右上方 53°", 21, BLUE, True))
    b.append(T(620, 618, "取向右、向上为正；忽略短暂碰撞中重力的冲量。", 18, MUTED))
    return doc2(
        "沙子落到传送带上：作用力为什么指向右上方？",
        "沙子从 h = 0.8 m 落到向右运动的带上；g = 10 m/s²，带速 v = 3 m/s",
        700,
        "物理过程", "".join(b[:n1]),
        "动量变化矢量", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW03 Q6: impulse as area under F-t
# ---------------------------------------------------------------------------
@fig("hw03-impulse-area.svg")
def f_hw03_q6():
    b = []
    b.append(panel(36, 148, 510, 510, "F = 12t：冲量是 F–t 图下的面积", "1"))
    gx, gy, gw, gh = 102, 502, 380, 240
    b.append(arrow(gx - 12, gy, gx + gw + 20, gy, GRAY, 2.2, 10))
    b.append(arrow(gx, gy + 8, gx, gy - gh - 24, GRAY, 2.2, 10))
    b.append(T(gx + gw + 16, gy - 12, "t / s", 20, GRAY, True, "end"))
    b.append(T(gx + 12, gy - gh - 4, "F / N", 20, GRAY, True))
    for t in (0, 1, 2, 3):
        x = gx + gw * t / 3.2
        b.append(line(x, gy - 4, x, gy + 4, GRAY, 1.6))
        b.append(T(x, gy + 28, str(t), 18, MUTED, False, "middle"))
    for fv in (12, 24, 36):
        y = gy - gh * fv / 38
        b.append(line(gx - 4, y, gx + 4, y, GRAY, 1.6))
        b.append(T(gx - 10, y + 6, str(fv), 18, MUTED, False, "end"))
    x3 = gx + gw * 3 / 3.2
    ytop = gy - gh * 36 / 38
    b.append(poly([(gx, gy), (x3, gy), (x3, ytop)], fill=BLUE_BG))
    b.append(line(gx, gy, x3, ytop, BLUE, 3.4))
    b.append(line(x3, gy, x3, ytop, GRAY, 1.6, dash="5 4"))
    b.append(T((gx + x3) / 2, gy - 56, "面积 = ½ × 3 × 36 = 54 N·s", 20, BLUE, True, "middle"))
    b.append(T(70, 224, "力随时间线性增大：F = 12t（N），t 从 0 到 3 s", 19, INK, True))
    b.append(T(70, 598, "冲量 I = ∫ F dt 是面积，不是末时刻的力乘时间。", 20, INK, True))
    b.append(T(70, 628, "三角形面积：½ × 底 3 s × 高 36 N = 54 N·s。", 19, MUTED))
    n1 = len(b)
    b.append(rect(600, 216, 456, 112, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 252, "I = ∫₀³ 12t dt = [6t²]₀³ = 54 N·s", 22, BLUE, True))
    b.append(T(620, 290, "方向沿 +x", 20, MUTED, True))
    b.append(rect(600, 348, 456, 108, GREEN_BG, "none", 12))
    b.append(T(620, 384, "动量定理：I = m v − m v₀", 22, GREEN, True))
    b.append(T(620, 420, "m = 2.0 kg，v₀ = 0", 20, INK, True))
    b.append(T(604, 512, "v = I ÷ m = 54 ÷ 2 = 27 m/s", 25, INK, True))
    b.append(T(604, 558, "也可先求 a = F ÷ m = 6t，再积分 v = 3t²。", 20, MUTED))
    b.append(T(604, 592, "两种路径一致；冲量直接跳过中间加速度。", 19, MUTED))
    return doc2(
        "变力的冲量：F = 12t 在 0–3 s 内给质点多少动量？",
        "质量 m = 2.0 kg 的质点沿 Ox 轴运动，t = 0 时 x₀ = 0、v₀ = 0",
        700,
        "F–t 图与三角形面积", "".join(b[:n1]),
        "积分与动量定理核对", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# HW04 Q4: bullet embedded in sandbox
# ---------------------------------------------------------------------------
@fig("hw04-bullet-sandbox.svg")
def f_hw04_q4():
    b = []
    b.append(panel(36, 148, 1048, 540, "子弹射入砂箱：绝对位移与相对位移", "1"))
    floor = 560
    b.append(line(70, floor, 1050, floor, INK, 2.4))
    for x in range(80, 1050, 24):
        b.append(line(x, floor, x - 10, floor + 14, GRAY, 1.3))
    bx0, bw, bh = 380, 130, 100
    # BEFORE row
    b.append(T(84, 236, "碰前", 24, BLUE, True))
    by = 250
    b.append(rect(bx0, by, bw, bh, BLUE_BG, BLUE_ST, 12))
    b.append(T(bx0 + bw / 2, by + 58, "砂箱 M", 24, BLUE, True, "middle"))
    b.append(T(248, by + 78, "静止", 19, MUTED, False, "middle"))
    b.append(circle(180, by + 50, 13, fill=RED, stroke=RED, sw=1))
    b.append(T(180, by + 24, "m", 22, RED, True, "middle"))
    b.append(arrow(200, by + 50, 350, by + 50, RED, 3.4, 13))
    b.append(T(276, by + 34, "v₀", 22, RED, True, "middle"))
    # AFTER row
    S, l = 120, 70
    by2 = 392
    b.append(T(84, 380, "碰后", 24, RED, True))
    ax0 = bx0 + S
    b.append(rect(bx0, by2, bw, bh, "none", GRAY, 12, 1.6, dash="6 5"))
    b.append(rect(ax0, by2, bw, bh, RED_BG, RED, 12))
    b.append(T(ax0 + bw / 2 + 22, by2 + 58, "M", 24, RED, True, "middle"))
    bxx = ax0 + l
    b.append(circle(bxx, by2 + 50, 13, fill=RED, stroke=RED, sw=1))
    b.append(T(bxx, by2 + 24, "m", 20, RED, True, "middle"))
    b.append(arrow(ax0 + bw, by2 + 50, ax0 + bw + 62, by2 + 50, RED, 3.2, 12))
    b.append(T(ax0 + bw + 70, by2 + 58, "v 共同", 20, RED, True))
    # dimension S between rows
    b.append(line(bx0, by + bh, bx0, 370, GRAY, 1.3, dash="3 4"))
    b.append(line(ax0, by2, ax0, 388, GRAY, 1.3, dash="3 4"))
    b.append(arrow(bx0, 376, ax0, 376, GOLD, 2.4, 10, both=True))
    b.append(T((bx0 + ax0) / 2, 368, "S", 20, GOLD, True, "middle"))
    # l dimension below floor
    b.append(line(ax0, by2 + bh, ax0, 610, GRAY, 1.3, dash="3 4"))
    b.append(line(bxx, by2 + bh, bxx, 610, GRAY, 1.3, dash="3 4"))
    b.append(arrow(ax0, 598, bxx, 598, RED, 2.4, 10, both=True))
    b.append(T((ax0 + bxx) / 2, 632, "l（相对位移）", 19, RED, True, "middle"))
    b.append(arrow(bx0, 644, bxx, 644, BLUE, 2.6, 11, both=True))
    b.append(T((bx0 + bxx) / 2, 672, "子弹对地位移 = S + l", 20, BLUE, True, "middle"))
    # right notes
    b.append(T(776, 252, "内部摩擦力：", 21, INK, True))
    b.append(T(776, 284, "对子弹向左，对砂箱向右，", 19, MUTED))
    b.append(T(776, 312, "等大反向、作用不同物体。", 19, MUTED))
    b.append(T(776, 360, "阻力做功按对地位移计算：", 20, INK, True))
    b.append(T(776, 394, "−F(S + l)", 22, BLUE, True))
    b.append(T(776, 442, "系统机械能损失：", 20, INK, True))
    b.append(T(776, 476, "ΔE = Mm v₀² ÷ [2(M+m)]", 22, RED, True))
    b.append(T(776, 524, "动量守恒，机械能不守恒。", 19, MUTED, True))
    return svg_doc(
        "子弹射入砂箱：为什么是 l + S 而不是 l？",
        "光滑水平面上子弹射入静止砂箱，相对砂箱前进 l 后一起运动，同时砂箱前移 S",
        730,
        "".join(b),
    )

# ---------------------------------------------------------------------------
# HW04 Q6: satellite ellipse and energy differences
# ---------------------------------------------------------------------------
@fig("hw04-satellite-ellipse.svg")
def f_hw04_q6():
    b = []
    b.append(panel(36, 148, 510, 510, "椭圆轨道：近地点 A 与远地点 B", "1"))
    cy, cx, a, c = 410, 310, 180, 60
    ry = math.sqrt(a * a - c * c)
    Ox = cx - c
    b.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{a}" ry="{ry:.2f}" fill="{BLUE_BG}" stroke="{BLUE}" stroke-width="3.2"/>')
    b.append(line(cx - a - 18, cy, cx + a + 18, cy, GRAY, 1.4, dash="5 5"))
    b.append(circle(Ox, cy, 16, fill=GOLD_BG, stroke=GOLD, sw=2.4))
    b.append(T(Ox, cy + 6, "M", 19, GOLD, True, "middle"))
    b.append(T(Ox, cy + 40, "地心 O", 18, INK, True, "middle"))
    Ax, Bx = cx - a, cx + a
    b.append(circle(Ax, cy, 7, fill="white", stroke=RED, sw=2.6))
    b.append(circle(Bx, cy, 7, fill="white", stroke=BLUE, sw=2.6))
    b.append(T(Ax, cy + 36, "近地点 A", 20, RED, True, "middle"))
    b.append(T(Bx, cy + 36, "远地点 B", 20, BLUE, True, "middle"))
    b.append(arrow(Ox, cy, Ax + 8, cy, RED, 2.6, 11))
    b.append(T((Ox + Ax) / 2, cy - 12, "r₁", 22, RED, True, "middle"))
    b.append(arrow(Ox, cy, Bx - 8, cy, BLUE, 2.6, 11))
    b.append(T((Ox + Bx) / 2 + 10, cy - 12, "r₂", 22, BLUE, True, "middle"))
    b.append(arrow(Ax, cy, Ax, cy - 58, RED, 3.0, 11))
    b.append(T(Ax, cy - 70, "v_A（较快）", 19, RED, True, "middle"))
    b.append(arrow(Bx, cy, Bx, cy - 36, BLUE, 3.0, 11))
    b.append(T(Bx, cy - 48, "v_B（较慢）", 19, BLUE, True, "middle"))
    b.append(T(70, 226, "r₁ < r₂；引力指向焦点 O，机械能守恒", 20, INK, True))
    b.append(T(70, 606, "椭圆轨道上只有万有引力做功（保守内力）。", 19, MUTED, True))
    b.append(T(70, 636, "近地点势能最低、动能最大；远地点相反。", 19, MUTED, True))
    n1 = len(b)
    b.append(rect(600, 216, 456, 112, RED_BG, "none", 12))
    b.append(T(620, 248, "引力势能（无穷远为零）", 20, MUTED, True))
    b.append(T(620, 286, "E_p = −GMm ÷ r", 25, RED, True))
    b.append(T(620, 312, "r 越小，势能越负、越低", 18, MUTED))
    b.append(T(606, 386, "E_pB − E_pA", 24, INK, True))
    b.append(T(606, 424, "= GMm(1 ÷ r₂ − 1 ÷ r₁)", 21, GOLD, True))
    b.append(T(606, 460, "= GMm(r₂ − r₁) ÷ (r₁r₂) > 0", 21, RED, True))
    b.append(rect(600, 492, 456, 86, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 524, "E_kB + E_pB = E_kA + E_pA", 21, BLUE, True))
    b.append(T(620, 558, "所以 E_kB − E_kA = −(E_pB − E_pA) < 0", 19, BLUE, True))
    b.append(T(606, 626, "远地点 B 的动能比近地点 A 小，速率也更小。", 20, MUTED, True))
    return doc2(
        "椭圆轨道：近地点与远地点的势能差、动能差",
        "卫星质量 m 绕地球 M 作椭圆运动，A、B 距地心分别为 r₁、r₂，r₁ < r₂",
        700,
        "近地点 A 与远地点 B", "".join(b[:n1]),
        "势能与动能一增一减", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW05 Q7: flywheel uniform deceleration then reversal
# ---------------------------------------------------------------------------
@fig("hw05-flywheel-reversal.svg")
def f_hw05_q7():
    b = []
    b.append(panel(36, 148, 510, 510, "ω–t 图：面积是角位移", "1"))
    gx, gy, gw, gh = 112, 412, 380, 250
    b.append(arrow(gx - 16, gy, gx + gw + 20, gy, GRAY, 2.2, 10))
    b.append(arrow(gx, 286, gx, 568, GRAY, 1.8, 10))
    b.append(T(gx + gw + 16, gy - 12, "t / s", 20, GRAY, True, "end"))
    b.append(T(gx, 270, "ω / (rad/s)", 19, GRAY, True))
    def X(t): return gx + gw * t / 4.2
    def Y(w): return gy - w * 11.5
    for t in (0, 1, 2, 3, 4):
        x = X(t)
        b.append(line(x, gy - 4, x, gy + 4, GRAY, 1.6))
        b.append(T(x, gy + 28, str(t), 18, MUTED, False, "middle"))
    for wv in (-10, 10):
        y = Y(wv)
        b.append(line(gx - 4, y, gx + 4, y, GRAY, 1.6))
        b.append(T(gx - 10, y + 6, str(wv), 18, MUTED, False, "end"))
    # positive triangle 0..2
    b.append(poly([(X(0), Y(0)), (X(0), Y(10)), (X(2), Y(0))], fill=GREEN_BG))
    # negative triangle 2..4
    b.append(poly([(X(2), Y(0)), (X(4), Y(0)), (X(4), Y(-10))], fill=RED_BG))
    b.append(line(X(0), Y(10), X(4), Y(-10), BLUE, 3.4))
    b.append(line(X(2), Y(0) + 6, X(2), Y(0) - 6, INK, 2))
    b.append(circle(X(2), Y(0), 5, fill="white", stroke=BLUE, sw=2))
    b.append(circle(X(4), Y(-10), 5, fill="white", stroke=RED, sw=2))
    b.append(T(X(1), Y(5) - 8, "+10 rad", 20, GREEN, True, "middle"))
    b.append(T(X(3), Y(-5) + 26, "−10 rad", 20, RED, True, "middle"))
    b.append(T(70, 226, "ω = 10 − 5t：匀减速到 0 后反向加速", 20, INK, True))
    b.append(T(70, 614, "正、负三角形面积等大反向，4 s 内总角位移为 0。", 19, MUTED, True))
    n1 = len(b)
    b.append(panel(574, 148, 510, 510, "θ–t 图：回到初始角位置", "2"))
    tx, ty, tw, th = 650, 470, 350, 170
    b.append(arrow(tx - 14, ty, tx + tw + 18, ty, GRAY, 2.2, 10))
    b.append(arrow(tx, ty + 10, tx, ty - 220, GRAY, 2.2, 10))
    b.append(T(tx + tw + 16, ty - 12, "t / s", 20, GRAY, True, "end"))
    b.append(T(tx - 10, ty - 224, "θ / rad", 20, GRAY, True))
    def TX(t): return tx + tw * t / 4.2
    def TY(th_): return ty - th_ * 13.2
    for t in (0, 2, 4):
        b.append(line(TX(t), ty - 4, TX(t), ty + 4, GRAY, 1.6))
        b.append(T(TX(t), ty + 28, str(t), 18, MUTED, False, "middle"))
    pts = [(TX(4 * i / 100), TY(10 * (4 * i / 100) - 2.5 * (4 * i / 100) ** 2)) for i in range(101)]
    b.append(polyline(pts, GREEN, 3.4))
    b.append(line(TX(2), ty, TX(2), TY(10), GRAY, 1.4, dash="4 4"))
    b.append(T(TX(2), TY(10) - 10, "最大 θ = 10 rad", 20, GREEN, True, "middle"))
    b.append(T(TX(4), ty + 58, "θ = 0", 20, RED, True, "middle"))
    b.append(rect(600, 512, 456, 70, GOLD_BG, "none", 12))
    b.append(T(620, 540, "t = 4 s：ω = −10 rad/s", 22, GOLD, True))
    b.append(T(620, 568, "边缘 v = ωr = −10 × 1.5 = −15 m/s", 20, RED, True))
    b.append(T(604, 616, "负号表示此刻边缘速度与初始转向相反。", 19, MUTED))
    return doc2(
        "飞轮匀减速再反转：为什么 4 s 后回到原角度？",
        "ω₀ = 10 rad/s，α = −5 rad/s²，r = 1.5 m；θ = 10t − 2.5t²",
        700,
        "角速度随时间线性减小", "".join(b[:n1]),
        "角位移先增后减回到零", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# HW05 Q8: rod rotating on rough table, friction torque integral
# ---------------------------------------------------------------------------
@fig("hw05-rod-table-friction.svg")
def f_hw05_q8():
    b = []
    b.append(panel(36, 148, 510, 510, "俯视：杆上每个线元都受反向摩擦力", "1"))
    # table texture
    b.append(rect(66, 244, 450, 370, "#f7f2e8", LINE, 14, 1.4))
    ox, oy, L = 126, 430, 336
    b.append(line(ox, oy, ox + L, oy, INK, 8))
    b.append(circle(ox, oy, 8, fill="white", stroke=INK, sw=2.4))
    b.append(T(ox - 14, oy + 14, "O", 24, INK, True, "end"))
    # element at r=0.62L
    xr = ox + 0.62 * L
    b.append(rect(xr - 10, oy - 8, 20, 16, GOLD_BG, GOLD, 4, 2))
    b.append(T(xr, oy - 22, "dx", 20, GOLD, True, "middle"))
    # velocity at element upward (CCW, screen up is negative y)
    b.append(arrow(xr, oy - 12, xr, oy - 92, BLUE, 3.0, 12))
    b.append(T(xr + 8, oy - 88, "v = rω", 20, BLUE, True))
    # friction opposite downward
    b.append(arrow(xr + 28, oy - 12, xr + 28, oy + 64, RED, 3.2, 12))
    b.append(T(xr + 38, oy + 56, "df = μ dm g", 20, RED, True))
    # rotation arrow CCW around O
    b.append(arc_arrow(ox, oy, 76, -60, 75, BLUE, 2.8, 11))
    b.append(T(ox + 18, oy - 82, "ω₀", 21, BLUE, True))
    b.append(T(ox + L / 2, oy + 34, "L（线密度 m ÷ L）", 18, MUTED, True, "middle"))
    b.append(T(70, 226, "取距 O 为 r、宽 dr 的质元 dm = (m ÷ L) dr", 20, INK, True))
    b.append(T(70, 630, "摩擦与运动反向；离轴越远，r 越大、力矩贡献越大。", 18, MUTED, True))
    n1 = len(b)
    b.append(rect(600, 214, 456, 180, GOLD_BG, "none", 12))
    b.append(T(620, 250, "dM = r df = μ m g r dr ÷ L", 22, GOLD, True))
    b.append(T(620, 286, "总摩擦力矩大小：", 20, MUTED, True))
    b.append(T(620, 322, "M_f = ∫₀ᴸ μ m g r dr ÷ L", 22, INK, True))
    b.append(T(620, 360, "= μ m g L ÷ 2", 25, RED, True))
    b.append(rect(600, 414, 456, 126, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 450, "J = m L² ÷ 3", 22, BLUE, True))
    b.append(T(620, 486, "α = M_f ÷ J = 3μg ÷ (2L)", 21, BLUE, True))
    b.append(T(620, 520, "角加速度与角速度反向", 19, MUTED))
    b.append(T(604, 578, "t = ω₀ ÷ |α| = 2ω₀L ÷ (3μg)", 24, INK, True))
    b.append(T(604, 610, "积分结果说明：均匀支持力下，摩擦力矩等效于", 19, MUTED))
    b.append(T(604, 640, "全部摩擦力集中在杆中点（力臂 L ÷ 2）。", 19, MUTED))
    return doc2(
        "粗糙桌面上的旋转杆：摩擦力矩为什么要积分？",
        "质量 m、长 L 的匀质杆绕端点 O 在桌面旋转；滑动摩擦系数 μ，初始角速度 ω₀",
        700,
        "杆上质元与摩擦力", "".join(b[:n1]),
        "力矩积分与停止时间", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# HW06 Q3: compound pendulum
# ---------------------------------------------------------------------------
@fig("hw06-compound-pendulum.svg")
def f_hw06_q3():
    b = []
    b.append(panel(36, 148, 510, 510, "复摆：轴在一端，质心在 l ÷ 2 处", "1"))
    Ox, Oy, L = 220, 272, 270
    th = math.radians(28)
    ex, ey = Ox + L * math.sin(th), Oy + L * math.cos(th)
    cmx, cmy = Ox + L / 2 * math.sin(th), Oy + L / 2 * math.cos(th)
    b.append(line(Ox - 44, Oy, Ox + 44, Oy, INK, 4))
    b.append(circle(Ox, Oy, 8, fill="white", stroke=INK, sw=2.6))
    b.append(T(Ox - 22, Oy - 14, "O", 24, INK, True, "end"))
    b.append(line(Ox, Oy, ex, ey, INK, 8))
    b.append(circle(cmx, cmy, 7, fill=GOLD, stroke=GOLD, sw=2))
    b.append(T(cmx + 16, cmy + 2, "质心 C（l ÷ 2）", 19, GOLD, True))
    b.append(line(Ox, Oy, Ox, Oy + 300, GRAY, 1.6, dash="6 5"))
    b.append(polyline(arc_pts(Ox, Oy, 88, 270, 298, 24), RED, 2.4))
    b.append(T(Ox + 58, Oy + 88, "θ", 24, RED, True))
    b.append(arrow(cmx, cmy, cmx, cmy + 118, RED, 3.6, 14))
    b.append(T(cmx + 12, cmy + 122, "mg", 23, RED, True))
    b.append(arrow(Ox, cmy + 84, cmx, cmy + 84, GOLD, 2.6, 11))
    b.append(T(Ox - 12, cmy + 80, "力臂 (l ÷ 2) sinθ", 18, GOLD, True, "end"))
    b.append(T(70, 226, "重力矩使杆回到竖直位置：M = −mg(l÷2)sinθ", 19, INK, True))
    b.append(T(70, 600, "小角度 sinθ ≈ θ，得到简谐振动方程。", 19, MUTED, True))
    b.append(T(70, 630, "J 取绕悬点 O 的值 ml² ÷ 3，不能取绕质心值。", 19, MUTED, True))
    n1 = len(b)
    b.append(rect(600, 214, 456, 112, RED_BG, "none", 12))
    b.append(T(620, 250, "M = −mg(l ÷ 2) sinθ ≈ −mg(l ÷ 2)θ", 21, RED, True))
    b.append(T(620, 286, "J = ml² ÷ 3（绕端点 O）", 21, INK, True))
    b.append(rect(600, 350, 456, 110, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 386, "M = J d²θ ÷ dt²", 22, BLUE, True))
    b.append(T(620, 424, "d²θ ÷ dt² + (3g ÷ 2l) θ = 0", 22, BLUE, True))
    b.append(T(604, 512, "T = 2π √(2l ÷ (3g))", 27, INK, True))
    b.append(T(604, 560, "等效单摆摆长 = 2l ÷ 3，略大于 l ÷ 2。", 20, MUTED))
    b.append(T(604, 594, "质量分布越分散，转动惯量越大，周期越长。", 19, MUTED))
    b.append(T(604, 628, "轴过端点且光滑：轴力过 O，对 O 无力矩。", 19, MUTED))
    return doc2(
        "复摆：一端悬挂的均匀细棒周期为何是 2π√(2l÷3g)？",
        "长 l 的均匀细棒绕端点 O 在竖直平面内作微小摆动；J = ml² ÷ 3，质心距 O 为 l ÷ 2",
        700,
        "几何与重力矩", "".join(b[:n1]),
        "方程与周期", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW06 Q10: beat frequencies number line
# ---------------------------------------------------------------------------
@fig("hw06-beats-numberline.svg")
def f_hw06_q10():
    b = []
    b.append(panel(36, 148, 1048, 510, "拍频只给「差多少」：两次测量用交集定「在哪一侧」", "1"))
    ax0, ax1, ybase = 110, 1010, 462
    def X(f): return ax0 + (f - 790) / 16 * (ax1 - ax0)
    b.append(arrow(ax0 - 24, ybase, ax1 + 24, ybase, GRAY, 2.2, 10))
    b.append(T(ax1 + 20, ybase - 16, "频率 / Hz", 19, GRAY, True, "end"))
    for f in range(790, 807):
        x = X(f)
        b.append(line(x, ybase - 5, x, ybase + 5, GRAY, 1.5))
        if f % 2 == 0 or f in (797, 801, 803, 805):
            b.append(T(x, ybase + 27, str(f), 16, MUTED, False, "middle"))
    yA, yB = 286, 382
    b.append(T(100, yA + 6, "A ↔ C", 21, BLUE, True, "end"))
    b.append(T(100, yB + 6, "B ↔ C", 21, GOLD, True, "end"))
    for f in (798, 802):
        col = GREEN if f == 802 else BLUE
        bg = GREEN_BG if f == 802 else BLUE_BG
        b.append(circle(X(f), yA, 8, fill=bg, stroke=col, sw=2.6))
        if f == 802:
            b.append(T(X(f) - 12, yA - 18, f"{f} Hz", 19, col, True, "end"))
        else:
            b.append(T(X(f), yA - 18, f"{f} Hz", 19, col, True, "middle"))
    b.append(arrow(X(800), yA + 24, X(798), yA + 24, BLUE, 1.8, 9))
    b.append(arrow(X(800), yA + 24, X(802), yA + 24, BLUE, 1.8, 9))
    b.append(T(X(800), yA + 48, "|C − 800| = 2", 18, MUTED, True, "middle"))
    for f in (792, 802):
        col = GREEN if f == 802 else GOLD
        bg = GREEN_BG if f == 802 else GOLD_BG
        b.append(circle(X(f), yB, 8, fill=bg, stroke=col, sw=2.6))
        if f == 802:
            b.append(T(X(f) - 12, yB - 18, f"{f} Hz", 19, col, True, "end"))
        else:
            b.append(T(X(f), yB - 18, f"{f} Hz", 19, col, True, "middle"))
    b.append(arrow(X(797), yB + 24, X(792), yB + 24, GOLD, 1.8, 9))
    b.append(arrow(X(797), yB + 24, X(802), yB + 24, GOLD, 1.8, 9))
    b.append(T(X(797), yB + 48, "|C − 797| = 5", 18, MUTED, True, "middle"))
    b.append(line(X(802), 228, X(802), ybase - 6, GREEN, 2.6, dash="6 5"))
    b.append(T(X(802) + 12, 244, "唯一公共解：802 Hz", 21, GREEN, True))
    b.append(T(70, 226, "A = 800 Hz，B = 797 Hz；A 与 C 拍频 2 Hz，B 与 C 拍频 5 Hz", 19, INK, True))
    b.append(T(70, 568, "C = 798 Hz 时与 B 的拍频为 1 Hz；C = 792 Hz 时与 A 的拍频为 8 Hz，都不合。", 19, MUTED, True))
    b.append(T(70, 600, "两个候选值关于已知频率对称：单次拍频无法分辨「高 2 Hz」还是「低 2 Hz」。", 19, MUTED, True))
    b.append(T(70, 632, "换一个接近的已知音叉复核，公共解唯一，消除二义性。", 19, INK, True))
    return svg_doc(
        "拍频测频率：为什么两次测量才能确定音叉 C 的频率？",
        "拍频等于两频率之差的绝对值；每次测量得到关于已知频率对称的两个候选值",
        700,
        "".join(b),
    )

# ---------------------------------------------------------------------------
# HW06 Q15: opposite phasors
# ---------------------------------------------------------------------------
@fig("hw06-phasor-opposite.svg")
def f_hw06_q15():
    b = []
    b.append(panel(36, 148, 510, 510, "旋转矢量：反相的两个分振动", "1"))
    cx, cy, sc = 296, 420, 34
    R = 5 * sc
    b.append(circle(cx, cy, R, fill="none", stroke=LINE, sw=2))
    b.append(arrow(cx - R - 34, cy, cx + R + 30, cy, GRAY, 1.8, 9))
    b.append(arrow(cx, cy + 62, cx, cy - R - 26, GRAY, 1.8, 9))
    a1 = math.radians(60)
    x1 = cx + 5 * sc * math.cos(a1)
    y1 = cy - 5 * sc * math.sin(a1)
    x2 = cx + 3 * sc * math.cos(a1 + math.pi)
    y2 = cy - 3 * sc * math.sin(a1 + math.pi)
    # x1 vector
    b.append(line(cx, cy, x1, y1, BLUE, 4.0))
    b.append(arrow_head(x1, y1, x1 - cx, y1 - cy, BLUE, 14))
    b.append(T(x1 + 6, y1 - 8, "A₁ = 5 cm", 20, BLUE, True))
    # x2 vector opposite
    b.append(line(cx, cy, x2, y2, RED, 4.0))
    b.append(arrow_head(x2, y2, x2 - cx, y2 - cy, RED, 14))
    b.append(T(x2 - 8, y2 + 22, "A₂ = 3 cm", 20, RED, True, "end"))
    # resultant 2 cm along 60
    xr = cx + 2 * sc * math.cos(a1)
    yr = cy - 2 * sc * math.sin(a1)
    b.append(line(cx, cy, xr, yr, GREEN, 5.0))
    b.append(arrow_head(xr, yr, xr - cx, yr - cy, GREEN, 15))
    b.append(T(cx + 92, cy - 46, "合矢量 2 cm", 20, GREEN, True))
    # angle arc
    b.append(polyline(arc_pts(cx, cy, 70, 0, 60, 26), GOLD, 2.4))
    b.append(T(cx + 82, cy - 24, "60°", 21, GOLD, True))
    b.append(T(70, 226, "两矢量方向相反，夹角正好 180°", 20, INK, True))
    b.append(T(70, 598, "反相合成：振幅相减，合振动取振幅较大者的相位。", 19, MUTED, True))
    n1 = len(b)
    b.append(rect(600, 214, 456, 128, GOLD_BG, "none", 12))
    b.append(T(620, 250, "先把 sin 化为 cos：", 20, GOLD, True))
    b.append(T(620, 284, "sin(4t − π/6) = cos(4t − 2π/3)", 21, INK, True))
    b.append(T(620, 320, "x₁ 相位 +π/3；x₂ 相位 −2π/3", 20, MUTED))
    b.append(rect(600, 364, 456, 112, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 400, "相位差 Δφ = π/3 − (−2π/3) = π", 21, BLUE, True))
    b.append(T(620, 436, "A = |5 − 3| = 2 cm", 22, GREEN, True))
    b.append(T(620, 464, "φ = π/3（与较大者 x₁ 同相）", 20, MUTED))
    b.append(rect(600, 500, 456, 74, GREEN_BG, "none", 12))
    b.append(T(620, 530, "合振动：", 20, MUTED, True))
    b.append(T(620, 560, "x = 2×10⁻² cos(4t + π/3) m", 22, GREEN, True))
    b.append(T(604, 616, "若误用 cos(θ + π/2) 化 sin，会得同相、振幅 8 cm。", 19, RED, True))
    return doc2(
        "同方向简谐振动的合成：两个反相的旋转矢量",
        "x₁ = 5×10⁻²cos(4t + π/3)，x₂ = 3×10⁻²sin(4t − π/6)（SI）",
        700,
        "5 cm 与 3 cm 反向，合成 2 cm", "".join(b[:n1]),
        "相位化同后相减", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# HW07 Q13: fixed-end standing wave
# ---------------------------------------------------------------------------
@fig("hw07-fixed-end-standing.svg")
def f_hw07_q13():
    b = []
    b.append(panel(36, 148, 1048, 500, "固定端反射形成的驻波：端点必为波节", "1"))
    x0, base, lam, A = 128, 426, 250, 52
    b.append(line(x0 - 10, base - A - 62, x0 - 10, base + A + 34, INK, 5))
    for k in range(8):
        y = base - A - 52 + k * 22
        b.append(line(x0 - 10, y, x0 - 30, y + 14, GRAY, 1.5))
    b.append(T(x0 + 36, base + A + 68, "固定端 x = 0", 18, INK, True, "start"))
    env_up, env_dn, wave = [], [], []
    for i in range(401):
        xd = 2.25 * i / 400
        xx = x0 + xd * lam
        env = 2 * A * abs(math.sin(2 * math.pi * xd))
        env_up.append((xx, base - env))
        env_dn.append((xx, base + env))
        wave.append((xx, base + 2 * A * math.sin(2 * math.pi * xd)))
    b.append(line(x0 - 20, base, x0 + 2.35 * lam, base, GRAY, 1.5, dash="5 5"))
    b.append(polyline(env_up, GOLD, 2.0, dash="7 5"))
    b.append(polyline(env_dn, GOLD, 2.0, dash="7 5"))
    b.append(polyline(wave, BLUE, 3.4))
    for n in range(5):
        xn = x0 + (n * 0.5) * lam
        b.append(circle(xn, base, 7, fill="white", stroke=INK, sw=2.4))
        if n <= 4:
            b.append(T(xn, base + 28, "N", 18, INK, True, "middle"))
    for n in range(4):
        xa = x0 + (0.25 + n * 0.5) * lam
        b.append(arrow(xa, base, xa, base - 2 * A - 14, GREEN, 2.4, 10))
        b.append(T(xa, base - 2 * A - 22, "A", 18, GREEN, True, "middle"))
    b.append(T(x0, base + 66, "0", 19, MUTED, True, "middle"))
    b.append(T(x0 + 0.5 * lam, base + 66, "λ/2", 19, MUTED, True, "middle"))
    b.append(T(x0 + lam, base + 66, "λ", 19, MUTED, True, "middle"))
    b.append(T(x0 + 1.5 * lam, base + 66, "3λ/2", 19, MUTED, True, "middle"))
    b.append(T(x0 + 2 * lam, base + 66, "2λ", 19, MUTED, True, "middle"))
    b.append(T(70, 226, "蓝线：某一时刻波形；金色虚线：包络 ±2A sin(2πx ÷ λ)", 19, INK, True))
    b.append(arrow(820, 254, 700, 254, BLUE, 2.8, 12))
    b.append(T(832, 260, "入射波向左", 19, BLUE, True))
    b.append(arrow(700, 288, 820, 288, RED, 2.8, 12))
    b.append(T(832, 294, "反射波向右（π 相移）", 19, RED, True))
    b.append(T(70, 594, "固定端反射有 π 相位突变：x = 0 处合位移始终为 0（波节）。", 19, INK, True))
    b.append(T(70, 628, "相邻波节间距 λ ÷ 2；相邻波腹间距 λ ÷ 2；波节与相邻波腹间距 λ ÷ 4。", 18, MUTED))
    return svg_doc(
        "固定端反射的驻波：波节、波腹位置怎么数？",
        "入射波在 x = 0 固定端反射并产生 π 相位突变；合成驻波 y = −2A sin(2πx÷λ) sin(2πt÷T)",
        650,
        "".join(b),
    )

# ---------------------------------------------------------------------------
# HW08 Q5: vertical soap film draining
# ---------------------------------------------------------------------------
@fig("hw08-soap-film-drainage.svg")
def f_hw08_q5():
    b = []
    b.append(panel(36, 148, 510, 510, "剖面：重力形成下厚上薄的楔形", "1"))
    xL, yT, yB = 220, 262, 548
    b.append(poly([(xL, yT), (xL, yB)] + [(xL + 4 + 62 * (1 - i / 30), yB - (yB - yT) * i / 30) for i in range(31)], fill=BLUE_BG))
    b.append(line(xL, yT - 14, xL, yB + 14, INK, 4))
    b.append(line(xL + 4, yT, xL + 66, yB, BLUE, 3.0))
    b.append(line(xL + 4, yT, xL + 66, yB, BLUE, 2.0, opacity=0.5))
    for xoff in (18, 38, 56):
        b.append(arrow(xL + xoff, 318, xL + xoff * 1.5, 510, GREEN, 2.8, 11))
    b.append(T(xL + 92, 426, "重力排液", 20, GREEN, True))
    b.append(T(xL + 92, 460, "薄膜变薄", 20, GREEN, True))
    b.append(T(70, 226, "厚度 d 向下增大；楔角 θ 决定条纹疏密", 19, INK, True))
    b.append(T(70, 604, "相邻条纹厚度差 λ ÷ (2n)；间距 l = λ ÷ (2nθ)。", 19, INK, True))
    b.append(T(70, 634, "θ 减小 → 间距变大；膜变薄 → 同一条纹向下移。", 19, MUTED))
    n1 = len(b)
    b.append(panel(574, 148, 510, 510, "正视条纹：早期密、后期疏且下移", "2"))
    def fringes(x, y, w, h, spacing, shift, label, note, red_idx):
        b.append(rect(x, y, w, h, "#fff", LINE, 10, 1.4))
        yy = y + shift
        idx = 0
        while yy < y + h - 7:
            if yy > y + 7:
                col = RED if idx == red_idx else GRAY
                b.append(line(x + 12, yy, x + w - 12, yy, col, 3.0 if idx == red_idx else 2.0, opacity=0.9 if idx == red_idx else 0.55))
            yy += spacing
            idx += 1
        b.append(T(x + w / 2, y - 10, label, 19, INK, True, "middle"))
        b.append(T(x + w / 2, y + h + 26, note, 18, MUTED, True, "middle"))
    fringes(626, 236, 390, 106, 24, 8, "早期：膜较厚、楔角大 → 条纹密", "间距小", 1)
    fringes(626, 414, 390, 106, 42, 30, "后期：膜变薄、楔角小 → 条纹疏", "同一条纹下移，间距变大", 1)
    b.append(arrow(1006, 360, 1006, 398, GREEN, 2.8, 12))
    b.append(T(994, 384, "下移", 19, GREEN, True, "end"))
    b.append(T(606, 594, "楔角 θ 减小 → 间距 l = λ ÷ (2nθ) 增大。", 19, INK, True))
    b.append(T(606, 626, "膜变薄 → 同一级次对应的厚度位置下移。", 19, MUTED))
    return doc2(
        "竖直肥皂膜：为什么条纹下移且越来越疏？",
        "重力使皂液下流：膜变薄、楔角 θ 减小；干涉条纹随厚度变化并整体下移",
        700,
        "楔形薄膜与排液", "".join(b[:n1]),
        "条纹间距与位置变化", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW09 Q1: single-slit point at 2 mm, 4 half-wave zones
# ---------------------------------------------------------------------------
@fig("hw09-single-slit-point.svg")
def f_hw09_q1():
    b = []
    b.append(panel(36, 148, 510, 510, "单缝分成 4 个半波带：相邻两带相消", "1"))
    sx, yc, a = 112, 380, 200
    # 4 half-wave zones
    cols = [BLUE_BG, GOLD_BG, BLUE_BG, GOLD_BG]
    for k in range(4):
        y1 = yc - a / 2 + k * a / 4
        b.append(rect(sx - 7, y1, 14, a / 4, cols[k], INK, 2, 1.6))
        b.append(T(sx - 18, y1 + a / 8 + 6, str(k + 1), 18, INK, True, "end"))
    b.append(T(sx, yc - a / 2 - 16, "a = 0.2 mm", 20, INK, True, "middle"))
    # lens and screen
    b.append(line(352, 240, 352, 520, LINE, 5))
    b.append(line(478, 230, 478, 530, INK, 4))
    b.append(T(492, 246, "屏", 20, INK, True, "start"))
    b.append(line(sx + 12, yc, 478, yc, GRAY, 1.4, dash="5 5"))
    P_y = 286
    b.append(circle(478, yc, 5, fill=GRAY, stroke=GRAY, sw=1))
    b.append(T(466, yc + 26, "O", 19, MUTED, True, "end"))
    b.append(circle(478, P_y, 6, fill=RED, stroke=RED, sw=1))
    b.append(T(466, P_y - 12, "P（x = 2 mm）", 19, RED, True, "end"))
    # rays from zone centers to lens center-ish then P
    for k in range(4):
        yz = yc - a / 2 + (k + 0.5) * a / 4
        b.append(line(sx + 8, yz, 352, yz + (P_y - yc) * 0.18, [BLUE, GOLD, BLUE, GOLD][k], 1.9, dash="5 4"))
        b.append(line(352, yz + (P_y - yc) * 0.18, 472, P_y, [BLUE, GOLD, BLUE, GOLD][k], 1.6, opacity=0.75))
    # angle theta at slit center
    b.append(polyline(arc_pts(sx + 8, yc, 74, 0, 14, 16), RED, 2.2))
    b.append(T(sx + 86, yc - 8, "θ", 22, RED, True))
    b.append(arrow(352, 534, 478, 534, GRAY, 1.8, 10, both=True))
    b.append(T(415, 562, "f = 0.4 m", 19, GRAY, True, "middle"))
    b.append(T(70, 598, "光程差 δ = a sinθ ≈ a·x ÷ f", 19, INK, True))
    b.append(T(70, 226, "入射平行光垂直照射单缝，经透镜会聚到 P", 19, INK, True))
    b.append(T(70, 632, "4 个半波带两两相消 → P 点为暗纹。", 19, RED, True))
    n1 = len(b)
    b.append(rect(600, 214, 456, 126, GOLD_BG, "none", 12))
    b.append(T(620, 250, "δ = a sinθ ≈ a · x ÷ f", 22, GOLD, True))
    b.append(T(620, 286, "= 0.2×10⁻³ × 2×10⁻³ ÷ 0.4", 20, INK, True))
    b.append(T(620, 320, "= 1.0×10⁻⁶ m = 1000 nm = 2λ", 21, RED, True))
    b.append(rect(600, 364, 456, 112, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 400, "δ = 2λ = 4 × (λ ÷ 2)", 23, BLUE, True))
    b.append(T(620, 436, "波阵面分成 4 个半波带", 21, BLUE, True))
    b.append(T(620, 464, "偶数带 → 相邻相消 → 暗纹", 20, RED, True))
    b.append(rect(600, 500, 456, 76, GREEN_BG, "none", 12))
    b.append(T(620, 530, "结论：暗纹，4 个半波带", 22, GREEN, True))
    b.append(T(620, 558, "对应选项 D", 20, MUTED, True))
    b.append(T(604, 616, "明纹条件对应奇数个半波带 (2k+1)。", 19, MUTED))
    return doc2(
        "单缝衍射：屏上离中心 2 mm 处是亮纹还是暗纹？",
        "a = 0.2 mm，f = 0.4 m，λ = 500 nm；屏上 x = 2 mm，满足小角度近似",
        700,
        "半波带与光路", "".join(b[:n1]),
        "光程差与半波带数", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# HW09 Q13: missing order at k = 4, d = 4a
# ---------------------------------------------------------------------------
@fig("hw09-missing-orders.svg")
def f_hw09_q13():
    b = []
    b.append(panel(36, 148, 510, 510, "光栅主极大与单缝包络", "1"))
    gx, gy, gw, gh = 92, 500, 408, 205
    def X(k): return gx + gw * k / 7.6
    def ENV(k):
        alpha = math.pi * k / 4
        return (math.sin(alpha) / alpha) ** 2 if abs(alpha) > 1e-6 else 1.0
    b.append(arrow(gx - 10, gy, gx + gw + 22, gy, GRAY, 2.2, 10))
    b.append(arrow(gx - 4, gy + 6, gx - 4, gy - gh - 24, GRAY, 2.2, 10))
    b.append(T(gx - 10, 252, "相对光强", 19, GRAY, True))
    b.append(T(gx + gw + 16, gy + 52, "k = d sinθ ÷ λ", 19, GRAY, True, "end"))
    env = [(X(7.6 * i / 200), gy - gh * ENV(7.6 * i / 200)) for i in range(201)]
    b.append(polyline(env, GOLD, 2.4, dash="7 5"))
    for k in range(0, 8):
        x = X(k)
        h = ENV(k)
        if k == 4:
            b.append(line(x, gy, x, gy - 48, GRAY, 2.0, dash="4 4"))
            b.append(T(x, gy - 58, "缺", 18, RED, True, "middle"))
            b.append(T(x, gy + 28, "4", 19, RED, True, "middle"))
        else:
            ytop = gy - gh * h
            b.append(line(x, gy, x, ytop, BLUE, 3.0))
            b.append(circle(x, ytop, 5, fill=BLUE, stroke=BLUE, sw=1))
            b.append(T(x, gy + 28, str(k), 19, INK, True, "middle"))
    b.append(T(X(6.1), gy - 16, "k=5~7 峰值很弱", 17, BLUE, True, "middle"))
    b.append(T(70, 226, "d = 4a，λ = 680 nm，a = 1.25 μm", 20, INK, True))
    b.append(T(70, 584, "k = ±4 恰好落在单缝第一级暗纹上，", 19, RED, True))
    b.append(T(70, 612, "无论光栅干涉多强，总光强仍为零。", 19, MUTED, True))
    b.append(T(70, 640, "k_max = d ÷ λ ≈ 7.35 → 7", 19, INK, True))
    n1 = len(b)
    b.append(rect(600, 214, 456, 112, GOLD_BG, "none", 12))
    b.append(T(620, 250, "缺级条件：k = (d ÷ a) k′", 24, GOLD, True))
    b.append(T(620, 286, "d = 4a → k = 4k′ = ±4, ±8, …", 21, INK, True))
    b.append(rect(600, 350, 456, 126, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 386, "a = 1.25×10⁻⁴ cm = 1.25 μm", 20, BLUE, True))
    b.append(T(620, 420, "d = 4a = 5.0 μm，N = 1 ÷ d = 2000 条/cm", 19, BLUE, True))
    b.append(T(620, 452, "d ÷ λ ≈ 7.35 → k_max = 7", 20, BLUE, True))
    b.append(T(604, 528, "呈现级次：0、±1、±2、±3、±5、±6、±7", 21, INK, True))
    b.append(T(604, 566, "去掉 ±4 后共 7 + 6 = 13 条明纹。", 22, RED, True))
    b.append(T(604, 610, "若误取 k′ = 2，会得 d = 2a、k_max = 3，", 19, MUTED))
    b.append(T(604, 640, "此时第 4 级根本不存在，谈不上缺级。", 19, MUTED))
    return doc2(
        "光栅缺级：d = 4a 时哪些光谱线消失？",
        "λ = 680 nm，a = 1.25×10⁻⁴ cm，观察到第 4 级缺级；透镜焦距 f = 1 m",
        700,
        "光栅主极大与单缝包络", "".join(b[:n1]),
        "缺级与可见级次", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW09 Q14: overlapping second and third order visible spectra
# ---------------------------------------------------------------------------
@fig("hw09-spectral-overlap.svg")
def f_hw09_q14():
    b = []
    b.append(panel(36, 148, 1048, 500, "同一侧屏上：第二级与第三级光谱的线位置", "1"))
    y0, xL, xR = 500, 132, 1020
    def Y(y): return xL + y / 0.68 * (xR - xL)
    # axis
    b.append(arrow(xL - 22, y0, xR + 20, y0, GRAY, 2.2, 10))
    b.append(T((xL + xR) / 2, y0 + 54, "屏上位置 y（m，由中央 O 向上量）", 20, GRAY, True, "middle"))
    for yv in [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]:
        x = Y(yv)
        b.append(line(x, y0 - 5, x, y0 + 5, GRAY, 1.5))
        b.append(T(x, y0 + 22, f"{yv:g}", 17, MUTED, False, "middle"))
    # gradients
    b.append('<defs><linearGradient id="spec" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#7b3fb5"/><stop offset="0.45" stop-color="#3d8f6a"/><stop offset="0.75" stop-color="#d6a52c"/><stop offset="1" stop-color="#b3392f"/></linearGradient></defs>')
    y2a, y2b = 0.2025, 0.4004
    y3a, y3b = 0.3098, 0.6477
    # second order bar
    b.append(rect(Y(y2a), 276, Y(y2b) - Y(y2a), 46, "url(#spec)", INK, 8, 1.6))
    b.append(T(Y(y2a) - 10, 268, "k = 2", 21, BLUE, True, "end"))
    b.append(T(Y(y2a), 360, "400 nm", 18, "#6a35a0", True, "middle"))
    b.append(T(Y(y2b), 360, "760 nm", 18, RED, True, "middle"))
    # third order bar
    b.append(rect(Y(y3a), 396, Y(y3b) - Y(y3a), 46, "url(#spec)", INK, 8, 1.6))
    b.append(T(Y(y3a) - 10, 388, "k = 3", 21, RED, True, "end"))
    b.append(T(Y(y3a), 478, "400 nm", 18, "#6a35a0", True, "middle"))
    b.append(T(Y(y3b), 478, "760 nm", 18, RED, True, "middle"))
    # overlap highlight
    b.append(rect(Y(y3a), 268, Y(y2b) - Y(y3a), 182, "none", GOLD, 8, 2.4, dash="7 5"))
    b.append(T(Y(y3a) + 10, 262, "重叠 9.0 cm", 19, GOLD, True))
    # width annotations
    b.append(arrow(Y(y2a), 236, Y(y2b), 236, BLUE, 2.2, 10, both=True))
    b.append(T((Y(y2a) + Y(y2b)) / 2, 222, "第二级宽度 19.7 cm", 19, BLUE, True, "middle"))
    b.append(T(70, 226, "d = 4.8 μm，f = 1.2 m", 20, INK, True))
    b.append(T(70, 584, "y = f tanθ，sinθ = kλ ÷ d；波长 400–760 nm，颜色由紫到红。", 19, MUTED, True))
    b.append(T(70, 614, "重叠区：θ₃,紫 ≈ 14.5° 到 θ₂,红 ≈ 18.4°，对应 0.310 m 到 0.400 m。", 20, INK, True))
    b.append(T(70, 642, "重叠宽度 ΔL = f(tanθ₂max − tanθ₃min) = 1.2×(0.333 − 0.258) ≈ 0.09 m。", 20, RED, True))
    return svg_doc(
        "光栅光谱重叠：第二级与第三级在哪里交叠？",
        "复色可见光垂直入射光栅，透镜焦距 f = 1.2 m；仅画中央 O 上方一侧，另一侧对称",
        680,
        "".join(b),
    )


# ---------------------------------------------------------------------------
# HW10 Q2: three polarizers, rotate middle by 45 degrees
# ---------------------------------------------------------------------------
@fig("hw10-three-polarizers.svg")
def f_hw10_q2():
    b = []
    b.append(panel(36, 148, 510, 510, "光路：自然光经过三片偏振片", "1"))
    oy = 420
    b.append(arrow(68, oy, 164, oy, GOLD, 3.0, 12))
    b.append(T(70, oy - 18, "自然光 I₀", 19, GOLD, True))
    plates = [(195, "P₁", "竖直", 90), (310, "P₂", "45°", 45), (425, "P₃", "水平", 0)]
    for x, name, desc, ang in plates:
        b.append(rect(x - 12, 286, 24, 172, BLUE_BG, BLUE, 8, 2.0))
        # transmission axis line
        rad = math.radians(ang)
        dx, dy = 38 * math.cos(rad), -38 * math.sin(rad)
        b.append(arrow(x, oy, x + dx, oy + dy, BLUE, 3.4, 11, both=True))
        b.append(T(x, 276, name, 22, INK, True, "middle"))
        b.append(T(x, 482, desc, 19, BLUE, True, "middle"))
    # output arrow & intensities
    b.append(arrow(454, oy, 526, oy, ARROWCOL := BLUE, 3.0, 12))
    b.append(T(252, oy - 22, "I₀ ÷ 2", 18, BLUE, True, "middle"))
    b.append(T(367, oy - 22, "I₀ ÷ 4", 18, BLUE, True, "middle"))
    b.append(T(482, oy - 22, "I₀ ÷ 8", 18, RED, True, "middle"))
    b.append(T(70, 226, "每片只放行沿透振方向的分量（马吕斯定律）", 20, INK, True))
    b.append(T(70, 542, "P₁ 与 P₃ 互相垂直：中间片与两片各成 45°。", 20, MUTED, True))
    b.append(T(70, 574, "I = (I₀÷2) cos²45° · cos²45° = I₀ ÷ 8，", 20, INK, True))
    b.append(T(70, 604, "这已是给定两外片方向下的最大透射光强。", 19, MUTED, True))
    n1 = len(b)
    b.append(panel(574, 148, 510, 510, "俯视透振方向：中间片至少转 45°", "2"))
    cx, cy, R = 834, 400, 120
    b.append(circle(cx, cy, R, fill="none", stroke=LINE, sw=2))
    # axes P1 vertical 90, P3 horizontal 0, P2 45
    for ang, col, label, lr in [(90, BLUE, "P₁", 1.05), (0, BLUE, "P₃", 1.05), (45, RED, "P₂", 0.75)]:
        rad = math.radians(ang)
        b.append(arrow(cx - lr * R * math.cos(rad), cy + lr * R * math.sin(rad), cx + lr * R * math.cos(rad), cy - lr * R * math.sin(rad), col, 3.6 if ang == 45 else 3.0, 12, both=True))
    b.append(T(cx, cy - R - 16, "P₁（90°）", 20, BLUE, True, "middle"))
    b.append(T(cx + R + 24, cy + 6, "P₃（0°）", 20, BLUE, True))
    b.append(T(cx + R * 0.72, cy - R * 0.72 - 8, "P₂（45°）", 20, RED, True))
    # arc 45 deg
    b.append(polyline(arc_pts(cx, cy, 62, 0, 45, 24), RED, 2.4))
    b.append(T(cx + 74, cy - 26, "45°", 20, RED, True))
    # rotated dashed P2 at 0 or 90
    for ang, col in [(0, GREEN), (90, GREEN)]:
        rad = math.radians(ang)
        b.append(line(cx - 0.78 * R * math.cos(rad), cy + 0.78 * R * math.sin(rad), cx + 0.78 * R * math.cos(rad), cy - 0.78 * R * math.sin(rad), col, 2.8, dash="6 5"))
    b.append(T(606, 234, "转 45° 后与 P₁ 或 P₃ 平行", 18, GREEN, True, "start"))
    b.append(T(cx + 34, cy + R + 30, "→ 出射光强为零", 20, GREEN, True, "middle"))
    b.append(T(606, 592, "转轴为入射光线；最小转角 = 45°。", 20, MUTED, True))
    return doc2(
        "三片偏振片：中间片转多少度能使出射光强为零？",
        "自然光依次通过 P₁、P₂、P₃ 后光强为 I₀÷8；P₁ ⊥ P₃，P₂ 初始与两外片各成 45°",
        700,
        "光强逐级减半的投影", "".join(b[:n1]),
        "透振方向与转角", "".join(b[n1:]),
    )


# ---------------------------------------------------------------------------
# HW11 Q10: molecules hitting wall at 45 degrees
# ---------------------------------------------------------------------------
@fig("hw11-molecule-wall.svg")
def f_hw11_q10():
    b = []
    b.append(panel(36, 148, 510, 510, "弹性碰撞：法向反向，切向不变", "1"))
    wx, wy0, wy1 = 376, 236, 530
    b.append(line(wx, wy0, wx, wy1, INK, 5))
    for y in range(wy0 + 12, wy1, 26):
        b.append(line(wx, y, wx + 18, y - 12, GRAY, 1.4))
    b.append(T(wx + 24, 256, "器壁", 21, INK, True))
    py = 330
    b.append(line(140, py, wx, py, GRAY, 1.6, dash="6 5"))
    b.append(T(148, py - 12, "法线", 19, MUTED, True))
    px0, py0 = wx - 70, py + 70
    b.append(circle(wx, py, 6, fill=RED, stroke=RED, sw=1))
    b.append(arrow(px0, py0, wx, py, RED, 3.4, 13))
    b.append(T(px0 + 54, py0 - 54, "v", 23, RED, True))
    b.append(polyline(arc_pts(wx, py, 46, 135, 180, 18), RED, 2.2))
    b.append(T(wx - 52, py - 8, "45°", 19, RED, True, "end"))
    # components at starting point of incoming ray
    b.append(arrow(px0, py0, wx, py0, BLUE, 2.8, 11, dash="6 4"))
    b.append(T((px0 + wx) / 2, py0 + 26, "v cos45°（法向）", 17, BLUE, True, "middle"))
    b.append(arrow(px0, py0, px0, py, PURPLE, 2.8, 11, dash="6 4"))
    b.append(T(px0 - 10, (py0 + py) / 2 + 6, "v sin45°", 18, PURPLE, True, "end"))
    b.append(T(px0 - 10, (py0 + py) / 2 + 30, "（切向）", 16, PURPLE, True, "end"))
    b.append(arrow(wx, py, wx - 70, py - 70, GREEN, 3.4, 13))
    b.append(T(wx - 76, py - 78, "v′", 24, GREEN, True, "end"))
    b.append(T(70, 226, "入射与反射均与法线成 45°；弹性反射", 20, INK, True))
    b.append(T(70, 588, "法向分量由 v cos45° 变为 −v cos45°；", 20, BLUE, True))
    b.append(T(70, 618, "切向分量 v sin45° 保持不变。", 20, PURPLE, True))
    b.append(T(70, 648, "每个分子给器壁的冲量沿法线向外（向右）。", 19, MUTED))
    n1 = len(b)
    b.append(rect(600, 214, 456, 112, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 250, "每个分子冲量：Δp₁ = 2 m v cos45°", 21, BLUE, True))
    b.append(T(620, 286, "切向分量不变，不贡献冲量", 19, MUTED))
    b.append(rect(600, 350, 456, 132, GOLD_BG, "none", 12))
    b.append(T(620, 386, "m = 32 u ≈ 5.31×10⁻²⁶ kg", 20, GOLD, True))
    b.append(T(620, 420, "N = 10²³ 个/s，v = 500 m/s", 20, INK, True))
    b.append(T(620, 454, "F = N · 2mv cos45° ≈ 3.76 N", 21, RED, True))
    b.append(rect(600, 506, 456, 92, GREEN_BG, "none", 12))
    b.append(T(620, 538, "S = 2×10⁻⁴ m²（题面 m³ 为笔误）", 19, INK, True))
    b.append(T(620, 572, "p = F ÷ S ≈ 1.88×10⁴ Pa", 23, GREEN, True))
    b.append(T(604, 630, "若分子被吸收而非反射，冲量减半、压强减半。", 19, MUTED))
    return doc2(
        "分子以 45° 撞击器壁：冲量为什么取 2mv cos45°？",
        "每秒 10²³ 个氧分子以 500 m/s 斜撞面积 2×10⁻⁴ m² 的器壁，按弹性碰撞估算压强",
        700,
        "速度分解与反射", "".join(b[:n1]),
        "冲量与压强数量级", "".join(b[n1:]),
    )

# ---------------------------------------------------------------------------
# HW11 Q12: Fermi speed distribution
# ---------------------------------------------------------------------------
@fig("hw11-fermi-distribution.svg")
def f_hw11_q12():
    b = []
    b.append(panel(36, 148, 510, 510, "f(v) = 4πA v²（0 ≤ v ≤ v_f）", "1"))
    gx, gy, gw, gh = 104, 500, 380, 205
    b.append(arrow(gx - 14, gy, gx + gw + 22, gy, GRAY, 2.2, 10))
    b.append(arrow(gx, gy + 8, gx, gy - gh - 26, GRAY, 2.2, 10))
    b.append(T(gx + gw + 16, gy + 30, "v", 22, GRAY, True, "end"))
    b.append(T(gx - 10, 262, "f(v)（= dN ÷ dv）", 19, GRAY, True))
    vfx = gx + gw * 0.72
    ytop = gy - gh * 0.80
    n = 80
    pts_curve = [(gx + (vfx - gx) * i / n, gy - (gy - ytop) * (i / n) ** 2) for i in range(n + 1)]
    b.append(poly([(gx, gy)] + pts_curve, fill=BLUE_BG))
    b.append(polyline(pts_curve, BLUE, 3.4))
    b.append(line(vfx, gy, gx + gw, gy, RED, 4.0))
    b.append(line(vfx, gy, vfx, ytop - 14, GRAY, 1.8, dash="6 5"))
    b.append(circle(vfx, ytop, 6, fill="white", stroke=BLUE, sw=2.4))
    b.append(T(vfx, gy + 30, "v_f", 21, INK, True, "middle"))
    b.append(T((gx + vfx) / 2, gy - 48, "面积 = N（总电子数）", 20, BLUE, True, "middle"))
    b.append(T(vfx - 8, ytop - 18, "f(v_f) = 3N ÷ v_f", 18, BLUE, True, "end"))
    b.append(T(vfx + 20, gy - 30, "v > v_f：f(v) = 0", 18, RED, True))
    b.append(T(70, 226, "费米气体基态（T = 0）：电子填满到 v_f 的球", 19, INK, True))
    b.append(T(70, 592, "f(v) 先按 v² 增长、在 v_f 处骤降到零。", 19, MUTED, True))
    b.append(T(70, 622, "最高速率 v_f 称为费米速率，对应费米能。", 19, MUTED, True))
    n1 = len(b)
    b.append(rect(600, 214, 456, 108, BLUE_BG, BLUE_ST, 12))
    b.append(T(620, 250, "(1) 归一化：N = ∫₀^{v_f} 4πA v² dv", 20, BLUE, True))
    b.append(T(620, 286, "= 4πA v_f³ ÷ 3", 22, BLUE, True))
    b.append(T(604, 362, "A = 3N ÷ (4π v_f³)", 25, INK, True))
    b.append(T(604, 410, "(2) 平均动能：", 21, MUTED, True))
    b.append(T(604, 454, "ε̄ₖ = (1 ÷ N) ∫ ½ m v² · 4πA v² dv", 20, INK, True))
    b.append(T(604, 496, "= 3 m v_f² ÷ 10", 26, RED, True))
    b.append(T(604, 536, "= (3 ÷ 5) ε_F，其中 ε_F = ½ m v_f²", 21, GOLD, True))
    b.append(rect(600, 560, 462, 78, GREEN_BG, "none", 12))
    b.append(T(618, 588, "注意：本题把 f(v) 读作 dN ÷ dv，上限 v_f。", 19, GREEN, True))
    b.append(T(618, 624, "若当作概率密度，则 A = 3 ÷ (4π v_f³)。", 18, MUTED))
    return doc2(
        "费米速率分布：抛物线被 v_f 截断",
        "导体中 N 个自由电子的速率分布 f(v) = 4πAv²（0 ≤ v ≤ v_f）；求常数 A 与平均动能",
        700,
        "f(v) 的曲线与面积", "".join(b[:n1]),
        "归一化与平均动能", "".join(b[n1:]),
    )

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FIGURES:
        save(name, fn())
    print(f"wrote {len(FIGURES)} SVGs to {OUT}")
