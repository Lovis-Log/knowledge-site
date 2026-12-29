#!/usr/bin/env python3
"""Generator and truth assertions for the Python modeling teaching SVGs (图37–48).

Outputs 12 verified Chinese teaching diagrams into:
  project/public/images/visuals-python/

Run from the repository root:
  python -X utf8 project/scripts/visuals_python.py
  python -X utf8 project/scripts/visuals_python.py --only 37 40
  python -X utf8 project/scripts/visuals_python.py --truth-only

Every figure recomputes its own numerical truth with plain Python before drawing;
the same numbers label the geometry so the picture and the checked values cannot
drift apart.
"""

from __future__ import annotations

import argparse
import html
import math
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
import svg_math_text as smt  # noqa: E402

FONT_SANS = (
    "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', "
    "'Segoe UI', Helvetica, Arial, sans-serif"
)
FONT_MATH = (
    "'Cambria Math', 'STIX Two Text', 'Times New Roman', "
    "Georgia, 'Microsoft YaHei', serif"
)

C = {
    "bg": "#fbf9f5",
    "card": "#fffdf9",
    "border": "#d8d0c1",
    "divider": "#e7e1d6",
    "ink": "#1b2b45",
    "muted": "#57534c",
    "tick": "#746e64",
    "grid": "#ebe5da",
    "teal": "#1f5c73",
    "teal_bg": "#e3f0f4",
    "teal_bd": "#b9d6df",
    "rust": "#9c4a2f",
    "rust_bg": "#f6e5de",
    "rust_bd": "#dfb8a8",
    "olive": "#446338",
    "olive_bg": "#e7efe0",
    "olive_bd": "#c5d6b7",
    "gold": "#7d5a1e",
    "gold_bg": "#f3ead9",
    "gold_bd": "#dfd1b8",
    "plum": "#5c4678",
    "plum_bg": "#efeaf5",
    "plum_bd": "#d3c7e0",
    "slate": "#2b547e",
    "slate_bg": "#e4eaf2",
    "slate_bd": "#c9d5e6",
}


def fmt(v: float) -> str:
    if abs(v) < 1e-9:
        v = 0.0
    s = f"{v:.2f}"
    if "." in s:
        s = s.rstrip("0").rstrip(".")
    return s


def esc(text: str) -> str:
    return html.escape(text, quote=False)


class Svg:
    def __init__(self, width: int, height: int) -> None:
        self.width = width
        self.height = height
        self.defs: list[str] = []
        self.body: list[str] = []
        self._clip_id = 0
        self.rect(0, 0, width, height, fill=C["bg"], stroke="none")

    # --- primitives -------------------------------------------------------
    def add_clip(self, x: float, y: float, w: float, h: float, rx: float = 0) -> str:
        self._clip_id += 1
        cid = f"clip{self._clip_id}"
        self.defs.append(
            f'<clipPath id="{cid}"><rect x="{fmt(x)}" y="{fmt(y)}" '
            f'width="{fmt(w)}" height="{fmt(h)}" rx="{fmt(rx)}"/></clipPath>'
        )
        return cid

    def rect(
        self, x: float, y: float, w: float, h: float, *, rx: float = 0,
        fill: str = "none", stroke: str = "none", sw: float = 1.5,
        dash: str | None = None, opacity: float | None = None, clip: str | None = None,
    ) -> None:
        attrs = [f'x="{fmt(x)}"', f'y="{fmt(y)}"', f'width="{fmt(w)}"', f'height="{fmt(h)}"']
        if rx:
            attrs.append(f'rx="{fmt(rx)}"')
        attrs.append(f'fill="{fill}"')
        if stroke != "none":
            attrs += [f'stroke="{stroke}"', f'stroke-width="{fmt(sw)}"']
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<rect {' '.join(attrs)}/>")

    def line(
        self, x1: float, y1: float, x2: float, y2: float, *, stroke: str = C["ink"],
        sw: float = 2.0, dash: str | None = None, opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        attrs = [
            f'x1="{fmt(x1)}"', f'y1="{fmt(y1)}"', f'x2="{fmt(x2)}"', f'y2="{fmt(y2)}"',
            f'stroke="{stroke}"', f'stroke-width="{fmt(sw)}"', 'stroke-linecap="round"',
        ]
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<line {' '.join(attrs)}/>")

    def arrow(
        self, x1: float, y1: float, x2: float, y2: float, *, color: str = C["ink"],
        sw: float = 2.2, head_len: float = 10.0, head_w: float = 4.2,
        dash: str | None = None,
    ) -> None:
        dx, dy = x2 - x1, y2 - y1
        dist = math.hypot(dx, dy)
        if dist < 1e-6:
            return
        ux, uy = dx / dist, dy / dist
        bx, by = x2 - ux * head_len, y2 - uy * head_len
        self.line(x1, y1, bx, by, stroke=color, sw=sw, dash=dash)
        px, py = -uy * head_w, ux * head_w
        self.polygon(
            [(x2, y2), (bx + px, by + py), (bx - px, by - py)], fill=color
        )

    def quad_arrow(
        self, p0: tuple[float, float], ctrl: tuple[float, float], p1: tuple[float, float],
        *, color: str = C["ink"], sw: float = 2.2, head_len: float = 10.0,
        head_w: float = 4.2, dash: str | None = None,
    ) -> None:
        x0, y0 = p0
        cx, cy = ctrl
        x1, y1 = p1
        # Trim the curve just before the tip so the head is not buried.
        tx, ty = x1 - cx, y1 - cy
        tl = math.hypot(tx, ty) or 1.0
        ux, uy = tx / tl, ty / tl
        ex, ey = x1 - ux * head_len, y1 - uy * head_len
        # Quadratic segment from p0 to the trimmed endpoint (same control).
        d = f"M {fmt(x0)} {fmt(y0)} Q {fmt(cx)} {fmt(cy)} {fmt(ex)} {fmt(ey)}"
        attrs = [f'd="{d}"', 'fill="none"', f'stroke="{color}"', f'stroke-width="{fmt(sw)}"',
                 'stroke-linecap="round"']
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f"<path {' '.join(attrs)}/>")
        bx, by = x1 - ux * head_len, y1 - uy * head_len
        px, py = -uy * head_w, ux * head_w
        self.polygon([(x1, y1), (bx + px, by + py), (bx - px, by - py)], fill=color)

    def circle(
        self, cx: float, cy: float, r: float, *, fill: str = C["card"],
        stroke: str = C["ink"], sw: float = 2.0, opacity: float | None = None,
    ) -> None:
        attrs = [f'cx="{fmt(cx)}"', f'cy="{fmt(cy)}"', f'r="{fmt(r)}"', f'fill="{fill}"']
        if stroke != "none":
            attrs += [f'stroke="{stroke}"', f'stroke-width="{fmt(sw)}"']
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        self.body.append(f"<circle {' '.join(attrs)}/>")

    def polygon(
        self, pts: list[tuple[float, float]], *, fill: str = "none",
        stroke: str = "none", sw: float = 1.8, opacity: float | None = None,
        dash: str | None = None,
    ) -> None:
        pstr = " ".join(f"{fmt(x)},{fmt(y)}" for x, y in pts)
        attrs = [f'points="{pstr}"', f'fill="{fill}"']
        if stroke != "none":
            attrs += [f'stroke="{stroke}"', f'stroke-width="{fmt(sw)}"',
                      'stroke-linejoin="round"']
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f"<polygon {' '.join(attrs)}/>")

    def path(
        self, d: str, *, fill: str = "none", stroke: str = C["ink"], sw: float = 2.4,
        dash: str | None = None, opacity: float | None = None,
    ) -> None:
        attrs = [f'd="{d}"', f'fill="{fill}"']
        if stroke != "none":
            attrs += [f'stroke="{stroke}"', f'stroke-width="{fmt(sw)}"',
                      'stroke-linecap="round"', 'stroke-linejoin="round"']
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        self.body.append(f"<path {' '.join(attrs)}/>")

    # --- text -------------------------------------------------------------
    def text(
        self, x: float, y: float, content: str, *, size: float = 22,
        fill: str | None = None, weight: str = "400", anchor: str = "start",
        rich: bool = False, italic: bool = False, math_font: bool = False,
        halo: str | None = None, halo_width: float = 4.0,
    ) -> None:
        fill = fill or C["ink"]
        use_rich = rich or smt.has_rich_math(content, slash_fractions=True)
        if use_rich:
            ff = FONT_MATH if math_font else FONT_SANS
            self.body.append(
                smt.render_math_text(
                    content, x=x, y=y, size=size, fill=fill, weight=weight,
                    anchor=anchor, font_family=ff, italic=italic, halo=halo,
                    halo_width=halo_width, slash_fractions=True,
                )
            )
            return
        attrs = [
            f'x="{fmt(x)}"', f'y="{fmt(y)}"', f'font-size="{fmt(size)}"',
            f'fill="{fill}"', f'font-weight="{weight}"', f'text-anchor="{anchor}"',
            f'font-family="{FONT_SANS}"',
        ]
        if italic:
            attrs.append('font-style="italic"')
        if halo:
            attrs += ['paint-order="stroke"', f'stroke="{halo}"',
                      f'stroke-width="{fmt(halo_width)}"', 'stroke-linejoin="round"']
        self.body.append(f"<text {' '.join(attrs)}>{esc(content)}</text>")

    def badge(
        self, x: float, y: float, label: str, *, bg: str = C["teal_bg"],
        fg: str = C["teal"], bd: str = C["teal_bd"], size: float = 20,
        height: float = 34, pad_x: float = 16, anchor: str = "start",
        weight: str = "700",
    ) -> float:
        rich = smt.has_rich_math(label, slash_fractions=True)
        if rich:
            height = max(height, 46)
        w = max(height, smt.estimate_visual_width(label, size, weight == "700") + 2 * pad_x)
        bx = x if anchor == "start" else (x - w / 2 if anchor == "middle" else x - w)
        self.rect(bx, y, w, height, rx=min(17, height / 2), fill=bg, stroke=bd, sw=1.4)
        self.text(bx + w / 2, y + height * 0.72, label, size=size, fill=fg,
                  weight=weight, anchor="middle")
        return w

    def header(self, tag: str, title: str, subtitle: str, tag_color: str = "teal") -> float:
        self.badge(36, 24, tag, bg=C[f"{tag_color}_bg"], fg=C[tag_color],
                   bd=C[f"{tag_color}_bd"], size=20, height=34)
        self.text(36, 102, title, size=38, fill=C["ink"], weight="700")
        self.text(36, 140, subtitle, size=23, fill=C["muted"])
        self.line(36, 157, self.width - 36, 157, stroke=C["border"], sw=1.5)
        return 172.0

    def card(
        self, x: float, y: float, w: float, h: float, title: str, *,
        title_color: str = C["teal"], title_size: float = 24, num: str | None = None,
    ) -> None:
        self.rect(x, y, w, h, rx=14, fill=C["card"], stroke=C["border"], sw=1.6)
        tx = x + 22
        if num:
            self.rect(x + 18, y + 12, 34, 30, rx=15, fill=C["gold_bg"], stroke="none")
            self.text(x + 35, y + 34, num, size=20, fill=C["gold"], weight="700", anchor="middle")
            tx = x + 62
        self.text(tx, y + 38, title, size=title_size, fill=title_color, weight="700")
        self.line(x + 18, y + 52, x + w - 18, y + 52, stroke=C["divider"], sw=1.4)

    def note_box(
        self, x: float, y: float, w: float, h: float, lines: list[str], *,
        fill: str = C["olive_bg"], stroke: str = C["olive_bd"],
        text_color: str | None = None, size: float = 20, line_h: float = 30,
        weight: str = "400",
    ) -> None:
        self.rect(x, y, w, h, rx=10, fill=fill, stroke=stroke, sw=1.4)
        tc = text_color or C["ink"]
        total = (len(lines) - 1) * line_h
        first_y = y + h / 2 - total / 2 + size * 0.34
        for i, line in enumerate(lines):
            self.text(x + 16, first_y + i * line_h, line, size=size, fill=tc, weight=weight)

    def footer_notes(
        self, y: float, bullets: list[str], *, accent: str = C["teal"],
        size: float = 21, line_h: float | None = None,
    ) -> float:
        rich = any(smt.has_rich_math(f"• {b}", slash_fractions=True) for b in bullets)
        lh = line_h or (41 if rich else 35)
        box_h = 52 + len(bullets) * lh + 10
        if y + box_h > self.height - 4:
            raise AssertionError(f"footer bottom {y + box_h} exceeds canvas height {self.height}")
        self.rect(36, y, self.width - 72, box_h, rx=14, fill=C["gold_bg"],
                  stroke=C["gold_bd"], sw=1.6)
        self.rect(52, y + 16, 7, box_h - 32, rx=3.5, fill=accent, stroke="none")
        self.text(74, y + 40, "读图要点", size=24, fill=accent, weight="700")
        for i, b in enumerate(bullets):
            self.text(74, y + 76 + i * lh, f"• {b}", size=size, fill=C["ink"])
        return y + box_h

    def render(self) -> str:
        defs = f"<defs>{''.join(self.defs)}</defs>" if self.defs else ""
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'viewBox="0 0 {self.width} {self.height}" '
            f'width="{self.width}" height="{self.height}" '
            f'role="img" lang="zh-CN">'
            f"{defs}{''.join(self.body)}</svg>"
        )


# ===========================================================================
# Truth helpers
# ===========================================================================


def _check(cond: bool, message: str) -> None:
    if not cond:
        raise AssertionError(message)


def _simpson(f, a: float, b: float, n: int) -> float:
    """Composite Simpson with 2n subintervals."""
    h = (b - a) / (2 * n)
    s = f(a) + f(b)
    for i in range(1, 2 * n):
        s += (4 if i % 2 else 2) * f(a + i * h)
    return s * h / 3.0


def _trapezoid(f, a: float, b: float, n: int) -> float:
    h = (b - a) / n
    s = 0.5 * (f(a) + f(b))
    for i in range(1, n):
        s += f(a + i * h)
    return s * h


def _median(values: list[float]) -> float:
    xs = sorted(values)
    n = len(xs)
    return xs[n // 2] if n % 2 else (xs[n // 2 - 1] + xs[n // 2]) / 2.0


# ===========================================================================
# 图37：对象引用 vs 复制（第 1 章 1.3 复合数据类型）
# ===========================================================================


def fig37() -> str:
    # Truth: alias vs shallow copy, verified cell by cell.
    a = [10, 20, 30]
    b = a
    b[1] = 99
    _check(a == [10, 99, 30] and b == [10, 99, 30], "alias should share mutation")
    _check(a is b, "b = a must keep object identity")
    c = [10, 20, 30]
    d = c.copy()
    d[1] = 99
    _check(c == [10, 20, 30] and d == [10, 99, 30], "copy should isolate mutation")
    _check(c is not d, "copy must create a new list")
    nested = [[1, 2], 3]
    shallow = nested.copy()
    shallow[0][0] = 7
    _check(nested == [[7, 2], 3], "shallow copy still shares the inner list")

    svg = Svg(1120, 860)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 1 章 1.3 复合数据类型",
        "b = a 只是贴了第二个标签，copy() 才新建列表",
        "同一初始列表 [10, 20, 30]：对比 b = a 与 d = c.copy()，再把第 1 格改为 99",
    )

    # ------------------------- Panel 1: alias ------------------------------
    px, pw, ph = 36, 514, 498
    svg.card(px, y0, pw, ph, "① b = a：两个名字共享同一个列表", title_color=C["teal"], title_size=23)

    def var_box(x: float, y: float, name: str, sub: str) -> None:
        svg.rect(x, y, 94, 50, rx=8, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1.6)
        svg.text(x + 20, y + 32, name, size=22, fill=C["ink"], weight="700")
        svg.text(x + 60, y + 31, sub, size=18, fill=C["slate"])

    def list_obj(
        x: float, y: float, label: str, values: list[int], changed: int | None,
        *, cell_w: float = 80, cell_h: float = 60,
    ) -> None:
        svg.text(x, y - 14, label, size=19, fill=C["muted"])
        for i, v in enumerate(values):
            cx = x + i * (cell_w + 2)
            hot = changed == i
            svg.rect(cx, y, cell_w, cell_h, rx=6,
                     fill=C["rust_bg"] if hot else C["teal_bg"],
                     stroke=C["rust"] if hot else C["teal_bd"],
                     sw=2.4 if hot else 1.6)
            svg.text(cx + cell_w / 2, y + 38, str(v), size=23,
                     fill=C["rust"] if hot else C["ink"], weight="700", anchor="middle")
            if hot:
                svg.text(cx + cell_w / 2, y + cell_h + 20, "改", size=19,
                         fill=C["rust"], weight="700", anchor="middle")

    # Panel 1 variables and shared object
    svg.text(px + 28, y0 + 84, "变量区", size=19, fill=C["muted"])
    var_box(px + 28, y0 + 96, "a", "→")
    var_box(px + 28, y0 + 168, "b", "→")
    # object at right of variables
    ox = px + 214
    oy = y0 + 126
    svg.arrow(px + 124, y0 + 121, ox - 4, oy + 16, color=C["slate"], sw=2.2)
    svg.arrow(px + 124, y0 + 193, ox - 4, oy + 42, color=C["slate"], sw=2.2)
    svg.text(px + 146, y0 + 110, "引用", size=18, fill=C["slate"])
    list_obj(ox, oy, "对象 #1　id 相同", [10, 99, 30], changed=1, cell_w=76, cell_h=56)
    svg.text(px + 28, y0 + 286, "执行 b[1] = 99（原地改写对象 #1 的第 1 格）：", size=21,
             fill=C["ink"], weight="700")

    # cell-by-cell check grid
    def check_grid(x: float, y: float, rows: list[tuple[str, list[int], int | None]]) -> None:
        svg.text(x, y - 10, "逐格核对（print 输出）", size=19, fill=C["muted"])
        cw, ch = 78, 36
        for r, (name, vals, hot) in enumerate(rows):
            yy = y + r * (ch + 8)
            svg.rect(x, yy, 44, ch, rx=6, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1.2)
            svg.text(x + 22, yy + 25, name, size=20, fill=C["slate"], weight="700", anchor="middle")
            for i, v in enumerate(vals):
                cx = x + 50 + i * (cw + 4)
                svg.rect(cx, yy, cw, ch, rx=6,
                         fill=C["rust_bg"] if hot == i else C["card"],
                         stroke=C["rust"] if hot == i else C["border"],
                         sw=2.0 if hot == i else 1.2)
                svg.text(cx + cw / 2, yy + 25, str(v), size=21,
                         fill=C["rust"] if hot == i else C["ink"],
                         weight="700" if hot == i else "400", anchor="middle")

    check_grid(px + 28, y0 + 322, [("a", a, 1), ("b", b, 1)])
    svg.note_box(px + 28, y0 + 408, pw - 56, 68, [
        "b = a：只复制引用（地址），不复制元素",
        "a is b → True：改 b 的第 1 格等于改 a 的第 1 格",
    ], fill=C["teal_bg"], stroke=C["teal_bd"], size=19, line_h=27)

    # ------------------------- Panel 2: copy -------------------------------
    px2 = 570
    svg.card(px2, y0, pw, ph, "② d = c.copy()：新建列表，逐格复制", title_color=C["rust"], title_size=23)
    svg.text(px2 + 28, y0 + 84, "变量区", size=19, fill=C["muted"])
    var_box(px2 + 28, y0 + 96, "c", "→")
    var_box(px2 + 28, y0 + 186, "d", "→")
    ox2 = px2 + 214
    svg.arrow(px2 + 124, y0 + 121, ox2 - 4, y0 + 121, color=C["slate"], sw=2.2)
    svg.arrow(px2 + 124, y0 + 211, ox2 - 4, y0 + 211, color=C["slate"], sw=2.2)
    svg.text(px2 + 146, y0 + 110, "引用", size=18, fill=C["slate"])
    list_obj(ox2, y0 + 96, "对象 #2　id 不同", c, changed=None, cell_w=76, cell_h=48)
    list_obj(ox2, y0 + 186, "对象 #3　id 不同", d, changed=1, cell_w=76, cell_h=48)
    svg.text(px2 + 28, y0 + 282, "执行 d[1] = 99（只改对象 #3 的第 1 格）：", size=21,
             fill=C["ink"], weight="700")
    check_grid(px2 + 28, y0 + 316, [("c", c, None), ("d", d, 1)])
    svg.note_box(px2 + 28, y0 + 416, pw - 56, 70, [
        "d = c.copy()（或 c[:]）新建对象并逐格复制",
        "c is d → False：改 d 不影响 c，c 仍是 [10, 20, 30]",
    ], fill=C["rust_bg"], stroke=C["rust_bd"], size=19, line_h=27)

    svg.footer_notes(688, [
        f"b = a 后只有一个列表对象；b[1] = 99 原地改写它，所以 a 与 b 的第 1 格同时变成 99。",
        f"copy() 或切片 c[:] 新建外层列表并逐格复制值：改 d 不影响 c；is 比地址，== 比逐格的值。",
        f"注意浅拷贝：若元素本身是列表（如 [1, 2]），复制后内层列表仍共享，需用 copy.deepcopy 才完全独立。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图38：五库数据流（第 2 章 2.0）
# ===========================================================================


def fig38() -> str:
    raw = [
        {"学号": 1, "身高": 150.0, "体重": 45.0},
        {"学号": 2, "身高": 162.0, "体重": None},
        {"学号": 3, "身高": 168.0, "体重": 58.0},
        {"学号": 4, "身高": 175.0, "体重": 62.0},
    ]
    rows, cols = len(raw), 3
    missing = sum(1 for r in raw if r["体重"] is None)
    _check((rows, cols) == (4, 3) and missing == 1, "raw shape/missing must be (4, 3)/1")
    present = [r["体重"] for r in raw if r["体重"] is not None]
    mean_w = sum(present) / len(present)
    _check(abs(mean_w - 55.0) < 1e-12, "mean weight must be 55.0")
    clean = [dict(r, 体重=(mean_w if r["体重"] is None else r["体重"])) for r in raw]
    arr = [(r["身高"], r["体重"]) for r in clean]
    _check(len(arr) == 4 and len(arr[0]) == 2, "design matrix shape must be (4, 2)")
    bmi = [w / (h / 100.0) ** 2 for h, w in arr]
    bmi_r = [round(v, 2) for v in bmi]
    _check(bmi_r == [20.0, 20.96, 20.55, 20.24], f"BMI mismatch: {bmi_r}")

    svg = Svg(1120, 894)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 2 章 2.0 五库数据流",
        "五个库串成一条数据流：4 行小数据从读入走到作图",
        "4 行学生记录走完读入、清洗、数组计算到作图，每步标出形状与缺失个数",
    )

    card_y, card_w, card_h = y0, 242, 300
    xs = [36, 305, 574, 843]
    titles = ["① 读入", "② 清洗", "③ 数组计算", "④ 作图"]
    tcolors = [C["teal"], C["gold"], C["slate"], C["rust"]]
    for x, title, tc in zip(xs, titles, tcolors):
        svg.rect(x, card_y, card_w, card_h, rx=14, fill=C["card"], stroke=C["border"], sw=1.6)
        svg.text(x + 18, card_y + 36, title, size=24, fill=tc, weight="700")
        svg.line(x + 16, card_y + 50, x + card_w - 16, card_y + 50, stroke=C["divider"], sw=1.4)

    headers = ["学号", "身高", "体重"]

    # Stage 1: read
    x = xs[0]
    svg.text(x + 18, card_y + 80, "CSV → DataFrame", size=19, fill=C["muted"])
    svg.badge(x + 18, card_y + 92, "shape = (4, 3)", bg=C["teal_bg"], fg=C["teal"], bd=C["teal_bd"], size=19)
    tx, ty, cw, ch = x + 34, card_y + 146, 54, 24
    for c, htxt in enumerate(headers):
        svg.rect(tx + c * cw, ty, cw, ch, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1)
        svg.text(tx + c * cw + cw / 2, ty + 18, htxt, size=18, fill=C["slate"], anchor="middle")
    for r, row in enumerate(raw):
        for c, key in enumerate(headers):
            yy = ty + (r + 1) * ch
            is_missing = key == "体重" and row[key] is None
            val = "NaN" if is_missing else str(int(row[key]))
            svg.rect(tx + c * cw, yy, cw, ch, fill=C["rust_bg"] if is_missing else C["card"],
                     stroke=C["rust"] if is_missing else C["border"], sw=1.8 if is_missing else 1)
            svg.text(tx + c * cw + cw / 2, yy + 18, val, size=18,
                     fill=C["rust"] if is_missing else C["ink"],
                     weight="700" if is_missing else "400", anchor="middle")
    svg.text(x + 18, card_y + 288, "缺失：1 个（第 2 行体重）", size=18.5, fill=C["rust"], weight="700")

    # Stage 2: clean
    x = xs[1]
    svg.text(x + 18, card_y + 80, "缺失 → 均值填补", size=19, fill=C["muted"])
    svg.badge(x + 18, card_y + 92, "shape = (4, 3)", bg=C["gold_bg"], fg=C["gold"], bd=C["gold_bd"], size=19)
    svg.rect(x + 18, card_y + 142, card_w - 36, 70, rx=10, fill=C["gold_bg"], stroke=C["gold_bd"], sw=1.4)
    svg.text(x + card_w / 2, card_y + 174, r"\frac{45+58+62}{3}=55.0", size=22, fill=C["ink"],
             weight="700", anchor="middle", rich=True, math_font=True)
    svg.text(x + card_w / 2, card_y + 200, "第 2 行 NaN → 55.0", size=18.5, fill=C["gold"],
             weight="700", anchor="middle")
    svg.text(x + 18, card_y + 246, "缺失值：1 个 → 0 个", size=19, fill=C["olive"], weight="700")

    # Stage 3: array compute
    x = xs[2]
    svg.text(x + 18, card_y + 80, "两列转数组算 BMI", size=19, fill=C["muted"])
    svg.badge(x + 18, card_y + 92, "shape (4, 2) → (4,)", bg=C["slate_bg"], fg=C["slate"], bd=C["slate_bd"], size=19)
    svg.rect(x + 18, card_y + 142, card_w - 36, 54, rx=10, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1.4)
    svg.text(x + card_w / 2, card_y + 178, r"\frac{10000w}{h²}", size=22, fill=C["ink"],
             weight="700", anchor="middle", rich=True, math_font=True)
    svg.text(x + 18, card_y + 228, "4 行同时算得：", size=18.5, fill=C["muted"])
    svg.text(x + 18, card_y + 254, "[20.00, 20.96,", size=18.5, fill=C["ink"], weight="700")
    svg.text(x + 18, card_y + 280, "20.55, 20.24]", size=18.5, fill=C["ink"], weight="700")

    # Stage 4: plot
    x = xs[3]
    svg.text(x + 18, card_y + 80, "学号 × BMI 作图", size=19, fill=C["muted"])
    svg.badge(x + 18, card_y + 92, "x (4,)　y (4,)", bg=C["rust_bg"], fg=C["rust"], bd=C["rust_bd"], size=19)
    gx, gy, gw, gh = x + 24, card_y + 146, 194, 74
    svg.rect(gx, gy, gw, gh, rx=6, fill=C["bg"], stroke=C["divider"], sw=1.2)
    ymin, ymax = 19.6, 21.2
    pts = []
    for i, v in enumerate(bmi):
        px = gx + 18 + i * (gw - 36) / 3
        py = gy + gh - 10 - (v - ymin) / (ymax - ymin) * (gh - 22)
        pts.append((px, py))
    for a, b in zip(pts, pts[1:]):
        svg.line(a[0], a[1], b[0], b[1], stroke=C["rust"], sw=2.4)
    for i, (px, py) in enumerate(pts):
        if i == 1:
            svg.circle(px, py, 5.5, fill=C["card"], stroke=C["rust"], sw=2.4)
        else:
            svg.circle(px, py, 5, fill=C["rust"], stroke=C["rust"], sw=1)
    svg.text(x + 18, card_y + 246, "→ 折线图（4 个点）", size=18.5, fill=C["ink"], weight="700")
    svg.text(x + 18, card_y + 274, "第 2 点来自填补值 55.0", size=18, fill=C["muted"])

    # arrows between cards
    for i in range(3):
        ax = xs[i] + card_w + 5
        ay = card_y + 150
        svg.arrow(ax, ay, ax + 16, ay, color=C["muted"], sw=2.2, head_len=8, head_w=4)

    # ------------------------- bottom row --------------------------------
    by, bh = 486, 212
    svg.rect(36, by, 620, bh, rx=14, fill=C["card"], stroke=C["border"], sw=1.6)
    svg.text(58, by + 34, "同一份数据的两次快照：缺失 → 填补", size=23, fill=C["teal"], weight="700")
    svg.line(54, by + 48, 638, by + 48, stroke=C["divider"], sw=1.4)

    def mini_table(x0: float, y0_: float, title: str, data: list[dict], cleaned: bool) -> None:
        svg.text(x0, y0_ - 8, title, size=18.5, fill=C["muted"], weight="700")
        cw2, ch2 = 56, 24
        for c, htxt in enumerate(headers):
            svg.rect(x0 + c * cw2, y0_, cw2, ch2, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1)
            svg.text(x0 + c * cw2 + cw2 / 2, y0_ + 18, htxt, size=18, fill=C["slate"], anchor="middle")
        for r, row in enumerate(data):
            for c, key in enumerate(headers):
                yy = y0_ + (r + 1) * ch2
                is_missing = key == "体重" and row[key] is None
                is_filled = cleaned and key == "体重" and r == 1
                val = "NaN" if is_missing else str(int(row[key]))
                svg.rect(x0 + c * cw2, yy, cw2, ch2,
                         fill=(C["rust_bg"] if is_missing else (C["olive_bg"] if is_filled else C["card"])),
                         stroke=(C["rust"] if is_missing else (C["olive"] if is_filled else C["border"])),
                         sw=1.8 if (is_missing or is_filled) else 1)
                svg.text(x0 + c * cw2 + cw2 / 2, yy + 18, val, size=18,
                         fill=(C["rust"] if is_missing else (C["olive"] if is_filled else C["ink"])),
                         weight="700" if (is_missing or is_filled) else "400", anchor="middle")

    mini_table(64, by + 80, "读入后：shape (4, 3)，缺失 1", raw, cleaned=False)
    mini_table(404, by + 80, "填补后：shape (4, 3)，缺失 0", clean, cleaned=True)
    svg.arrow(250, by + 142, 386, by + 142, color=C["gold"], sw=2.4, head_len=9, head_w=4)
    svg.text(264, by + 128, "均值 55.0", size=18, fill=C["gold"], weight="700")

    # Right: BMI line chart
    svg.rect(676, by, 408, bh, rx=14, fill=C["card"], stroke=C["border"], sw=1.6)
    svg.text(698, by + 34, "作图：学号–BMI（4 个点）", size=23, fill=C["rust"], weight="700")
    svg.line(694, by + 48, 1066, by + 48, stroke=C["divider"], sw=1.4)
    cx0, cy0, cw3, ch3 = 742, by + 64, 300, 108
    svg.arrow(cx0 - 8, cy0 + ch3, cx0 + cw3 + 8, cy0 + ch3, color=C["muted"], sw=1.8, head_len=8, head_w=3.5)
    svg.arrow(cx0 - 8, cy0 + ch3, cx0 - 8, cy0 - 8, color=C["muted"], sw=1.8, head_len=8, head_w=3.5)
    y_min, y_max = 19.6, 21.2
    for tv, label in [(20.0, "20"), (21.0, "21")]:
        tyv = cy0 + ch3 - (tv - y_min) / (y_max - y_min) * ch3
        svg.line(cx0 - 8, tyv, cx0 + cw3, tyv, stroke=C["grid"], sw=1.0)
        svg.text(cx0 - 16, tyv + 7, label, size=18, fill=C["tick"], anchor="end")
    pts2 = []
    for i, v in enumerate(bmi):
        px = cx0 + 42 + i * (cw3 - 84) / 3
        py = cy0 + ch3 - (v - y_min) / (y_max - y_min) * ch3
        pts2.append((px, py))
        svg.text(px, cy0 + ch3 + 24, str(i + 1), size=18, fill=C["tick"], anchor="middle")
    for a, b in zip(pts2, pts2[1:]):
        svg.line(a[0], a[1], b[0], b[1], stroke=C["rust"], sw=2.8)
    for i, (px, py) in enumerate(pts2):
        if i == 1:
            svg.circle(px, py, 6, fill=C["card"], stroke=C["rust"], sw=2.6)
        else:
            svg.circle(px, py, 5.2, fill=C["rust"], stroke=C["rust"], sw=1)
    svg.text(pts2[1][0] + 10, pts2[1][1] - 8, "填补点", size=18, fill=C["rust"], weight="700")

    svg.footer_notes(714, [
        "形状 (4, 3) 表示 4 行 × 3 列；读入时第 2 行体重为 NaN，缺失值共 1 个，不能直接参与计算。",
        "用其余 3 个体重的均值 55.0 填补后，形状仍是 (4, 3)，缺失降为 0；取两列转 ndarray 得 shape (4, 2)。",
        "BMI 按体重与身高平方逐行计算得 shape (4,)，Matplotlib 画出 4 点折线；学号 2 的点由填补值算得。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图39：数值积分粗/细网格对照（第 3 章 3.5 数值解）
# ===========================================================================


def fig39() -> str:
    def f(x: float) -> float:
        return math.sin(math.sqrt(math.cos(x) + x * x))

    ref = _simpson(f, 0.0, 1.0, 50000)
    _check(abs(ref - 0.8803354170924642) < 1e-11, "reference integral drifted")
    coarse = _trapezoid(f, 0.0, 1.0, 2)
    fine = _trapezoid(f, 0.0, 1.0, 16)
    _check(abs(coarse - 0.8835378005868243) < 1e-12, "n=2 trapezoid drifted")
    _check(abs(fine - 0.8803846210476056) < 1e-12, "n=16 trapezoid drifted")
    err_c = coarse - ref
    err_f = fine - ref
    _check(err_c > 0 and err_f > 0 and err_f < err_c / 50, "trapezoid errors should shrink")
    ratio = err_c / err_f

    svg = Svg(1120, 880)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 3 章 3.5 数值解",
        "数值积分：粗网格与细网格的面积误差对照",
        "同一曲线 f(x) = sin√z（z = cos x + x²）在 [0, 1] 上，比较梯形法 n=2 与 n=16 的近似面积",
        "teal",
    )

    def draw_panel(x: float, title: str, n: int, approx: float, err: float, accent: str, num: str) -> None:
        pw, ph = 514, 360
        svg.card(x, y0, pw, ph, title, title_color=accent, title_size=23, num=num)
        px0, py0, pw0, ph0 = x + 76, y0 + 70, 406, 184
        xmin, xmax, ymin, ymax = 0.0, 1.0, 0.80, 0.97
        svg.rect(px0, py0, pw0, ph0, rx=6, fill=C["bg"], stroke=C["divider"], sw=1.2)
        sx = lambda t: px0 + (t - xmin) / (xmax - xmin) * pw0
        sy = lambda v: py0 + ph0 - (v - ymin) / (ymax - ymin) * ph0
        for v in (0.80, 0.85, 0.90, 0.95):
            yy = sy(v)
            svg.line(px0, yy, px0 + pw0, yy, stroke=C["grid"], sw=1.0)
            svg.text(px0 - 10, yy + 7, f"{v:.2f}", size=18, fill=C["tick"], anchor="end")
        for t in (0.0, 0.5, 1.0):
            xx = sx(t)
            svg.line(xx, py0 + ph0, xx, py0 + ph0 + 6, stroke=C["muted"], sw=1.6)
            svg.text(xx, py0 + ph0 + 26, f"{t:.1f}", size=18, fill=C["tick"], anchor="middle")
        h = 1.0 / n
        for i in range(n):
            xa, xb = i * h, (i + 1) * h
            poly = [
                (sx(xa), sy(ymin)), (sx(xa), sy(f(xa))),
                (sx(xb), sy(f(xb))), (sx(xb), sy(ymin)),
            ]
            svg.polygon(poly, fill=C["teal_bg"] if accent == C["teal"] else C["rust_bg"],
                        stroke="none", opacity=0.85)
            svg.line(sx(xa), sy(f(xa)), sx(xb), sy(f(xb)), stroke=accent, sw=2.2)
            svg.line(sx(xa), sy(f(xa)), sx(xa), sy(ymin), stroke=accent, sw=1.2, opacity=0.75)
        svg.line(sx(1.0), sy(f(1.0)), sx(1.0), sy(ymin), stroke=accent, sw=1.2, opacity=0.75)
        pts = []
        steps = 240
        for j in range(steps + 1):
            t = j / steps
            pts.append((sx(t), sy(f(t))))
        d = "M " + " L ".join(f"{fmt(a)} {fmt(b)}" for a, b in pts)
        svg.path(d, fill="none", stroke=C["ink"], sw=3.2)
        svg.text(px0 + 12, py0 + 26, "y = f(x)", size=20, fill=C["ink"], weight="700")
        svg.text(px0 + pw0 - 10, py0 + 26, f"n = {n} 等分", size=19, fill=accent, weight="700", anchor="end")
        svg.text(px0 + pw0 - 10, py0 + ph0 - 10, "纵轴从 0.80 起", size=18, fill=C["muted"],
                 anchor="end", halo=C["bg"], halo_width=4)
        svg.line(x + 18, y0 + 296, x + pw - 18, y0 + 296, stroke=C["divider"], sw=1.2)
        svg.text(x + 22, y0 + 322, f"近似值 I = {approx:.9f}", size=20.5, fill=C["ink"], weight="700")
        svg.text(x + 22, y0 + 350, f"误差 I − I* = {err:+.6f}", size=20, fill=C["rust"], weight="700")

    draw_panel(36, "① 粗网格：n = 2（2 个梯形）", 2, coarse, err_c, C["rust"], "①")
    draw_panel(570, "② 细网格：n = 16（16 个梯形）", 16, fine, err_f, C["teal"], "②")

    cy, chh = 548, 160
    svg.rect(36, cy, 1048, chh, rx=14, fill=C["card"], stroke=C["border"], sw=1.6)
    svg.text(58, cy + 34, "③ 对照参考值：网格加密，误差显著缩小", size=23, fill=C["teal"], weight="700")
    svg.line(54, cy + 48, 1066, cy + 48, stroke=C["divider"], sw=1.4)
    boxes = [
        ("参考值 I*（高精度）", f"{ref:.9f}", "作为真值基准", C["ink"], C["slate_bg"], C["slate_bd"]),
        ("粗网格 n=2 近似值", f"{coarse:.9f}", f"误差 +{err_c:.6f}（约 {err_c / ref * 100:.2f}%）", C["rust"], C["rust_bg"], C["rust_bd"]),
        ("细网格 n=16 近似值", f"{fine:.9f}", f"误差 +{err_f:.6f}（粗网格的 1/{ratio:.0f}）", C["olive"], C["olive_bg"], C["olive_bd"]),
    ]
    bw = 322
    for i, (lab, val, sub, col, bg, bd) in enumerate(boxes):
        bx = 56 + i * (bw + 14)
        svg.rect(bx, cy + 60, bw, 86, rx=10, fill=bg, stroke=bd, sw=1.4)
        svg.text(bx + 14, cy + 86, lab, size=18.5, fill=C["muted"], weight="700")
        svg.text(bx + 14, cy + 114, val, size=22, fill=col, weight="700")
        svg.text(bx + 14, cy + 137, sub, size=18, fill=col)

    svg.footer_notes(724, [
        "两幅图共用同一坐标范围、同一曲线与同一参考值；曲线与横轴之间的阴影就是梯形法累加出的近似面积。",
        "两幅图都略大于参考值：本例曲线向上凸，梯形顶边高于曲线；n=16 的误差约为 n=2 的 1/65。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图40：均值与中位数对离群值的敏感度（第 4 章 4.2 描述性统计）
# ===========================================================================


def fig40() -> str:
    base = [72, 75, 78, 80, 82, 85, 88]
    outlier = 200
    with_out = base + [outlier]
    mean_base = sum(base) / len(base)
    mean_out = sum(with_out) / len(with_out)
    med_base = _median(base)
    med_out = _median(with_out)
    _check((sum(base), sum(with_out)) == (560, 760), "sums must be 560 and 760")
    _check((mean_base, mean_out, med_base, med_out) == (80.0, 95.0, 80.0, 81.0), "mean/median mismatch")
    _check(abs((mean_out - mean_base) - 15.0) < 1e-12 and abs((med_out - med_base) - 1.0) < 1e-12, "shifts")

    svg = Svg(1120, 880)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 4 章 4.2 描述性统计",
        "加入一个离群值 200：均值被拉走，中位数几乎不动",
        "同一组 7 个数在增加离群值前后并列，用同一条数轴对照均值与中位数的变化",
        "rust",
    )

    px, py, pw, ph = 36, y0, 1048, 514
    svg.rect(px, py, pw, ph, rx=14, fill=C["card"], stroke=C["border"], sw=1.6)
    svg.text(px + 24, py + 38, "同一组数据的「加离群值前 / 后」对照（共用数轴）", size=24,
             fill=C["teal"], weight="700")
    svg.line(px + 20, py + 52, px + pw - 20, py + 52, stroke=C["divider"], sw=1.4)

    x_min, x_max = 60.0, 210.0
    ax_x0, ax_x1 = 120.0, 1030.0

    def sx(v: float) -> float:
        return ax_x0 + (v - x_min) / (x_max - x_min) * (ax_x1 - ax_x0)

    top_y = py + 64
    axis_y = py + 386
    # vertical reference lines
    svg.line(sx(80), top_y, sx(80), axis_y, stroke=C["muted"], sw=1.8, dash="8,6", opacity=0.85)
    svg.line(sx(95), top_y, sx(95), axis_y, stroke=C["rust"], sw=2.6)
    svg.line(sx(81), py + 218, sx(81), axis_y, stroke=C["teal"], sw=2.8)

    # Row 1: before
    r1y = py + 104
    svg.text(px + 26, r1y, "原始 7 个数", size=22, fill=C["ink"], weight="700")
    svg.text(px + 216, r1y, "n = 7　均值 = 中位数 = 80.0", size=20, fill=C["muted"])
    for i, v in enumerate(base):
        dy = 14 if i % 2 == 0 else -14
        svg.circle(sx(v), r1y + 30 + dy, 6.2, fill=C["teal"], stroke=C["card"], sw=1.5)

    # Row 2: after
    r2y = py + 222
    svg.text(px + 26, r2y, "加入离群值 200", size=22, fill=C["rust"], weight="700")
    svg.text(px + 216, r2y, "n = 8　均值 95.0（+15.0）　中位数 81.0（+1.0）", size=20, fill=C["ink"])
    for i, v in enumerate(with_out):
        dy = 14 if i % 2 == 0 else -14
        hot = v == outlier
        svg.circle(sx(v), r2y + 30 + dy, 7.0 if hot else 6.2,
                   fill=C["rust"] if hot else C["teal"], stroke=C["card"], sw=1.5)
    svg.text(sx(outlier), r2y - 20, "离群值 200", size=20, fill=C["rust"], weight="700", anchor="end")
    svg.line(sx(80), r2y + 66, sx(81), r2y + 66, stroke=C["teal"], sw=2.4)
    svg.text(sx(81) + 12, r2y + 74, "中位数 81.0（+1.0）", size=19, fill=C["teal"], weight="700")
    ay = r2y + 110
    svg.arrow(sx(80) + 4, ay, sx(95) - 4, ay, color=C["rust"], sw=2.2, head_len=8, head_w=3.8)
    svg.text((sx(80) + sx(95)) / 2, ay - 8, "均值 +15.0", size=19, fill=C["rust"],
             weight="700", anchor="middle")

    # legend box
    lx, ly, lw, lh = px + 500, py + 62, 528, 124
    svg.rect(lx, ly, lw, lh, rx=10, fill=C["card"], stroke=C["border"], sw=1.4)
    rows = [
        (C["muted"], "8,6", "虚线 80.0：原均值 = 原中位数"),
        (C["teal"], None, "青线 81.0：新中位数只升 1.0"),
        (C["rust"], None, "陶线 95.0：新均值被拉高 15.0"),
    ]
    for i, (col, dash, text) in enumerate(rows):
        yy = ly + 26 + i * 34
        svg.line(lx + 16, yy - 6, lx + 58, yy - 6, stroke=col, sw=2.6, dash=dash)
        svg.text(lx + 70, yy, text, size=19.5, fill=C["ink"])

    # axis
    svg.line(ax_x0, axis_y, ax_x1, axis_y, stroke=C["ink"], sw=2.2)
    for t in range(60, 201, 20):
        xx = sx(t)
        svg.line(xx, axis_y, xx, axis_y + 7, stroke=C["muted"], sw=1.6)
        svg.text(xx, axis_y + 30, str(t), size=19, fill=C["tick"], anchor="middle")
    svg.text(px + 26, axis_y - 10, "共同数轴", size=19, fill=C["muted"])

    # bridge box inside panel bottom
    svg.note_box(px + 22, py + 430, pw - 44, 68, [
        r"均值 = \frac{x₁+x₂+⋯+xₙ}{n}：每个数都参与，加入 200 后总和 560 → 760，均值 80.0 → 95.0。",
        r"中位数只看排序后的中间位置：7 个数取第 4 个 80，8 个数取第 4、5 个平均 \frac{80+82}{2}=81.0。",
    ], fill=C["slate_bg"], stroke=C["slate_bd"], size=20, line_h=28)

    svg.footer_notes(704, [
        "均值把每个数与总和都算进去，极端值 200 使分子增加 200、分母只加 1，所以被明显拉高（+15.0）。",
        "中位数只由排序后的中间位置决定，加入一个极端值后只从 80 挪到 81（+1.0），更能代表典型水平。",
        "描述性统计先判断分布与离群值：偏斜或含离群值时同时报告均值和中位数，不能只挑一个下结论。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图41：AHP 层次结构与组合权重（第 9 章 9.3 层次分析法）
# ===========================================================================


def _power_eig(A: list[list[float]], it: int = 4000) -> tuple[float, list[float]]:
    n = len(A)
    v = [1.0 / n] * n
    for _ in range(it):
        w = [sum(A[i][j] * v[j] for j in range(n)) for i in range(n)]
        s = sum(w)
        v = [x / s for x in w]
    w = [sum(A[i][j] * v[j] for j in range(n)) for i in range(n)]
    lam = sum(w[i] * v[i] for i in range(n)) / sum(x * x for x in v)
    return lam, v


def fig41() -> str:
    A = [
        [1, 0.5, 5, 5, 3],
        [2, 1, 7, 7, 5],
        [0.2, 1 / 7, 1, 0.5, 1 / 3],
        [0.2, 1 / 7, 2, 1, 0.5],
        [1 / 3, 0.2, 3, 2, 1],
    ]
    lam, W = _power_eig(A)
    W4 = [round(x, 4) for x in W]
    _check(abs(lam - 5.0976) < 1e-4, f"AHP lambda drifted: {lam}")
    _check(W4 == [0.2863, 0.4809, 0.0485, 0.0685, 0.1157], f"W mismatch: {W4}")
    CR = ((lam - 5) / 4) / 1.12
    _check(CR < 0.1 and abs(CR - 0.0218) < 5e-4, f"CR drifted: {CR}")
    Bs = [
        [[1, 1 / 3, 0.5], [3, 1, 0.5], [2, 2, 1]],
        [[1, 3, 2], [1 / 3, 1, 2], [0.5, 0.5, 1]],
        [[1, 4, 3], [0.25, 1, 2], [1 / 3, 0.5, 1]],
        [[1, 3, 2], [1 / 3, 1, 2], [0.5, 0.5, 1]],
        [[1, 2, 3], [0.5, 1, 0.5], [1 / 3, 2, 1]],
    ]
    P = []
    for B in Bs:
        _, pv = _power_eig(B)
        P.append(pv)
    P4 = [[round(x, 4) for x in col] for col in P]
    _check(P4[0] == [0.1677, 0.3487, 0.4836], f"P1 mismatch: {P4[0]}")
    _check(P4[1] == [0.5472, 0.2631, 0.1897], f"P2 mismatch: {P4[1]}")
    _check(P4[2] == [0.6301, 0.2184, 0.1515], f"P3 mismatch: {P4[2]}")
    _check(P4[4] == [0.5472, 0.1897, 0.2631], f"P5 mismatch: {P4[4]}")
    K = [sum(W[j] * P[j][i] for j in range(5)) for i in range(3)]
    K4 = [round(x, 4) for x in K]
    _check(K4 == [0.4426, 0.2769, 0.2805], f"K mismatch: {K4}")
    terms = [W[j] * P[j][0] for j in range(5)]
    terms4 = [round(x, 4) for x in terms]
    _check(terms4 == [0.0480, 0.2632, 0.0306, 0.0375, 0.0633], f"terms mismatch: {terms4}")
    _check(round(sum(terms4), 4) == 0.4426, "rounded terms should sum to 0.4426")
    path_prod = round(W4[1] * P4[1][0], 5)
    _check(path_prod == 0.26315, f"path product display drifted: {path_prod}")

    svg = Svg(1120, 884)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 9 章 9.3 层次分析法",
        "AHP 三层结构：沿一条路径把局部权重乘成组合权重",
        "以「目标 → 费用 → 苏杭」为例：说明 1 × 0.4809 × 0.5472 如何合成组合权重 0.4426",
        "teal",
    )

    # ------------------------- Left panel: hierarchy ------------------------
    px, pw, ph = 36, 640, 516
    svg.card(px, y0, pw, ph, "① 三层结构：目标 → 准则 → 方案（AHP）", title_color=C["teal"], title_size=23)
    target_cx = px + pw / 2
    # target node
    tw, th = 286, 50
    tx0, ty0 = target_cx - tw / 2, y0 + 80
    svg.rect(tx0, ty0, tw, th, rx=10, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1.8)
    svg.text(target_cx, ty0 + 32, "目标：选择最佳旅游地", size=21, fill=C["ink"], weight="700", anchor="middle")

    criteria = [("景色", W4[0]), ("费用", W4[1]), ("饮食", W4[2]), ("居住", W4[3]), ("旅途", W4[4])]
    cw, cg = 106, 10
    cstart = px + (pw - (5 * cw + 4 * cg)) / 2
    cy0 = y0 + 170
    ccenters = [cstart + cg / 2 + i * (cw + cg) + cw / 2 for i in range(5)]
    # base links target -> criteria
    for cx in ccenters:
        svg.line(target_cx, ty0 + th, cx, cy0, stroke=C["border"], sw=1.5, opacity=0.75)
    # highlight target -> cost (index 1)
    svg.arrow(target_cx, ty0 + th, ccenters[1], cy0 - 2, color=C["gold"], sw=2.8, head_len=9, head_w=4)
    for i, (cx, (name, val)) in enumerate(zip(ccenters, criteria)):
        hot = i == 1
        bx = cstart + i * (cw + cg)
        svg.rect(bx, cy0, cw, 62, rx=9, fill=C["gold_bg"] if hot else C["card"],
                 stroke=C["gold"] if hot else C["border"], sw=2.2 if hot else 1.4)
        svg.text(cx, cy0 + 26, name, size=21, fill=C["ink"], weight="700", anchor="middle")
        svg.text(cx, cy0 + 50, f"{val:.4f}", size=19, fill=C["gold"] if hot else C["muted"],
                 weight="700" if hot else "400", anchor="middle")

    alts = [("苏杭", K4[0]), ("黄山", K4[1]), ("庐山", K4[2])]
    aw, ah = 150, 56
    ay0 = y0 + 320
    acenters = [px + pw / 2 - 176, px + pw / 2, px + pw / 2 + 176]
    # base links criteria -> alternatives
    for cx in ccenters:
        for ac in acenters:
            svg.line(cx, cy0 + 62, ac, ay0, stroke=C["border"], sw=1.1, opacity=0.55)
    # highlight cost -> Suzhou
    svg.arrow(ccenters[1], cy0 + 62, acenters[0], ay0 - 2, color=C["gold"], sw=2.8, head_len=9, head_w=4)
    for i, (ac, (name, val)) in enumerate(zip(acenters, alts)):
        hot = i == 0
        bx = ac - aw / 2
        svg.rect(bx, ay0, aw, ah, rx=9, fill=C["gold_bg"] if hot else C["card"],
                 stroke=C["gold"] if hot else C["border"], sw=2.2 if hot else 1.4)
        svg.text(ac, ay0 + 24, name, size=21, fill=C["ink"], weight="700", anchor="middle")
        svg.text(ac, ay0 + 46, f"{val:.4f}", size=19, fill=C["gold"] if hot else C["muted"],
                 weight="700" if hot else "400", anchor="middle")
    svg.text(ccenters[1] + 10, cy0 - 16, "局部权重 0.4809", size=18, fill=C["gold"], weight="700")
    svg.text(acenters[0] + 88, ay0 - 12, "路径：费用 → 苏杭", size=18, fill=C["gold"], weight="700")
    svg.note_box(px + 22, y0 + 410, pw - 44, 84, [
        "同层两两比较得判断矩阵，最大特征向量归一化即权重。",
        "CR = 0.0218 < 0.1 通过检验；方案层对每个准则各给一列 p。",
        "组合权重 K = P W：先按准则把 p 加权，再跨准则求和。",
    ], fill=C["slate_bg"], stroke=C["slate_bd"], size=18.5, line_h=25)

    # ------------------------- Right panel: path product --------------------
    rx, rw, rh = 692, 392, 516
    svg.card(rx, y0, rw, rh, "② 沿路径合成组合权重", title_color=C["gold"], title_size=23)
    svg.text(rx + 22, y0 + 84, "示例路径：目标 → 费用 → 苏杭", size=20, fill=C["ink"], weight="700")
    svg.text(rx + 22, y0 + 120, "1 × 0.4809 × 0.5472 ≈ 0.26315", size=21, fill=C["gold"], weight="700")
    svg.text(rx + 22, y0 + 146, "局部权重逐层相乘，得到这条路径的贡献", size=18.5, fill=C["muted"])
    svg.line(rx + 18, y0 + 162, rx + rw - 18, y0 + 162, stroke=C["divider"], sw=1.2)
    svg.text(rx + 22, y0 + 188, "五项准则对苏杭的贡献（w_j × p_{j,苏杭}）", size=18.5, fill=C["ink"], weight="700")
    rows = [
        ("景色", W4[0], P4[0][0], terms4[0]),
        ("费用", W4[1], P4[1][0], terms4[1]),
        ("饮食", W4[2], P4[2][0], terms4[2]),
        ("居住", W4[3], P4[3][0], terms4[3]),
        ("旅途", W4[4], P4[4][0], terms4[4]),
    ]
    row_y = y0 + 216
    for i, (name, wv, pv, tv) in enumerate(rows):
        yy = row_y + i * 30
        if i == 1:
            svg.rect(rx + 14, yy - 21, rw - 28, 28, rx=6, fill=C["gold_bg"], stroke=C["gold_bd"], sw=1.2)
        svg.text(rx + 22, yy, name, size=19, fill=C["ink"], weight="700" if i == 1 else "400")
        svg.text(rx + 86, yy, f"{wv:.4f} × {pv:.4f} = {tv:.4f}", size=19,
                 fill=C["gold"] if i == 1 else C["ink"], weight="700" if i == 1 else "400")
    sy0 = y0 + 342
    svg.rect(rx + 14, sy0, rw - 28, 68, rx=10, fill=C["olive_bg"], stroke=C["olive_bd"], sw=1.4)
    svg.text(rx + 28, sy0 + 28, "五项合计：K苏杭 = 0.4426", size=21, fill=C["olive"], weight="700")
    svg.text(rx + 28, sy0 + 54, "黄山 0.2769　庐山 0.2805（苏杭最高）", size=18.5, fill=C["ink"])
    svg.note_box(rx + 14, y0 + 422, rw - 28, 62, [
        "权重显示 4 位小数，合计用未舍入值计算",
        "CR = 0.0218 < 0.1，通过一致性检验",
    ], fill=C["slate_bg"], stroke=C["slate_bd"], size=18.5, line_h=25)

    svg.footer_notes(704, [
        "层次结构把问题拆成目标层、准则层与方案层；同层元素两两比较，得到局部权重 w 与 p。",
        "沿路径 目标→费用→苏杭 逐层相乘：1 × 0.4809 × 0.5472 ≈ 0.26315；五项准则的乘积之和才是 0.4426。",
        "组合权重 K = P W：先按准则把方案权重 p 加权，再跨准则求和；单项权重最高不等于苏杭一定最优。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图42：主成分分析：中心、第一主轴、正交投影（第 11 章 11.2 主成分分析）
# ===========================================================================


def fig42() -> str:
    raw = [(150, 44), (152, 49), (155, 46), (158, 56), (160, 50), (163, 59), (166, 54), (170, 62)]
    n = len(raw)
    mx = sum(p[0] for p in raw) / n
    my = sum(p[1] for p in raw) / n
    sx_std = math.sqrt(sum((p[0] - mx) ** 2 for p in raw) / (n - 1))
    sy_std = math.sqrt(sum((p[1] - my) ** 2 for p in raw) / (n - 1))
    z = [((p[0] - mx) / sx_std, (p[1] - my) / sy_std) for p in raw]
    rho = sum(a * b for a, b in z) / (n - 1)
    _check(abs(sum(a for a, _ in z)) < 1e-12 and abs(sum(b for _, b in z)) < 1e-12, "z-mean must be 0")
    _check(abs(rho - 0.857) < 0.002, f"correlation drifted: {rho}")
    lam1, lam2 = 1 + rho, 1 - rho
    ratio = lam1 / (lam1 + lam2)
    _check(abs(ratio - 0.9286) < 0.002, f"explained ratio drifted: {ratio}")
    r2 = 1 / math.sqrt(2)
    u1 = (r2, r2)
    u2 = (-r2, r2)
    proj = []
    resid_sq = 0.0
    for a, b in z:
        t = a * u1[0] + b * u1[1]
        p = (t * u1[0], t * u1[1])
        proj.append(p)
        r = (a - p[0], b - p[1])
        _check(abs(r[0] * u1[0] + r[1] * u1[1]) < 1e-12, "residual must be orthogonal to u1")
        resid_sq += r[0] ** 2 + r[1] ** 2
    _check(abs(resid_sq - (n - 1) * lam2) < 1e-9, "residual sum of squares must equal (n-1)*lambda2")

    svg = Svg(1120, 916)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 11 章 11.2 主成分分析",
        "主成分分析：把二维点云压到第一主轴，丢掉正交方向",
        "标准化后的 8 个样本：中心、第一主轴 u₁、正交投影与残差；说明量纲不同的指标必须先标准化",
        "slate",
    )

    # ------------------------- Left panel: plot -----------------------------
    px, pw, ph = 36, 608, 548
    svg.card(px, y0, pw, ph, "① 标准化点云、主轴与正交投影", title_color=C["slate"], title_size=23)
    px0, py0, side = px + 92, y0 + 72, 420
    xmin, xmax, ymin, ymax = -2.1, 2.1, -2.1, 2.1
    sx = lambda v: px0 + (v - xmin) / (xmax - xmin) * side
    sy = lambda v: py0 + side - (v - ymin) / (ymax - ymin) * side
    svg.rect(px0, py0, side, side, rx=6, fill=C["bg"], stroke=C["divider"], sw=1.2)
    for t in (-2, -1, 0, 1, 2):
        svg.line(sx(t), py0, sx(t), py0 + side, stroke=C["grid"], sw=1.0)
        svg.line(px0, sy(t), px0 + side, sy(t), stroke=C["grid"], sw=1.0)
    # axes with arrows
    ox, oy = sx(0), sy(0)
    svg.arrow(px0, oy, px0 + side + 4, oy, color=C["muted"], sw=1.8, head_len=9, head_w=4)
    svg.arrow(ox, py0 + side, ox, py0 - 4, color=C["muted"], sw=1.8, head_len=9, head_w=4)
    for t in (-2, -1, 1, 2):
        svg.text(sx(t), oy + 22, str(t).replace("-", "−"), size=18, fill=C["tick"], anchor="middle")
        svg.text(ox - 12, sy(t) + 6, str(t).replace("-", "−"), size=18, fill=C["tick"], anchor="end")
    svg.text(px0 + side, py0 + side + 36, "z₁ 标准化身高", size=19, fill=C["muted"], anchor="end")
    svg.text(px0 + 8, py0 - 10, "z₂ 标准化体重", size=19, fill=C["muted"])
    svg.text(ox + 8, oy + 22, "O(0, 0)", size=18, fill=C["muted"])
    # residual lines and projections
    for (a, b), p in zip(z, proj):
        svg.line(sx(a), sy(b), sx(p[0]), sy(p[1]), stroke=C["slate"], sw=1.6, opacity=0.75)
        svg.circle(sx(p[0]), sy(p[1]), 4.2, fill=C["card"], stroke=C["olive"], sw=2.0)
    # axes arrows u1, u2
    u1_len, u2_len = 1.92, 0.92
    svg.arrow(ox, oy, sx(u1_len * u1[0]), sy(u1_len * u1[1]), color=C["gold"], sw=3.4, head_len=12, head_w=5.2)
    svg.arrow(ox, oy, sx(u2_len * u2[0]), sy(u2_len * u2[1]), color=C["rust"], sw=2.6, head_len=11, head_w=4.6, dash="8,5")
    svg.text(sx(u1_len * u1[0]) - 10, sy(u1_len * u1[1]) - 12, "u₁（保留方向）", size=19, fill=C["gold"], weight="700", anchor="end")
    svg.text(sx(u2_len * u2[0]) - 8, sy(u2_len * u2[1]) - 10, "u₂（丢弃方向）", size=19, fill=C["rust"], weight="700", anchor="end")
    # points
    for a, b in z:
        svg.circle(sx(a), sy(b), 6.2, fill=C["teal"], stroke=C["card"], sw=1.6)
    # small legend inside top-left of plot
    lgx, lgy = px0 + 10, py0 + 10
    svg.rect(lgx, lgy, 168, 104, rx=8, fill=C["card"], stroke=C["border"], sw=1.2, opacity=0.94)
    svg.circle(lgx + 18, lgy + 22, 5.2, fill=C["teal"], stroke="none")
    svg.text(lgx + 34, lgy + 28, "样本点 z_i", size=18, fill=C["ink"])
    svg.circle(lgx + 18, lgy + 48, 4.0, fill=C["card"], stroke=C["olive"], sw=2.0)
    svg.text(lgx + 34, lgy + 54, "投影点 p_i", size=18, fill=C["ink"])
    svg.line(lgx + 8, lgy + 74, lgx + 30, lgy + 74, stroke=C["slate"], sw=1.8)
    svg.text(lgx + 34, lgy + 80, "残差 r_i（沿 u₂）", size=18, fill=C["ink"])
    svg.text(lgx + 10, lgy + 100, "等比例坐标", size=18, fill=C["muted"])

    # ------------------------- Right panel: readings ------------------------
    rx, rw, rh = 660, 424, 548
    svg.card(rx, y0, rw, rh, "② 标准化、主轴与丢失方差", title_color=C["teal"], title_size=23)

    def subhead(y: float, label: str) -> None:
        svg.text(rx + 22, y, label, size=20, fill=C["ink"], weight="700")

    subhead(y0 + 84, "① 是否标准化：两指标先化为 z 分数")
    svg.text(rx + 22, y0 + 120, r"z_j=\frac{x_j-μ_j}{s_j}", size=21, fill=C["teal"],
             weight="700", rich=True, math_font=True)
    svg.text(rx + 22, y0 + 152, "身高 cm 与体重 kg 量纲不同，要先标准化；", size=18.5, fill=C["muted"])
    svg.text(rx + 22, y0 + 178, "图中坐标均为 z 分数，两变量方差同为 1。", size=18.5, fill=C["muted"])
    svg.line(rx + 18, y0 + 194, rx + rw - 18, y0 + 194, stroke=C["divider"], sw=1.2)
    subhead(y0 + 222, "② 相关阵与特征分解")
    svg.text(rx + 22, y0 + 252, f"相关阵 R = [[1, ρ], [ρ, 1]]，本例 ρ ≈ {rho:.3f}", size=18.5, fill=C["ink"])
    svg.text(rx + 22, y0 + 280, f"λ₁ ≈ {lam1:.3f}：第一主轴 u₁ 保留 {ratio * 100:.1f}% 方差", size=18.5, fill=C["teal"], weight="700")
    svg.text(rx + 22, y0 + 308, f"λ₂ ≈ {lam2:.3f}：第二主轴 u₂ 丢弃 {100 - ratio * 100:.1f}% 方差", size=18.5, fill=C["rust"], weight="700")
    svg.line(rx + 18, y0 + 324, rx + rw - 18, y0 + 324, stroke=C["divider"], sw=1.2)
    subhead(y0 + 352, "③ 正交投影与残差")
    svg.text(rx + 22, y0 + 382, "把每个点投影到 u₁：p_i = (z_i · u₁) u₁", size=18.5, fill=C["ink"])
    svg.text(rx + 22, y0 + 410, "残差 r_i = z_i − p_i 沿 u₂（垂线）", size=18.5, fill=C["ink"])
    svg.text(rx + 22, y0 + 438, f"残差平方和 ≈ {resid_sq:.2f}，即丢弃的 λ₂ 总量", size=18.5, fill=C["muted"])
    svg.note_box(rx + 14, y0 + 458, rw - 28, 74, [
        "若不标准化：数值尺度大的变量方差大，",
        "会独占第一主轴，降维结果随单位改变。",
    ], fill=C["gold_bg"], stroke=C["gold_bd"], size=18.5, line_h=26)

    svg.footer_notes(736, [
        "两指标量纲不同（cm 与 kg），图中点云先按各列 z 分数标准化，中心移到 (0,0)，两变量方差同为 1。",
        "第一主轴 u₁ 是点云方差最大的方向：把每个点正交投影到 u₁，投影点保留 92.9% 的总方差。",
        "第二主轴 u₂ 与 u₁ 正交，是丢弃方向；点到 u₁ 的垂线就是残差，其平方和约 1.00（占 7.1%）。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图43：Leslie 模型年龄组与矩阵（第 13 章 13.3 Leslie 模型）
# ===========================================================================


def fig43() -> str:
    L = [[0.0, 4.0, 3.0], [0.5, 0.0, 0.0], [0.0, 0.25, 0.0]]
    X0 = [1000.0, 1000.0, 1000.0]
    X1 = [sum(L[i][j] * X0[j] for j in range(3)) for i in range(3)]
    _check(X1 == [7000.0, 500.0, 250.0], f"Leslie one-step drifted: {X1}")
    nz = {(i, j): L[i][j] for i in range(3) for j in range(3) if L[i][j] != 0}
    _check(nz == {(0, 1): 4.0, (0, 2): 3.0, (1, 0): 0.5, (2, 1): 0.25}, f"nonzeros drifted: {nz}")
    _check(L[0][0] == 0 and 4 * X0[1] + 3 * X0[2] == 7000, "alpha1 / row1 sum mismatch")

    svg = Svg(1120, 900)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 13 章 13.3 Leslie 模型",
        "Leslie 模型：年龄组流向与矩阵非零元一一对应",
        "按 1 岁、2 岁、3 岁三组：繁殖箭头进矩阵第 1 行，存活箭头进次对角线；再用 X(1) = L X(0) 复算一期",
        "plum",
    )

    # ------------------------- Panel 1: flow -------------------------------
    svg.card(36, y0, 1048, 250, "① 年龄组流向：繁殖率进第 1 行，存活率进次对角线",
             title_color=C["plum"], title_size=23)
    centers = [190, 460, 730]
    names = ["幼龄组", "二龄组", "三龄组"]
    nw, nh = 156, 52
    ny = y0 + 110
    for cx, nm in zip(centers, names):
        svg.rect(cx - nw / 2, ny, nw, nh, rx=10, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1.8)
        svg.text(cx, ny + 33, nm, size=21, fill=C["ink"], weight="700", anchor="middle")
    # survival arrows
    svg.arrow(centers[0] + nw / 2, ny + nh / 2, centers[1] - nw / 2 - 6, ny + nh / 2,
              color=C["teal"], sw=2.8, head_len=10, head_w=4.4)
    svg.text((centers[0] + nw / 2 + centers[1] - nw / 2) / 2, ny - 12, "β₁ = 0.5", size=20,
             fill=C["teal"], weight="700", anchor="middle")
    svg.arrow(centers[1] + nw / 2, ny + nh / 2, centers[2] - nw / 2 - 6, ny + nh / 2,
              color=C["teal"], sw=2.8, head_len=10, head_w=4.4)
    svg.text((centers[1] + nw / 2 + centers[2] - nw / 2) / 2, ny - 12, "β₂ = 0.25", size=20,
             fill=C["teal"], weight="700", anchor="middle")
    # reproduction arcs back to group 1
    svg.quad_arrow((centers[1] - 20, ny + nh), (320, y0 + 226), (centers[0] + 28, ny + nh + 3),
                   color=C["gold"], sw=2.8, head_len=10, head_w=4.4)
    svg.text(326, y0 + 211, "α₂ = 4", size=20, fill=C["gold"], weight="700")
    svg.quad_arrow((centers[2] - 10, ny + nh), (500, y0 + 238), (centers[0] - 28, ny + nh + 3),
                   color=C["gold"], sw=2.8, head_len=10, head_w=4.4)
    svg.text(498, y0 + 232, "α₃ = 3", size=20, fill=C["gold"], weight="700")
    # legend on the right
    lx = 832
    svg.line(lx, y0 + 92, lx + 38, y0 + 92, stroke=C["gold"], sw=2.8)
    svg.text(lx + 48, y0 + 99, "繁殖 α → 第 1 行", size=18.5, fill=C["gold"], weight="700")
    svg.line(lx, y0 + 126, lx + 38, y0 + 126, stroke=C["teal"], sw=2.8)
    svg.text(lx + 48, y0 + 133, "存活 β → 次对角线", size=18.5, fill=C["teal"], weight="700")
    svg.text(lx, y0 + 168, "幼龄不繁殖：α₁ = 0", size=18.5, fill=C["muted"])
    svg.text(lx, y0 + 198, "三龄后出售：不写 β₃", size=18.5, fill=C["muted"])

    # ------------------------- Panel 2: matrix -----------------------------
    py2, ph2 = y0 + 266, 262
    svg.card(36, py2, 556, ph2, "② Leslie 矩阵：非零元与箭头一一对应", title_color=C["plum"], title_size=22.5)
    cw, ch = 58, 44
    mx0, my0 = 122, py2 + 102
    svg.text(mx0 - 12, py2 + 76, "L =", size=22, fill=C["ink"], weight="700", anchor="end")
    col_labels = ["x₁(k)", "x₂(k)", "x₃(k)"]
    row_labels = ["x₁(k+1)", "x₂(k+1)", "x₃(k+1)"]
    for j, lab in enumerate(col_labels):
        svg.text(mx0 + j * cw + cw / 2, my0 - 10, lab, size=18, fill=C["muted"], anchor="middle")
    for i, lab in enumerate(row_labels):
        svg.text(mx0 - 10, my0 + i * ch + ch / 2 + 7, lab, size=18, fill=C["muted"], anchor="end")
    for i in range(3):
        for j in range(3):
            v = L[i][j]
            cx, cy = mx0 + j * cw, my0 + i * ch
            if (i, j) in ((0, 1), (0, 2)):
                fill, stroke, tc, sw = C["gold_bg"], C["gold"], C["gold"], 2.2
            elif (i, j) in ((1, 0), (2, 1)):
                fill, stroke, tc, sw = C["teal_bg"], C["teal"], C["teal"], 2.2
            else:
                fill, stroke, tc, sw = C["card"], C["border"], C["muted"], 1.2
            svg.rect(cx, cy, cw, ch, rx=5, fill=fill, stroke=stroke, sw=sw)
            txt = "0" if v == 0 else (f"{v:g}")
            svg.text(cx + cw / 2, cy + ch / 2 + 8, txt, size=21, fill=tc,
                     weight="700" if v != 0 else "400", anchor="middle")
    # matrix brackets
    bx0, bx1 = mx0 - 6, mx0 + 3 * cw + 6
    by0, by1 = my0 - 6, my0 + 3 * ch + 6
    svg.path(f"M {fmt(bx0 + 10)} {fmt(by0)} L {fmt(bx0)} {fmt(by0)} L {fmt(bx0)} {fmt(by1)} L {fmt(bx0 + 10)} {fmt(by1)}",
             fill="none", stroke=C["ink"], sw=2.0)
    svg.path(f"M {fmt(bx1 - 10)} {fmt(by0)} L {fmt(bx1)} {fmt(by0)} L {fmt(bx1)} {fmt(by1)} L {fmt(bx1 - 10)} {fmt(by1)}",
             fill="none", stroke=C["ink"], sw=2.0)
    tx = mx0 + 3 * cw + 24
    svg.text(tx, my0 + 24, "第 1 行：α₂=4，α₃=3", size=18.5, fill=C["gold"], weight="700")
    svg.text(tx, my0 + 58, "次对角：β₁=0.5，β₂=0.25", size=18.5, fill=C["teal"], weight="700")
    svg.text(tx, my0 + 92, "其余为 0（α₁=0，β₃ 不写）", size=18.5, fill=C["muted"])
    svg.text(tx, my0 + 126, "行=下期组，列=本期来源组", size=18, fill=C["muted"])

    # ------------------------- Panel 3: one step ---------------------------
    px3 = 612
    svg.card(px3, py2, 472, ph2, "③ 复算一期：X(1) = L X(0)", title_color=C["teal"], title_size=22.5)
    lx3 = px3 + 24
    svg.text(lx3, py2 + 98, "x₁(1) = 0·1000 + 4·1000 + 3·1000", size=19.5, fill=C["ink"])
    svg.text(lx3 + 24, py2 + 130, "= 7000", size=21, fill=C["gold"], weight="700")
    svg.text(lx3, py2 + 168, "x₂(1) = 0.5·1000 = 500", size=20, fill=C["ink"])
    svg.text(lx3, py2 + 204, "x₃(1) = 0.25·1000 = 250", size=20, fill=C["ink"])
    svg.rect(px3 + 18, py2 + 216, 436, 38, rx=8, fill=C["olive_bg"], stroke=C["olive_bd"], sw=1.2)
    svg.text(px3 + 236, py2 + 242, "X(1) = [7000, 500, 250]（单位：头）", size=19.5,
             fill=C["olive"], weight="700", anchor="middle")

    svg.footer_notes(718, [
        "Leslie 矩阵第 1 行放各龄繁殖率 α，次对角线放存活率 β：箭头指向哪一行，系数就写进哪一行。",
        "复算一期：x₁(1)=4×1000+3×1000=7000，x₂(1)=0.5×1000=500，x₃(1)=0.25×1000=250。",
        "幼龄不繁殖故 α₁=0，三龄后出售故 β₃=0；矩阵中其余的 0 表示该龄组没有对应来源，不能随意改动。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图44：模糊隶属度≠概率（第 14 章 14.1 模糊数学基本概念）
# ===========================================================================


def fig44() -> str:
    def M(u: float) -> float:
        if u <= 50:
            return 0.0
        return (u - 50) ** 2 / ((u - 50) ** 2 + 25.0)

    def N(u: float) -> float:
        if u <= 25:
            return 1.0
        return 25.0 / ((u - 25) ** 2 + 25.0)

    _check(abs(M(60) - 0.8) < 1e-12, "M(60) should be 0.8")
    _check(abs(N(60) - 0.02) < 1e-12, "N(60) should be 0.02")
    _check(abs(M(75) - 0.9615) < 5e-5, "M(75) should round to 0.9615")
    _check(abs(M(60) + N(60) - 0.82) < 1e-12 and abs(M(60) + N(60) - 1) > 0.1, "membership sum check")

    svg = Svg(1120, 890)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 14 章 14.1 模糊数学基本概念",
        "同一输入 60 岁：对「年老」隶属 0.80，对「年轻」隶属 0.02",
        "隶属度由隶属函数直接给定，描述对象属于模糊概念的程度；它不是随机事件的概率，不必互补",
        "plum",
    )

    # ------------------------- Left panel: curves ---------------------------
    px, pw, ph = 36, 600, 520
    svg.card(px, y0, pw, ph, "① 同一输入在两个隶属函数上的读数", title_color=C["plum"], title_size=23)
    px0, py0, pw0, ph0 = px + 74, y0 + 86, 486, 352
    xmin, xmax, ymin, ymax = 0.0, 100.0, 0.0, 1.05
    sx = lambda u: px0 + (u - xmin) / (xmax - xmin) * pw0
    sy = lambda v: py0 + ph0 - (v - ymin) / (ymax - ymin) * ph0
    svg.rect(px0, py0, pw0, ph0, rx=6, fill=C["bg"], stroke=C["divider"], sw=1.2)
    for v in (0.0, 0.25, 0.5, 0.75, 1.0):
        yy = sy(v)
        svg.line(px0, yy, px0 + pw0, yy, stroke=C["grid"], sw=1.0)
        svg.text(px0 - 10, yy + 7, f"{v:.2f}".rstrip("0").rstrip(".") if v else "0", size=18,
                 fill=C["tick"], anchor="end")
    for u in (0, 25, 50, 75, 100):
        xx = sx(u)
        svg.line(xx, py0 + ph0, xx, py0 + ph0 + 6, stroke=C["muted"], sw=1.6)
        svg.text(xx, py0 + ph0 + 28, str(u), size=18, fill=C["tick"], anchor="middle")
    svg.text(px0 + pw0, py0 + ph0 + 58, "年龄 u（岁）", size=19, fill=C["muted"], anchor="end")
    svg.text(px0, py0 - 26, "隶属度", size=19, fill=C["muted"])
    # legend in the gap above plot
    svg.line(px0 + 170, py0 - 30, px0 + 204, py0 - 30, stroke=C["rust"], sw=2.8)
    svg.text(px0 + 212, py0 - 24, "M(u)「年老」", size=18.5, fill=C["rust"], weight="700")
    svg.line(px0 + 360, py0 - 30, px0 + 394, py0 - 30, stroke=C["teal"], sw=2.8)
    svg.text(px0 + 402, py0 - 24, "N(u)「年轻」", size=18.5, fill=C["teal"], weight="700")
    # curves
    def polyline(fn, lo: float, hi: float, lo_v: float | None = None, steps: int = 200) -> None:
        pts = []
        for k in range(steps + 1):
            u = lo + (hi - lo) * k / steps
            if lo_v is not None and k == 0:
                v = lo_v
            else:
                v = fn(u)
            pts.append((sx(u), sy(v)))
        d = "M " + " L ".join(f"{fmt(a)} {fmt(b)}" for a, b in pts)
        svg.path(d, fill="none", stroke=C["teal"] if fn is N else C["rust"], sw=3.2)
    polyline(N, 0, 25)
    polyline(N, 25, 100, lo_v=1.0)
    polyline(M, 0, 50)
    polyline(M, 50, 100, lo_v=0.0)
    # vertical read line at u=60
    u0 = 60.0
    svg.line(sx(u0), sy(0), sx(u0), py0, stroke=C["muted"], sw=1.8, dash="8,6")
    svg.text(sx(u0) + 10, py0 + 22, "u = 60", size=19, fill=C["ink"], weight="700")
    # points and readouts
    svg.line(sx(0), sy(M(u0)), sx(u0), sy(M(u0)), stroke=C["rust"], sw=1.4, dash="4,4", opacity=0.8)
    svg.circle(sx(u0), sy(M(u0)), 6.5, fill=C["rust"], stroke=C["card"], sw=1.8)
    svg.text(sx(u0) + 12, sy(M(u0)) - 10, "M(60) = 0.80", size=20, fill=C["rust"], weight="700", halo=C["bg"], halo_width=4)
    svg.line(sx(0), sy(N(u0)), sx(u0), sy(N(u0)), stroke=C["teal"], sw=1.4, dash="4,4", opacity=0.8)
    svg.circle(sx(u0), sy(N(u0)), 6.5, fill=C["teal"], stroke=C["card"], sw=1.8)
    svg.text(sx(u0) + 12, sy(N(u0)) - 12, "N(60) = 0.02", size=20, fill=C["teal"], weight="700", halo=C["bg"], halo_width=4)

    # ------------------------- Right panel: contrast ------------------------
    rx, rw, rh = 652, 432, 520
    svg.card(rx, y0, rw, rh, "② 隶属度 ≠ 概率", title_color=C["teal"], title_size=23)
    # two readout cards
    svg.rect(rx + 18, y0 + 70, 190, 86, rx=10, fill=C["rust_bg"], stroke=C["rust_bd"], sw=1.4)
    svg.text(rx + 32, y0 + 97, "年老 M(60)", size=19, fill=C["rust"], weight="700")
    svg.text(rx + 32, y0 + 130, "0.80", size=26, fill=C["rust"], weight="700")
    svg.text(rx + 32, y0 + 148, "属于「年老」的程度", size=18, fill=C["muted"])
    svg.rect(rx + 224, y0 + 70, 190, 86, rx=10, fill=C["teal_bg"], stroke=C["teal_bd"], sw=1.4)
    svg.text(rx + 238, y0 + 97, "年轻 N(60)", size=19, fill=C["teal"], weight="700")
    svg.text(rx + 238, y0 + 130, "0.02", size=26, fill=C["teal"], weight="700")
    svg.text(rx + 238, y0 + 148, "属于「年轻」的程度", size=18, fill=C["muted"])
    svg.rect(rx + 18, y0 + 168, rw - 36, 44, rx=8, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1.2)
    svg.text(rx + rw / 2, y0 + 196, "0.80 + 0.02 = 0.82 ≠ 1：隶属度不必互补", size=18.5,
             fill=C["slate"], weight="700", anchor="middle")
    # comparison boxes
    svg.rect(rx + 18, y0 + 226, rw - 36, 124, rx=10, fill=C["card"], stroke=C["border"], sw=1.4)
    svg.text(rx + 32, y0 + 254, "隶属度 M(u)：对象属于模糊概念的程度", size=19, fill=C["plum"], weight="700")
    for i, line in enumerate([
        "由隶属函数直接给定，取值在 [0,1]",
        "同一 u 可同时对多个模糊集有隶属度",
        "0.80 与 0.02 表示「像」，不必和为 1",
    ]):
        svg.text(rx + 32, y0 + 284 + i * 24, "• " + line, size=18, fill=C["ink"])
    svg.rect(rx + 18, y0 + 362, rw - 36, 132, rx=10, fill=C["card"], stroke=C["border"], sw=1.4)
    svg.text(rx + 32, y0 + 390, "概率 P(A)：随机试验中事件发生的可能性", size=19, fill=C["teal"], weight="700")
    for i, line in enumerate([
        "随机试验中事件发生的可能性，可重复",
        "同一试验中互斥事件的概率之和为 1",
        "0.8 不是说「60 岁是年老的概率」",
    ]):
        svg.text(rx + 32, y0 + 420 + i * 24, "• " + line, size=18, fill=C["ink"])

    svg.footer_notes(708, [
        "隶属函数把「多少岁算年老」变成 0–1 的读数：同一输入 60 岁，M(60)=0.8，N(60)=0.02。",
        "隶属度表示对象属于模糊概念的程度，可由指派法给定；同一对象对「年老」「年轻」的隶属度不必互补。",
        "概率表示随机试验中事件发生的可能性，互斥事件概率之和为 1；不能把 0.8 读成「60 岁是年老的概率」。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图45：灰色 GM(1,1) 的累加与累减还原（第 15 章 15.2 灰色模型）
# ===========================================================================


def fig45() -> str:
    x0 = [5, 7, 4, 9]
    x1 = []
    run = 0
    for v in x0:
        run += v
        x1.append(run)
    restored = [x1[0]] + [x1[i] - x1[i - 1] for i in range(1, len(x1))]
    _check(x1 == [5, 12, 16, 25], f"1-AGO drifted: {x1}")
    _check(restored == x0, f"IAGO restore drifted: {restored}")
    _check(sum(x0) == 25, "sum must equal last cumulative value")

    svg = Svg(1120, 900)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 15 章 15.2 灰色模型",
        "灰色建模第一步：原序列先累加，预测后再差分还原",
        "用 4 个数 x⁽⁰⁾ = (5, 7, 4, 9) 走一遍：累加得 x⁽¹⁾ = (5, 12, 16, 25)，再逐项累减核对回原序列",
        "gold",
    )

    xs = [170, 390, 610, 830]
    bw, bh = 150, 50

    def value_row(vals: list[int], y_top: float, *, fill: str, stroke: str, color: str,
                  labels: list[str] | None = None) -> None:
        for i, (cx, v) in enumerate(zip(xs, vals)):
            svg.rect(cx, y_top, bw, bh, rx=9, fill=fill, stroke=stroke, sw=1.8)
            svg.text(cx + bw / 2, y_top + 34, str(v), size=24, fill=color, weight="700", anchor="middle")

    # ------------------------- Panel 1: 1-AGO -------------------------------
    svg.card(36, y0, 1048, 286, "① 累加（1-AGO）：前 k 项求和，把增量变成累积量",
             title_color=C["gold"], title_size=23)
    r1y, r2y = y0 + 70, y0 + 166
    svg.text(52, r1y + 32, "原序列", size=19, fill=C["muted"], weight="700")
    svg.text(52, r1y + 54, "x⁽⁰⁾(k)", size=19, fill=C["muted"])
    value_row(x0, r1y, fill=C["slate_bg"], stroke=C["slate_bd"], color=C["ink"])
    svg.text(52, r2y + 32, "累加列", size=19, fill=C["muted"], weight="700")
    svg.text(52, r2y + 54, "x⁽¹⁾(k)", size=19, fill=C["muted"])
    value_row(x1, r2y, fill=C["teal_bg"], stroke=C["teal_bd"], color=C["teal"])
    # vertical accumulation arrows
    for i, (cx, v) in enumerate(zip(xs, x0)):
        x = cx + bw / 2
        svg.arrow(x, r1y + bh + 2, x, r2y - 2, color=C["gold"], sw=2.2, head_len=8, head_w=3.8)
        lab = "= 5" if i == 0 else f"+ {v}"
        svg.text(x + 10, (r1y + bh + r2y) / 2 + 7, lab, size=19, fill=C["gold"], weight="700")
    # horizontal running arrows on cumulative row
    for i in range(3):
        x1_ = xs[i] + bw + 4
        x2_ = xs[i + 1] - 4
        yy = r2y + bh / 2
        svg.arrow(x1_, yy, x2_, yy, color=C["teal"], sw=2.2, head_len=8, head_w=3.8)

    # ------------------------- Panel 2: IAGO ---------------------------------
    py2, ph2 = y0 + 302, 240
    svg.card(36, py2, 1048, ph2, "② 累减还原（IAGO）：相邻两项作差，回到原量纲",
             title_color=C["olive"], title_size=23)
    c1y, c2y = py2 + 66, py2 + 142
    svg.text(52, c1y + 32, "累加列", size=19, fill=C["muted"], weight="700")
    svg.text(52, c1y + 54, "x⁽¹⁾(k)", size=19, fill=C["muted"])
    value_row(x1, c1y, fill=C["teal_bg"], stroke=C["teal_bd"], color=C["teal"])
    svg.text(52, c2y + 32, "还原列", size=19, fill=C["muted"], weight="700")
    svg.text(52, c2y + 54, "x̂⁽⁰⁾(k)", size=19, fill=C["muted"])
    value_row(restored, c2y, fill=C["olive_bg"], stroke=C["olive_bd"], color=C["olive"])
    for i, cx in enumerate(xs):
        x = cx + bw / 2
        svg.arrow(x, c1y + bh + 2, x, c2y - 2, color=C["olive"], sw=2.2, head_len=8, head_w=3.8)
        if i == 0:
            lab = "直接取 5"
        else:
            lab = f"{x1[i]} − {x1[i - 1]} = {restored[i]}"
        svg.text(x + 10, (c1y + bh + c2y) / 2 + 7, lab, size=18.5, fill=C["olive"], weight="700")
    svg.text(36 + 524, py2 + 222, "逐项对照原序列 (5, 7, 4, 9)：完全一致，累加运算可逆", size=19.5,
             fill=C["olive"], weight="700", anchor="middle")

    svg.footer_notes(714, [
        "累加把原序列的波动变成单调累积量：5 → 5+7=12 → 12+4=16 → 16+9=25；灰色模型只对累加列拟合。",
        "累减是逆运算：首项直接取 x⁽¹⁾(1)=5，其余 x⁽⁰⁾(k)=x⁽¹⁾(k)−x⁽¹⁾(k−1)，逐项还原出 (5, 7, 4, 9)。",
        "累加序列不能直接当预测结果：还原到原量纲后才能算误差；序列须非负，含负数时先整体平移。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图46：模拟退火两档温度接受概率（第 17 章 17.1 模拟退火）
# ===========================================================================


def fig46() -> str:
    dC = 2.0
    T_high, T_low = 10.0, 1.0
    p_high = math.exp(-dC / T_high)
    p_low = math.exp(-dC / T_low)
    _check(abs(p_high - 0.8187307530779818) < 1e-12, "high-temp probability drifted")
    _check(abs(p_low - 0.1353352832366127) < 1e-12, "low-temp probability drifted")
    _check(abs(math.exp(0.0) - 1.0) < 1e-12 and p_low < p_high, "minimization convention check")

    svg = Svg(1120, 878)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 17 章 17.1 模拟退火",
        "同一上坡候选：高温更愿接受劣解，低温几乎只走下坡",
        "最小化约定下 ΔC = C(新) − C(旧) = +2 时，比较 T=10 与 T=1 的 Metropolis 接受概率",
        "gold",
    )

    # ------------------------- Left panel ------------------------------------
    px, pw, ph = 36, 470, 500
    svg.card(px, y0, pw, ph, "① 最小化约定：同一上坡候选", title_color=C["gold"], title_size=23)
    # state cards
    svg.rect(px + 24, y0 + 72, 160, 74, rx=10, fill=C["slate_bg"], stroke=C["slate_bd"], sw=1.6)
    svg.text(px + 36, y0 + 102, "当前解 s", size=20, fill=C["slate"], weight="700")
    svg.text(px + 36, y0 + 130, "C(s) = 10", size=21, fill=C["ink"], weight="700")
    svg.rect(px + 274, y0 + 72, 172, 74, rx=10, fill=C["rust_bg"], stroke=C["rust_bd"], sw=1.8)
    svg.text(px + 286, y0 + 102, "候选 s′（上坡）", size=19.5, fill=C["rust"], weight="700")
    svg.text(px + 286, y0 + 130, "C(s′) = 12", size=21, fill=C["ink"], weight="700")
    svg.arrow(px + 190, y0 + 109, px + 268, y0 + 109, color=C["rust"], sw=2.6, head_len=10, head_w=4.2)
    svg.text(px + 228, y0 + 96, "试探", size=18, fill=C["rust"], weight="700", anchor="middle")
    svg.text(px + 24, y0 + 186, "ΔC = C(s′) − C(s) = 12 − 10 = +2 > 0", size=21, fill=C["rust"], weight="700")
    svg.text(px + 24, y0 + 218, "最小化：代价越小越好，所以这是「变差」的候选", size=19, fill=C["ink"])
    svg.text(px + 24, y0 + 246, "ΔC ≤ 0（更优或持平）：P = 1，直接接受", size=19, fill=C["olive"], weight="700")
    svg.rect(px + 24, y0 + 266, pw - 48, 104, rx=10, fill=C["gold_bg"], stroke=C["gold_bd"], sw=1.4)
    svg.text(px + 40, y0 + 290, "ΔC > 0（上坡／变差）才看温度：", size=19, fill=C["ink"], weight="700")
    svg.text(px + 40, y0 + 328, r"P=e^{-\frac{ΔC}{T}}", size=24, fill=C["gold"],
             weight="700", rich=True, math_font=True)
    svg.text(px + 40, y0 + 358, "T 越大，P 越接近 1；T 越小，P 越接近 0。", size=18.5, fill=C["muted"])
    svg.text(px + 24, y0 + 394, "工程实现常把玻尔兹曼常数 K 并入温度 T，", size=19, fill=C["muted"])
    svg.text(px + 24, y0 + 414, "直接用 ΔC 除以 T（原书 TSP 用 Δf 与 T）。", size=19, fill=C["muted"])
    svg.note_box(px + 24, y0 + 432, pw - 48, 52, [
        "同一 ΔC = +2，只改变温度 T 来比较。",
    ], fill=C["slate_bg"], stroke=C["slate_bd"], size=19, line_h=24)

    # ------------------------- Right panel -----------------------------------
    rx, rw, rh = 522, 562, 500
    svg.card(rx, y0, rw, rh, "② 同一 ΔC=+2 在两档温度下的接受率", title_color=C["teal"], title_size=22.5)
    # plot P(T) = exp(-2/T)
    gx, gy, gw, gh = rx + 82, y0 + 84, 404, 156
    t_min, t_max, p_min, p_max = 0.0, 12.0, 0.0, 1.0
    sx = lambda t: gx + (t - t_min) / (t_max - t_min) * gw
    sy = lambda p: gy + gh - (p - p_min) / (p_max - p_min) * gh
    svg.rect(gx, gy, gw, gh, rx=6, fill=C["bg"], stroke=C["divider"], sw=1.2)
    for p in (0.0, 0.25, 0.5, 0.75, 1.0):
        yy = sy(p)
        svg.line(gx, yy, gx + gw, yy, stroke=C["grid"], sw=1.0)
        svg.text(gx - 10, yy + 7, f"{p:.2f}".rstrip("0").rstrip(".") if p else "0", size=18,
                 fill=C["tick"], anchor="end")
    for t in (1, 4, 8, 12):
        xx = sx(t)
        svg.line(xx, gy + gh, xx, gy + gh + 6, stroke=C["muted"], sw=1.6)
        svg.text(xx, gy + gh + 28, str(t), size=18, fill=C["tick"], anchor="middle")
    svg.text(gx + gw, gy + gh + 54, "温度 T", size=19, fill=C["muted"], anchor="end")
    svg.text(gx, gy - 14, "接受概率 P", size=19, fill=C["muted"])
    pts = []
    for k in range(241):
        t = 0.35 + (12.0 - 0.35) * k / 240
        pts.append((sx(t), sy(math.exp(-dC / t))))
    d = "M " + " L ".join(f"{fmt(a)} {fmt(b)}" for a, b in pts)
    svg.path(d, fill="none", stroke=C["teal"], sw=3.2)
    # guide lines and dots
    for t, p, col, lab, dx, dy, anchor in [
        (T_high, p_high, C["gold"], f"T = 10：P ≈ {p_high:.3f}", -12, -12, "end"),
        (T_low, p_low, C["teal"], f"T = 1：P ≈ {p_low:.3f}", 12, 4, "start"),
    ]:
        svg.line(sx(t), sy(p), sx(t), sy(0), stroke=col, sw=1.5, dash="5,4")
        svg.line(sx(0), sy(p), sx(t), sy(p), stroke=col, sw=1.5, dash="5,4")
        svg.circle(sx(t), sy(p), 6.5, fill=col, stroke=C["card"], sw=1.8)
        svg.text(sx(t) + dx, sy(p) + dy, lab, size=19, fill=col, weight="700", anchor=anchor,
                 halo=C["bg"], halo_width=4)
    # readout cards
    cy = y0 + 310
    svg.rect(rx + 20, cy, 252, 96, rx=10, fill=C["teal_bg"], stroke=C["teal_bd"], sw=1.4)
    svg.text(rx + 34, cy + 26, "低温 T = 1", size=19.5, fill=C["teal"], weight="700")
    svg.text(rx + 34, cy + 58, f"P = exp(−2/1) ≈ {p_low:.3f}", size=20, fill=C["teal"], weight="700")
    svg.text(rx + 34, cy + 84, "每 100 次候选约接受 14 次", size=18, fill=C["muted"])
    svg.rect(rx + 290, cy, 252, 96, rx=10, fill=C["gold_bg"], stroke=C["gold_bd"], sw=1.4)
    svg.text(rx + 304, cy + 26, "高温 T = 10", size=19.5, fill=C["gold"], weight="700")
    svg.text(rx + 304, cy + 58, f"P = exp(−2/10) ≈ {p_high:.3f}", size=20, fill=C["gold"], weight="700")
    svg.text(rx + 304, cy + 84, "每 100 次候选约接受 82 次", size=18, fill=C["muted"])
    svg.note_box(rx + 20, cy + 110, rw - 40, 54, [
        "同一上坡候选，温度越高越容易被接受；退火逐步降温。",
    ], fill=C["olive_bg"], stroke=C["olive_bd"], size=19, line_h=24)

    svg.footer_notes(690, [
        "最小化约定：ΔC = C(新) − C(旧)，ΔC>0 表示候选更差（上坡）；ΔC≤0 时直接接受，P=1。",
        "同一上坡候选 ΔC=+2：T=10 时接受概率约 0.819，T=1 时约 0.135；温度越低越难接受劣解。",
        "高温高接受率帮助跳出局部最优，但降温过慢会拖慢收敛；工程实现常把玻尔兹曼常数并入 T。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图47：移动平均的两个连续时间窗（第 18 章 18.1 移动平均法）
# ===========================================================================


def fig47() -> str:
    y = [423, 358, 434, 445, 527]
    N = 3
    M3 = sum(y[0:3]) / N
    M4 = sum(y[1:4]) / N
    _check(abs(M3 - 405.0) < 1e-12, "M3 drifted")
    _check(abs(M4 - 1237 / 3) < 1e-12, "M4 drifted")
    _check(abs((M3 + (y[3] - y[0]) / N) - M4) < 1e-12, "recursion M4=M3+(y4-y1)/N failed")
    _check(abs(M4 - 412.33) < 0.01, "M4 should round to 412.33")

    svg = Svg(1120, 862)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 18 章 18.1 移动平均法",
        "移动平均的两个连续时间窗：进一个新值，出一个旧值",
        "用化油器销量前 5 个月与 N=3：窗口 t=3 预测第 4 月时不能偷看 y₄，到 t=4 后 y₄ 才进入窗口",
        "teal",
    )

    centers = [150, 350, 550, 750, 950]
    cw, ch = 156, 56

    def month_cell(cx: float, top: float, idx: int, *, value: str | None, style: str) -> None:
        x = cx - cw / 2
        if style == "in":
            fill, stroke, tc, sw, dash = C["teal_bg"], C["teal"], C["teal"], 2.0, None
        elif style == "entering":
            fill, stroke, tc, sw, dash = C["gold_bg"], C["gold"], C["gold"], 2.2, None
        elif style == "leaving":
            fill, stroke, tc, sw, dash = C["bg"], C["muted"], C["muted"], 1.6, "6,4"
        elif style == "future":
            fill, stroke, tc, sw, dash = C["rust_bg"], C["rust"], C["rust"], 2.0, "6,4"
        else:
            fill, stroke, tc, sw, dash = C["card"], C["border"], C["muted"], 1.2, None
        svg.rect(x, top, cw, ch, rx=9, fill=fill, stroke=stroke, sw=sw, dash=dash)
        svg.text(cx, top + 22, f"t = {idx + 1}", size=18, fill=tc, anchor="middle")
        vtext = value if value is not None else "?"
        svg.text(cx, top + 47, vtext, size=23, fill=tc, weight="700", anchor="middle")

    # ------------------------- Panel 1: two windows --------------------------
    svg.card(36, y0, 1048, 286, "① 窗口后移一格：旧值移出、新值移入，其余保留", title_color=C["teal"], title_size=23)
    top1 = y0 + 76
    svg.text(56, top1 - 10, "窗口 t = 3：只用 t=1,2,3 计算 M₃，预测第 4 月（y₄ 尚未观测）", size=19.5,
             fill=C["teal"], weight="700")
    for i, cx in enumerate(centers):
        if i <= 2:
            month_cell(cx, top1, i, value=str(y[i]), style="in")
        elif i == 3:
            month_cell(cx, top1, i, value="?", style="future")
            svg.text(cx, top1 + ch + 20, "y₄ = 445：现在不能偷看", size=18, fill=C["rust"], weight="700", anchor="middle")
        else:
            month_cell(cx, top1, i, value=None, style="none")
    top2 = y0 + 182
    svg.text(56, top2 - 10, "窗口 t = 4：y₁ 移出、y₄ 移入，保留 y₂、y₃，预测第 5 月", size=19.5,
             fill=C["gold"], weight="700")
    for i, cx in enumerate(centers):
        if i == 0:
            month_cell(cx, top2, i, value=str(y[i]), style="leaving")
        elif i in (1, 2):
            month_cell(cx, top2, i, value=str(y[i]), style="in")
        elif i == 3:
            month_cell(cx, top2, i, value=str(y[i]), style="entering")
        else:
            month_cell(cx, top2, i, value="?", style="future")
    svg.text(centers[0], top2 + ch + 20, "移出 y₁ = 423", size=18, fill=C["muted"], weight="700", anchor="middle")
    svg.text(centers[3], top2 + ch + 20, "移入 y₄ = 445", size=18, fill=C["gold"], weight="700", anchor="middle")
    svg.text(centers[4], top2 + ch + 20, "预测目标 y₅", size=18, fill=C["rust"], weight="700", anchor="middle")

    # ------------------------- Panel 2: formula & rule -----------------------
    py2, ph2 = y0 + 302, 178
    svg.card(36, py2, 1048, ph2, "② 递推更新与预测边界：未来值不进入当前窗口", title_color=C["gold"], title_size=23)
    svg.text(56, py2 + 94, r"M_4 = M_3 + \frac{y_4 - y_1}{3} = 405 + \frac{445 - 423}{3} ≈ 412.33", size=22,
             fill=C["ink"], weight="700", rich=True, math_font=True)
    svg.text(56, py2 + 132, "M₃ = (423 + 358 + 434) 的三分之一 = 405.0（t=3 时的预测值，对应第 4 月）", size=19, fill=C["teal"])
    svg.text(56, py2 + 160, "M₄ = 405 + (445 − 423) 的三分之一 ≈ 412.33（t=4 观测到 y₄ 后才能算）", size=19, fill=C["gold"])

    svg.footer_notes(676, [
        "窗口后移一格：新观测进入、最旧观测移出，中间 N−1 个值保留；N=3 时 M₄ 只需在 M₃ 上做一次加减。",
        "预测第 t+1 期只能用第 t 期及以前的观测：算 M₃ 时 y₄ 尚未观测，不能偷看；到 t=4 后 y₄ 才移入窗口。",
        "递推式：新平均 = 旧平均 +（新值 − 移出值）的三分之一，本例 405 加上 22 的三分之一 ≈ 412.33。",
    ], size=20)
    return svg.render()


# ===========================================================================
# 图48：数字图像像素坐标与数组行列（第 20 章 20.1 数字图像概述）
# ===========================================================================


def fig48() -> str:
    A = [
        [20, 40, 60, 80],
        [100, 120, 140, 160],
        [180, 200, 220, 240],
        [35, 75, 115, 155],
    ]
    rows, cols = len(A), len(A[0])
    _check((rows, cols) == (4, 4), "image matrix must be 4x4")
    _check(A[0][0] == 20, "top-left must be 20")
    _check(A[1][3] == 160, "asymmetric point (1,3) must be 160")
    _check(A[3][1] == 75, "mirror point (3,1) must be 75")
    _check(A[1][3] != A[3][1], "matrix must be asymmetric at (1,3) and (3,1)")
    _check(all(0 <= v <= 255 for row in A for v in row), "grayscale values must fit uint8")

    def text_on_gray(v: int) -> str:
        return "#fbf9f5" if v <= 120 else C["ink"]

    svg = Svg(1120, 896)
    y0 = svg.header(
        "Python 数学实验与建模 · 第 20 章 20.1 数字图像概述",
        "图像像素放大成数组：图像坐标 (x, y) 对应数组 A[x, y]",
        "4×4 局部像素块：行号 x 向下增大（行），列号 y 向右增大（列）；核对左上角与一个非对称点",
        "slate",
    )

    # ------------------------- Left panel: pixel mosaic ---------------------
    px, pw, ph = 36, 566, 520
    svg.card(px, y0, pw, ph, "① 局部像素放大（4×4 灰度块，每格 1 像素）", title_color=C["slate"], title_size=22.5)
    gx, gy, cell = 152, y0 + 116, 80
    # axis arrows (top-left origin)
    svg.arrow(gx, gy - 14, gx + 4 * cell + 14, gy - 14, color=C["ink"], sw=1.8, head_len=9, head_w=4)
    svg.text(px + pw - 8, gy - 28, "y：列（向右）", size=18, fill=C["muted"], anchor="end")
    svg.arrow(gx - 14, gy, gx - 14, gy + 4 * cell + 14, color=C["ink"], sw=1.8, head_len=9, head_w=4)
    svg.text(gx - 14, gy + 4 * cell + 36, "x（行，向下）", size=18, fill=C["muted"], anchor="middle")
    for j in range(4):
        svg.text(gx + j * cell + cell / 2, gy - 22, str(j), size=18, fill=C["tick"], anchor="middle")
    for i in range(4):
        svg.text(gx - 22, gy + i * cell + cell / 2 + 6, str(i), size=18, fill=C["tick"], anchor="end")
    for i in range(4):
        for j in range(4):
            v = A[i][j]
            cx, cy = gx + j * cell, gy + i * cell
            svg.rect(cx, cy, cell, cell, fill=f"rgb({v},{v},{v})", stroke=C["card"], sw=1.6)
            svg.text(cx + cell / 2, cy + cell / 2 + 8, str(v), size=21, fill=text_on_gray(v),
                     weight="700", anchor="middle")
    # highlights
    svg.rect(gx, gy, cell, cell, fill="none", stroke=C["gold"], sw=3.4, rx=2)
    svg.rect(gx + 3 * cell, gy + cell, cell, cell, fill="none", stroke=C["teal"], sw=3.6, rx=2)
    svg.rect(gx + cell, gy + 3 * cell, cell, cell, fill="none", stroke=C["rust"], sw=2.2, dash="6,4", rx=2)
    # leader labels to the right of highlighted cell row1 col3
    svg.line(gx + 4 * cell, gy + cell + cell / 2, gx + 4 * cell + 8, gy + cell + cell / 2, stroke=C["teal"], sw=1.8)
    svg.text(gx + 4 * cell + 12, gy + cell + cell / 2 + 7, "A[1,3]=160", size=18.5, fill=C["teal"], weight="700")
    svg.text(px + 26, y0 + 490, "灰度 0 纯黑、255 纯白；本例取 4 位小数值作 uint8 示例。", size=18.5, fill=C["muted"])

    # ------------------------- Right panel: correspondence ------------------
    rx, rw, rh = 616, 468, 520
    svg.card(rx, y0, rw, rh, "② 图像坐标 ↔ 数组 A[行, 列]", title_color=C["teal"], title_size=23)
    # two readout cards
    svg.rect(rx + 20, y0 + 66, 204, 94, rx=10, fill=C["gold_bg"], stroke=C["gold_bd"], sw=1.4)
    svg.text(rx + 32, y0 + 92, "左上角（原点）", size=18.5, fill=C["gold"], weight="700")
    svg.text(rx + 32, y0 + 122, "图像 (x, y) = (0, 0)", size=18.5, fill=C["ink"])
    svg.text(rx + 32, y0 + 148, "数组 A[0, 0] = 20", size=18.5, fill=C["gold"], weight="700")
    svg.rect(rx + 240, y0 + 66, 208, 94, rx=10, fill=C["teal_bg"], stroke=C["teal_bd"], sw=1.4)
    svg.text(rx + 252, y0 + 92, "非对称点", size=18.5, fill=C["teal"], weight="700")
    svg.text(rx + 252, y0 + 122, "图像 (x, y) = (1, 3)", size=18.5, fill=C["ink"])
    svg.text(rx + 252, y0 + 148, "数组 A[1, 3] = 160", size=18.5, fill=C["teal"], weight="700")
    svg.text(rx + 22, y0 + 174, "行号 x 向下增大，列号 y 向右增大；", size=18.5, fill=C["ink"])
    svg.text(rx + 22, y0 + 200, "A[x, y] 先取行 x、再取列 y，shape = (4, 4)。", size=18.5, fill=C["ink"])

    # compact array table
    tcx, tcy = rx + 68, y0 + 266
    tcw, tch = 56, 34
    svg.text(rx + 22, y0 + 236, "同一个矩阵 A（行 x，列 y）", size=19, fill=C["ink"], weight="700")
    for j in range(4):
        svg.text(tcx + j * tcw + tcw / 2, y0 + 256, f"y={j}", size=18, fill=C["muted"], anchor="middle")
    for i in range(4):
        svg.text(tcx - 10, tcy + i * tch + tch / 2 + 6, f"x={i}", size=18, fill=C["muted"], anchor="end")
        for j in range(4):
            v = A[i][j]
            cx, cy = tcx + j * tcw, tcy + i * tch
            svg.rect(cx, cy, tcw, tch, fill=f"rgb({v},{v},{v})", stroke=C["card"], sw=1.2)
            svg.text(cx + tcw / 2, cy + 24, str(v), size=18.5, fill=text_on_gray(v), weight="700", anchor="middle")
    svg.rect(tcx, tcy, tcw, tch, fill="none", stroke=C["gold"], sw=2.8, rx=1)
    svg.rect(tcx + 3 * tcw, tcy + tch, tcw, tch, fill="none", stroke=C["teal"], sw=3.0, rx=1)
    svg.rect(tcx + tcw, tcy + 3 * tch, tcw, tch, fill="none", stroke=C["rust"], sw=2.0, dash="5,3", rx=1)
    # note under table
    svg.note_box(rx + 18, y0 + 414, rw - 36, 86, [
        "对照：镜像位置 (x, y) = (3, 1) → A[3, 1] = 75，",
        "与 A[1, 3] = 160 不同，行列不能互换；",
        "PIL 的 crop 框却是 (左, 上, 右, 下)，注意坐标顺序。",
    ], fill=C["rust_bg"], stroke=C["rust_bd"], size=18, line_h=25)

    svg.footer_notes(708, [
        "图像坐标原点在左上角：x 向下（行号）增大，y 向右（列号）增大；数组 shape = (4, 4) 先行后列。",
        "核对左上角：图像 (0, 0) 与数组 A[0, 0] 都是 20；核对非对称点：(1, 3) 与 A[1, 3] 都是 160。",
        "镜像位置 (3, 1) 的值是 75 而不是 160，说明图像坐标与数组行列不能写反；裁剪时另留意 (左, 上, 右, 下) 顺序。",
    ], size=20)
    return svg.render()


GENERATORS = {
    37: fig37,
    38: fig38,
    39: fig39,
    40: fig40,
    41: fig41,
    42: fig42,
    43: fig43,
    44: fig44,
    45: fig45,
    46: fig46,
    47: fig47,
    48: fig48,
}

FILENAMES = {
    37: "37-list-alias-vs-copy-zh.svg",
    38: "38-five-library-dataflow-zh.svg",
    39: "39-numeric-integration-grids-zh.svg",
    40: "40-mean-median-outlier-zh.svg",
    41: "41-ahp-hierarchy-weights-zh.svg",
    42: "42-pca-principal-axis-zh.svg",
    43: "43-leslie-age-matrix-zh.svg",
    44: "44-fuzzy-membership-vs-probability-zh.svg",
    45: "45-grey-ago-iago-zh.svg",
    46: "46-simulated-annealing-temperatures-zh.svg",
    47: "47-moving-average-window-zh.svg",
    48: "48-image-pixel-coordinates-zh.svg",
}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", nargs="*", type=int, help="generate only these figure numbers")
    parser.add_argument("--truth-only", action="store_true", help="run truth assertions without writing SVG files")
    args = parser.parse_args()

    repo_root = SCRIPT_DIR.parent.parent
    out_dir = repo_root / "project" / "public" / "images" / "visuals-python"
    out_dir.mkdir(parents=True, exist_ok=True)

    nums = sorted(GENERATORS) if not args.only else [n for n in args.only if n in GENERATORS]
    for n in nums:
        svg_text = GENERATORS[n]()
        if args.truth_only:
            print(f"fig{n}: truth assertions passed")
            continue
        target = out_dir / FILENAMES[n]
        target.write_text(svg_text, encoding="utf-8", newline="\n")
        print(f"wrote {target.relative_to(repo_root).as_posix()} ({len(svg_text.encode('utf-8'))} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
