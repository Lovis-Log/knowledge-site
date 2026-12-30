#!/usr/bin/env python3
"""Generate mathematically accurate SVG teaching diagrams for Calculus Homework 01-09.

Output directory:
  project/public/images/campus-mathematical-analysis/hw01-*.svg .. hw09-*.svg

Design principles:
- LovisMind warm-paper editorial palette (#fbf9f5 canvas, #fffdf9 plot cards)
- Large readable fonts (20-32px on 1120px viewBox) for crisp mobile (375px) rendering
- Exact mathematical sampling, clipped curves, pill-backed labels to prevent collisions
- Built-in numerical assertions and XML/bounds checks
"""

from __future__ import annotations

import math
import os
import sys
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from html import escape
from pathlib import Path
from typing import Callable, Iterable, Sequence

sys.path.insert(0, str(Path(__file__).resolve().parent))
import svg_math_text as smt

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "project" / "public" / "images" / "campus-mathematical-analysis"

FONT = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', 'Segoe UI', Helvetica, Arial, sans-serif"

# LovisMind editorial palette
BG = "#fbf9f5"
CARD = "#fffdf9"
BORDER = "#d8d0c1"
DIVIDER = "#e7e1d6"
GRID = "#ebe5da"
INK = "#1b2b45"
MUTED = "#57534c"
BLUE = "#24527a"
BLUE_SOFT = "#e4eaf2"
RUST = "#9c4a2f"
RUST_SOFT = "#f5e6df"
GOLD = "#7d5a1e"
GOLD_SOFT = "#f3ead9"
OLIVE = "#46633a"
OLIVE_SOFT = "#e7eee2"
TEAL = "#25666b"
TEAL_SOFT = "#e1eff0"
NOTE_BG = "#faf4e9"
NOTE_BORDER = "#e0b878"


def fmt(v: float) -> str:
    if not math.isfinite(v):
        raise ValueError(f"Non-finite SVG coordinate: {v}")
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s == "-0" else s


def estimate_text_width(text: str, font_size: float) -> float:
    if smt.has_rich_math(text, slash_fractions=False):
        return smt.rich_width(text, font_size, bold=True, slash_fractions=False, font_family=FONT)
    w = 0.0
    for ch in text:
        if ord(ch) > 127 and ch not in "−·×πθξαβεδ√≤≥≠≈∞±°′²³⁴⁵⁶⁷⁸⁹⁰₁₂₃₄₅₆₇₈₉₀":
            w += font_size * 1.02
        elif ch in "MW@#%&":
            w += font_size * 0.85
        elif ch in "il1.,:;!|()[]/\\' ":
            w += font_size * 0.36
        else:
            w += font_size * 0.58
    return w


def wrap_text(text: str, max_width: float, font_size: float) -> list[str]:
    if estimate_text_width(text, font_size) <= max_width:
        return [text]
    lines: list[str] = []
    cur = ""
    for ch in text:
        cand = cur + ch
        if cur and estimate_text_width(cand, font_size) > max_width:
            lines.append(cur.rstrip())
            cur = ch.lstrip()
        else:
            cur = cand
    if cur:
        lines.append(cur.rstrip())
    # Keep short tails with the preceding clause, without splitting a formula.
    if len(lines) >= 2 and estimate_text_width(lines[-1], font_size) < max_width * .38:
        a, b = lines[-2:]
        for i in range(len(a) - 1, 0, -1):
            if a[i - 1] not in "，、。；：）":
                continue
            width = estimate_text_width(a[i:] + b, font_size)
            if .36 * max_width <= width <= max_width:
                lines[-2:] = [a[:i], (a[i:] + b).strip()]
                break
    return lines


class SvgCanvas:
    def __init__(self, width: int = 1120, height: int = 680, title: str = "", subtitle: str = ""):
        self.width = width
        self.height = height
        self.defs: list[str] = []
        self.body: list[str] = []
        self._clip_id = 0
        self._init_markers()
        self._bg_idx = len(self.body)
        self.rect(0, 0, width, height, fill=BG, rx=0)
        max_w = width - 72
        if title:
            tsize = 31.0
            while tsize > 23.0 and estimate_text_width(title, tsize) > max_w:
                tsize -= 1.0
            self.text(36, 50, title, size=tsize, weight="700", fill=INK)
        if subtitle:
            ssize = 21.5
            while ssize > 16.5 and estimate_text_width(subtitle, ssize) > max_w:
                ssize -= 0.5
            self.text(36, 84, subtitle, size=ssize, weight="400", fill=MUTED)
        if title or subtitle:
            self.line(36, 100, width - 36, 100, stroke=DIVIDER, stroke_width=2)

    def _init_markers(self) -> None:
        colors = {
            "ink": INK,
            "blue": BLUE,
            "rust": RUST,
            "gold": GOLD,
            "olive": OLIVE,
            "teal": TEAL,
            "muted": MUTED,
        }
        for name, col in colors.items():
            self.defs.append(
                f'<marker id="arr-{name}" viewBox="0 0 12 12" refX="10" refY="6" '
                f'markerWidth="9" markerHeight="9" orient="auto-start-reverse">'
                f'<path d="M 1 1.5 L 11 6 L 1 10.5 z" fill="{col}"/></marker>'
            )

    def add_clip_rect(self, x: float, y: float, w: float, h: float, rx: float = 0) -> str:
        self._clip_id += 1
        cid = f"clip-{self._clip_id}"
        self.defs.append(
            f'<clipPath id="{cid}"><rect x="{fmt(x)}" y="{fmt(y)}" '
            f'width="{fmt(w)}" height="{fmt(h)}" rx="{fmt(rx)}"/></clipPath>'
        )
        return cid

    def raw(self, snippet: str) -> None:
        self.body.append(snippet)

    def rect(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        fill: str = "none",
        stroke: str = "none",
        stroke_width: float = 0,
        rx: float = 0,
        fill_opacity: float | None = None,
        stroke_dasharray: str | None = None,
        clip_path: str | None = None,
    ) -> None:
        attrs = [
            f'x="{fmt(x)}"',
            f'y="{fmt(y)}"',
            f'width="{fmt(w)}"',
            f'height="{fmt(h)}"',
            f'fill="{fill}"',
        ]
        if rx:
            attrs.append(f'rx="{fmt(rx)}"')
        if stroke != "none" and stroke_width > 0:
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
        if fill_opacity is not None:
            attrs.append(f'fill-opacity="{fmt(fill_opacity)}"')
        if stroke_dasharray:
            attrs.append(f'stroke-dasharray="{stroke_dasharray}"')
        if clip_path:
            attrs.append(f'clip-path="url(#{clip_path})"')
        self.body.append(f"<rect {' '.join(attrs)}/>")

    def line(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        stroke: str = INK,
        stroke_width: float = 2,
        dasharray: str | None = None,
        marker_end: str | None = None,
        marker_start: str | None = None,
        opacity: float | None = None,
        clip_path: str | None = None,
    ) -> None:
        attrs = [
            f'x1="{fmt(x1)}"',
            f'y1="{fmt(y1)}"',
            f'x2="{fmt(x2)}"',
            f'y2="{fmt(y2)}"',
            f'stroke="{stroke}"',
            f'stroke-width="{fmt(stroke_width)}"',
            'stroke-linecap="round"',
        ]
        if dasharray:
            attrs.append(f'stroke-dasharray="{dasharray}"')
        if marker_end:
            attrs.append(f'marker-end="url(#{marker_end})"')
        if marker_start:
            attrs.append(f'marker-start="url(#{marker_start})"')
        if opacity is not None:
            attrs.append(f'stroke-opacity="{fmt(opacity)}"')
        if clip_path:
            attrs.append(f'clip-path="url(#{clip_path})"')
        self.body.append(f"<line {' '.join(attrs)}/>")

    def polyline(
        self,
        pts: Sequence[tuple[float, float]],
        stroke: str = BLUE,
        stroke_width: float = 3,
        fill: str = "none",
        dasharray: str | None = None,
        fill_opacity: float | None = None,
        clip_path: str | None = None,
    ) -> None:
        if len(pts) < 2:
            return
        pt_str = " ".join(f"{fmt(x)},{fmt(y)}" for x, y in pts)
        attrs = [
            f'points="{pt_str}"',
            f'fill="{fill}"',
            f'stroke="{stroke}"',
            f'stroke-width="{fmt(stroke_width)}"',
            'stroke-linecap="round"',
            'stroke-linejoin="round"',
        ]
        if dasharray:
            attrs.append(f'stroke-dasharray="{dasharray}"')
        if fill_opacity is not None:
            attrs.append(f'fill-opacity="{fmt(fill_opacity)}"')
        if clip_path:
            attrs.append(f'clip-path="url(#{clip_path})"')
        self.body.append(f"<polyline {' '.join(attrs)}/>")

    def polygon(
        self,
        pts: Sequence[tuple[float, float]],
        fill: str = BLUE_SOFT,
        stroke: str = "none",
        stroke_width: float = 0,
        fill_opacity: float | None = None,
        clip_path: str | None = None,
    ) -> None:
        if len(pts) < 3:
            return
        pt_str = " ".join(f"{fmt(x)},{fmt(y)}" for x, y in pts)
        attrs = [f'points="{pt_str}"', f'fill="{fill}"']
        if stroke != "none" and stroke_width > 0:
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
            attrs.append('stroke-linejoin="round"')
        if fill_opacity is not None:
            attrs.append(f'fill-opacity="{fmt(fill_opacity)}"')
        if clip_path:
            attrs.append(f'clip-path="url(#{clip_path})"')
        self.body.append(f"<polygon {' '.join(attrs)}/>")

    def circle(
        self,
        cx: float,
        cy: float,
        r: float,
        fill: str = BLUE,
        stroke: str = "none",
        stroke_width: float = 0,
        dasharray: str | None = None,
        clip_path: str | None = None,
    ) -> None:
        attrs = [f'cx="{fmt(cx)}"', f'cy="{fmt(cy)}"', f'r="{fmt(r)}"', f'fill="{fill}"']
        if stroke != "none" and stroke_width > 0:
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
        if dasharray:
            attrs.append(f'stroke-dasharray="{dasharray}"')
        if clip_path:
            attrs.append(f'clip-path="url(#{clip_path})"')
        self.body.append(f"<circle {' '.join(attrs)}/>")

    def dot(self, cx: float, cy: float, color: str = RUST, r: float = 6.0, hollow: bool = False) -> None:
        if hollow:
            self.circle(cx, cy, r, fill=CARD, stroke=color, stroke_width=3.0)
        else:
            self.circle(cx, cy, r + 2.0, fill=CARD, stroke=color, stroke_width=2.6)
            self.circle(cx, cy, r - 1.5, fill=color)

    def text(
        self,
        x: float,
        y: float,
        content: str,
        size: float = 22,
        weight: str = "600",
        fill: str = INK,
        anchor: str = "start",
    ) -> None:
        if smt.has_rich_math(content, slash_fractions=False):
            self.body.append(
                smt.render_math_text(
                    content,
                    x=x,
                    y=y,
                    size=size,
                    fill=fill,
                    weight=weight,
                    anchor=anchor,
                    font_family=FONT,
                    slash_fractions=False,
                )
            )
            return
        self.body.append(
            f'<text x="{fmt(x)}" y="{fmt(y)}" font-family="{escape(FONT)}" '
            f'font-size="{fmt(size)}" font-weight="{weight}" fill="{fill}" '
            f'text-anchor="{anchor}">{escape(content)}</text>'
        )

    def pill_label(
        self,
        x: float,
        y: float,
        content: str,
        size: float = 21,
        weight: str = "700",
        fill: str = INK,
        anchor: str = "start",
        bg: str = CARD,
        bg_opacity: float = 0.93,
        pad_x: float = 7,
        pad_y: float = 4,
        border: str = "none",
    ) -> None:
        rich = smt.has_rich_math(content, slash_fractions=False)
        tw = estimate_text_width(content, size)
        rw = tw + 2 * pad_x
        rh = size * 1.18 + 2 * pad_y
        if anchor == "middle":
            rx = x - rw / 2
        elif anchor == "end":
            rx = x - rw + pad_x
        else:
            rx = x - pad_x
        ry = y - size * 0.88 - pad_y
        if rich:
            rh = max(rh, size * 1.55 + 2 * pad_y)
            ry = y - size * 1.16 - pad_y
        self.rect(
            rx,
            ry,
            rw,
            rh,
            fill=bg,
            fill_opacity=bg_opacity,
            rx=6,
            stroke=border,
            stroke_width=1.4 if border != "none" else 0,
        )
        self.text(x, y, content, size=size, weight=weight, fill=fill, anchor=anchor)

    def card(self, x: float, y: float, w: float, h: float, badge: str, heading: str) -> None:
        self.rect(x, y, w, h, fill=CARD, stroke=BORDER, stroke_width=2, rx=16)
        bw = max(46, estimate_text_width(badge, 22) + 22)
        self.rect(x + 20, y + 14, bw, 34, fill=GOLD_SOFT, rx=10)
        self.text(x + 20 + bw / 2, y + 38, badge, size=21, weight="700", fill=GOLD, anchor="middle")
        hx = x + 20 + bw + 14
        max_hw = x + w - 18 - hx
        hsize = 24.0
        while hsize > 17.5 and estimate_text_width(heading, hsize) > max_hw:
            hsize -= 0.5
        self.text(hx, y + 39, heading, size=hsize, weight="700", fill=INK)
        self.line(x + 18, y + 58, x + w - 18, y + 58, stroke=DIVIDER, stroke_width=1.5)

    def footer_note(self, y: float, lines: Sequence[str], badge: str = "读图") -> None:
        fs = 20.5
        max_w = self.width - 36 - 146 - 20
        wrapped: list[str] = []
        for line in lines:
            wrapped.extend(wrap_text(line.removeprefix("读图："), max_w, fs))
        line_h = 40 if any(smt.has_rich_math(line, slash_fractions=False) for line in wrapped) else 30
        h = 26 + line_h * len(wrapped)
        needed_h = int(math.ceil(y + h + 22))
        if needed_h > self.height:
            self.height = needed_h
            self.body[self._bg_idx] = (
                f'<rect x="0" y="0" width="{fmt(self.width)}" height="{fmt(self.height)}" fill="{BG}"/>'
            )
        self.rect(36, y, self.width - 72, h, fill=NOTE_BG, stroke=NOTE_BORDER, stroke_width=2, rx=14)
        self.rect(52, y + 14, 76, 34, fill=GOLD_SOFT, rx=10)
        self.text(90, y + 38, badge, size=21, weight="700", fill=GOLD, anchor="middle")
        for idx, line in enumerate(wrapped):
            self.text(146, y + 39 + idx * line_h, line, size=fs, weight="400", fill=INK)

    def render(self) -> str:
        defs_str = "\n".join(f"  {d}" for d in self.defs)
        body_str = "\n".join(self.body)
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.width} {self.height}" '
            f'width="{self.width}" height="{self.height}" role="img">\n'
            f"<defs>\n{defs_str}\n</defs>\n"
            f"{body_str}\n"
            f"</svg>\n"
        )


@dataclass
class PlotBox:
    canvas: SvgCanvas
    x: float
    y: float
    w: float
    h: float
    xmin: float
    xmax: float
    ymin: float
    ymax: float

    def __post_init__(self) -> None:
        self.clip = self.canvas.add_clip_rect(self.x, self.y, self.w, self.h)

    def sx(self, xv: float) -> float:
        return self.x + (xv - self.xmin) / (self.xmax - self.xmin) * self.w

    def sy(self, yv: float) -> float:
        return self.y + (self.ymax - yv) / (self.ymax - self.ymin) * self.h

    def pt(self, xv: float, yv: float) -> tuple[float, float]:
        return (self.sx(xv), self.sy(yv))

    def draw_grid(
        self,
        xticks: Sequence[float] = (),
        yticks: Sequence[float] = (),
        xlabels: dict[float, str] | None = None,
        ylabels: dict[float, str] | None = None,
        xlabel: str = "x",
        ylabel: str = "y",
        show_axes: bool = True,
    ) -> None:
        xlabels = xlabels or {}
        ylabels = ylabels or {}
        for xv in xticks:
            px = self.sx(xv)
            self.canvas.line(px, self.y, px, self.y + self.h, stroke=GRID, stroke_width=1.2)
        for yv in yticks:
            py = self.sy(yv)
            self.canvas.line(self.x, py, self.x + self.w, py, stroke=GRID, stroke_width=1.2)

        if show_axes:
            # x-axis
            if self.ymin <= 0 <= self.ymax:
                y0 = self.sy(0)
                self.canvas.line(
                    self.x - 4, y0, self.x + self.w + 10, y0,
                    stroke=INK, stroke_width=2.2, marker_end="arr-ink"
                )
                self.canvas.text(self.x + self.w + 16, y0 + 7, xlabel, size=22, weight="700", fill=INK)
            else:
                y0 = self.y + self.h
                self.canvas.line(self.x, y0, self.x + self.w + 8, y0, stroke=INK, stroke_width=2.0, marker_end="arr-ink")
                self.canvas.text(self.x + self.w + 14, y0 + 6, xlabel, size=22, weight="700", fill=INK)

            # y-axis
            if self.xmin <= 0 <= self.xmax:
                x0 = self.sx(0)
                self.canvas.line(
                    x0, self.y + self.h + 4, x0, self.y - 10,
                    stroke=INK, stroke_width=2.2, marker_end="arr-ink"
                )
                self.canvas.text(x0 + 12, self.y - 4, ylabel, size=22, weight="700", fill=INK)
            else:
                x0 = self.x
                self.canvas.line(x0, self.y + self.h, x0, self.y - 8, stroke=INK, stroke_width=2.0, marker_end="arr-ink")
                self.canvas.text(x0 + 12, self.y - 2, ylabel, size=22, weight="700", fill=INK)

            # tick labels
            y_axis_y = self.sy(0) if self.ymin <= 0 <= self.ymax else self.y + self.h
            x_axis_x = self.sx(0) if self.xmin <= 0 <= self.xmax else self.x
            for xv, lbl in xlabels.items():
                px = self.sx(xv)
                self.canvas.line(px, y_axis_y - 5, px, y_axis_y + 5, stroke=INK, stroke_width=1.8)
                self.canvas.pill_label(px, y_axis_y + 27, lbl, size=19, weight="600", fill=MUTED, anchor="middle", pad_x=4, pad_y=1)
            for yv, lbl in ylabels.items():
                py = self.sy(yv)
                self.canvas.line(x_axis_x - 5, py, x_axis_x + 5, py, stroke=INK, stroke_width=1.8)
                self.canvas.pill_label(x_axis_x - 10, py + 7, lbl, size=19, weight="600", fill=MUTED, anchor="end", pad_x=4, pad_y=1)

    def plot_curve(
        self,
        fn: Callable[[float], float | None],
        x_start: float,
        x_end: float,
        samples: int = 240,
        stroke: str = BLUE,
        stroke_width: float = 3.5,
        dasharray: str | None = None,
        jump_limit: float | None = None,
    ) -> None:
        if jump_limit is None:
            jump_limit = (self.ymax - self.ymin) * 1.4
        seg: list[tuple[float, float]] = []
        prev_y: float | None = None
        for i in range(samples + 1):
            xv = x_start + (x_end - x_start) * i / samples
            yv = fn(xv)
            if yv is None or not math.isfinite(yv) or yv < self.ymin - 3 * (self.ymax - self.ymin) or yv > self.ymax + 3 * (self.ymax - self.ymin):
                if len(seg) >= 2:
                    self.canvas.polyline(seg, stroke=stroke, stroke_width=stroke_width, dasharray=dasharray, clip_path=self.clip)
                seg = []
                prev_y = None
                continue
            if prev_y is not None and abs(yv - prev_y) > jump_limit:
                if len(seg) >= 2:
                    self.canvas.polyline(seg, stroke=stroke, stroke_width=stroke_width, dasharray=dasharray, clip_path=self.clip)
                seg = []
            seg.append(self.pt(xv, yv))
            prev_y = yv
        if len(seg) >= 2:
            self.canvas.polyline(seg, stroke=stroke, stroke_width=stroke_width, dasharray=dasharray, clip_path=self.clip)

    def shade_under(
        self,
        fn: Callable[[float], float],
        x_start: float,
        x_end: float,
        base_y: float = 0.0,
        samples: int = 120,
        fill: str = BLUE_SOFT,
        fill_opacity: float = 0.65,
    ) -> None:
        pts: list[tuple[float, float]] = [self.pt(x_start, base_y)]
        for i in range(samples + 1):
            xv = x_start + (x_end - x_start) * i / samples
            yv = max(self.ymin, min(self.ymax, fn(xv)))
            pts.append(self.pt(xv, yv))
        pts.append(self.pt(x_end, base_y))
        self.canvas.polygon(pts, fill=fill, fill_opacity=fill_opacity, clip_path=self.clip)


# ============================================================================
# HOMEWORK 01 DIAGRAMS
# ============================================================================

def gen_hw01_q02() -> SvgCanvas:
    c = SvgCanvas(
        1120, 560,
        "题 2　集合对称变换 E⁻ = {x | −x ∈ E} 与 inf E⁻ = −sup E",
        "关于原点对称把上界翻成下界，把逼近上确界的点 x₀ 翻成逼近下确界的点 y₀ = −x₀",
    )
    c.card(36, 120, 1048, 300, "数轴", "反射对应：x ↦ −x 把 E 映成 E⁻，不等号全部反向")

    y_axis = 290
    c.line(76, y_axis, 1044, y_axis, stroke=INK, stroke_width=2.6, marker_end="arr-ink")
    c.text(1054, y_axis + 7, "ℝ", size=24, weight="700", fill=INK)

    # Origin
    ox = 560
    c.line(ox, 200, ox, 376, stroke=MUTED, stroke_width=1.8, dasharray="6 5")
    c.dot(ox, y_axis, color=INK, r=5)
    c.pill_label(ox, y_axis + 32, "0", size=22, fill=INK, anchor="middle")

    # E on right: [650, 910], alpha=910, alpha-eps=835, x0=878
    e_l, e_r = 660, 910
    eps_px = 75
    x0 = 876
    c.rect(e_l, y_axis - 11, e_r - e_l, 22, fill=BLUE_SOFT, stroke=BLUE, stroke_width=2.4, rx=8)
    c.pill_label((e_l + e_r) / 2 - 40, y_axis - 26, "集合 E", size=23, fill=BLUE, anchor="middle")

    # E^- on left: mirror around ox=560 -> [210, 460]
    em_r = 2 * ox - e_l
    em_l = 2 * ox - e_r
    y0 = 2 * ox - x0
    assert em_l == 210 and em_r == 460 and y0 == 244

    c.rect(em_l, y_axis - 11, em_r - em_l, 22, fill=RUST_SOFT, stroke=RUST, stroke_width=2.4, rx=8)
    c.pill_label((em_l + em_r) / 2 + 40, y_axis - 26, "集合 E⁻", size=23, fill=RUST, anchor="middle")

    # sup E = alpha and -alpha
    c.dot(e_r, y_axis, color=BLUE, r=6, hollow=True)
    c.pill_label(e_r + 8, y_axis + 34, "α = sup E", size=21, fill=BLUE, anchor="middle")

    c.dot(em_l, y_axis, color=RUST, r=6, hollow=True)
    c.pill_label(em_l - 8, y_axis + 34, "−α = inf E⁻", size=21, fill=RUST, anchor="middle")

    # alpha - eps and -alpha + eps
    c.line(e_r - eps_px, y_axis - 18, e_r - eps_px, y_axis + 18, stroke=GOLD, stroke_width=2.4)
    c.pill_label(e_r - eps_px - 6, y_axis + 64, "α − ε", size=20, fill=GOLD, anchor="middle")

    c.line(em_l + eps_px, y_axis - 18, em_l + eps_px, y_axis + 18, stroke=GOLD, stroke_width=2.4)
    c.pill_label(em_l + eps_px + 6, y_axis + 64, "−α + ε", size=20, fill=GOLD, anchor="middle")

    # x0 and y0 = -x0
    c.dot(x0, y_axis, color=OLIVE, r=6)
    c.pill_label(x0, y_axis - 42, "x₀ ∈ E", size=20, fill=OLIVE, anchor="middle")

    c.dot(y0, y_axis, color=OLIVE, r=6)
    c.pill_label(y0, y_axis - 42, "y₀ = −x₀ ∈ E⁻", size=20, fill=OLIVE, anchor="middle")

    # Reflection arc from x0 to y0
    c.raw(
        f'<path d="M {x0} {y_axis - 64} Q {ox} 166 {y0} {y_axis - 64}" '
        f'fill="none" stroke="{GOLD}" stroke-width="2.6" stroke-dasharray="7 5" marker-end="url(#arr-gold)"/>'
    )
    c.pill_label(ox, 206, "乘 −1 翻转：x₀ > α − ε  ⇔  y₀ = −x₀ < −α + ε", size=20, fill=GOLD, anchor="middle", bg=NOTE_BG)

    c.footer_note(438, [
        "先证是下界：任意 y ∈ E⁻ 有 −y ∈ E，故 −y ≤ α ⇒ y ≥ −α（整块 E⁻ 都在 −α 右侧）。",
        "再证最大下界：E 在 (α−ε, α] 内必有 x₀，翻转后 y₀ = −x₀ 落在 [−α, −α+ε) 内，故 −α+ε 不是下界。",
    ])
    return c


def gen_hw01_q05() -> SvgCanvas:
    c = SvgCanvas(
        1120, 680,
        "题 5　迭代函数 fₙ(x) = x / √(1 + n x²) 的逐次压缩过程",
        "每迭代一次，水平渐近线高度从 ±1 收缩到 ±1/√n，全实数轴上光滑无奇点",
    )
    c.card(36, 120, 1048, 424, "图像", "n = 1, 2, 4, 10 时的曲线与水平渐近线 y = ±1/√n")
    pb = PlotBox(c, 110, 200, 740, 320, -4.2, 4.2, -1.25, 1.25)
    pb.draw_grid(
        xticks=[-4, -3, -2, -1, 0, 1, 2, 3, 4],
        yticks=[-1, -0.5, 0, 0.5, 1],
        xlabels={-3: "−3", -2: "−2", -1: "−1", 1: "1", 2: "2", 3: "3"},
        ylabels={-1: "−1", -0.5: "−0.5", 0.5: "0.5", 1: "1"},
    )

    specs = [
        (1, BLUE, 3.6, "f₁(x) = x/√(1+x²)", "±1"),
        (2, TEAL, 3.2, "f₂(x) = x/√(1+2x²)", "±1/√2 ≈ ±0.71"),
        (4, GOLD, 3.0, "f₄(x) = x/√(1+4x²)", "±0.5"),
        (10, RUST, 2.8, "f₁₀(x) = x/√(1+10x²)", "±1/√10 ≈ ±0.32"),
    ]
    for n, col, sw, _, _ in specs:
        asym = 1.0 / math.sqrt(n)
        c.line(pb.sx(-4.2), pb.sy(asym), pb.sx(4.2), pb.sy(asym), stroke=col, stroke_width=1.4, dasharray="6 5", opacity=0.55)
        pb.plot_curve(lambda x, n=n: x / math.sqrt(1 + n * x * x), -4.2, 4.2, samples=260, stroke=col, stroke_width=sw)

    # Check exact value at x=1 for n=1,2,4
    assert abs(1 / math.sqrt(2) - 0.70710678) < 1e-6
    assert abs(1 / math.sqrt(5) - 0.4472136) < 1e-6

    # Legend card on right
    lx, ly = 872, 204
    c.rect(lx, ly, 192, 310, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(lx + 16, ly + 32, "渐近线 ±1/√n", size=20, weight="700", fill=INK)
    for idx, (n, col, sw, lbl, asym_lbl) in enumerate(specs):
        ry = ly + 66 + idx * 60
        c.line(lx + 16, ry, lx + 48, ry, stroke=col, stroke_width=sw + 0.6)
        c.text(lx + 56, ry + 6, f"n = {n}", size=20, weight="700", fill=col)
        c.text(lx + 18, ry + 32, f"上界 {asym_lbl}", size=18, weight="400", fill=MUTED)

    c.footer_note(562, [
        "读图：原点附近切线斜率恒为 fₙ'(0) = 1，但 x 越大，分母 √(1+nx²) 把曲线越快压平到 ±1/√n。",
        "迭代一次把 y = x/√(1+kx²) 代入 f，分母里多出一个 x²，于是 k → k+1，定义域始终为全实轴 ℝ。",
    ])
    return c


def gen_hw01_q06() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 6　双射 f(i, j) = 2ⁱ⁻¹(2j − 1)：ℕ × ℕ 到 ℕ 的唯一分解网格",
        "行号 i 决定含因子 2 的个数 i−1，列号 j 决定奇数部分 2j−1，每个正整数恰好落入一格",
    )
    c.card(36, 120, 1048, 404, "网格", "坐标 (i, j) → 2ⁱ⁻¹(2j − 1) 分布表（1 ≤ i ≤ 4, 1 ≤ j ≤ 5）")

    x0, y0 = 225, 240
    cw, ch = 152, 62
    cols = 5
    rows = 4

    # Column headers
    for j in range(1, cols + 1):
        cx = x0 + (j - 0.5) * cw
        c.rect(x0 + (j - 1) * cw + 6, y0 - 52, cw - 12, 40, fill=BLUE_SOFT, rx=8)
        c.text(cx, y0 - 24, f"j={j} (奇 {2*j-1})", size=19, weight="700", fill=BLUE, anchor="middle")

    # Row headers
    for i in range(1, rows + 1):
        ry = y0 + (i - 1) * ch
        c.rect(58, ry + 6, 154, ch - 12, fill=GOLD_SOFT, rx=8)
        p2 = 2 ** (i - 1)
        c.text(135, ry + 38, f"i={i} (×{p2})", size=20, weight="700", fill=GOLD, anchor="middle")

    # Grid cells
    seen = set()
    for i in range(1, rows + 1):
        for j in range(1, cols + 1):
            val = (2 ** (i - 1)) * (2 * j - 1)
            assert val not in seen
            seen.add(val)
            rx = x0 + (j - 1) * cw + 6
            ry = y0 + (i - 1) * ch + 6
            hl = val == 12
            fill = RUST_SOFT if hl else BG
            stroke = RUST if hl else BORDER
            c.rect(rx, ry, cw - 12, ch - 12, fill=fill, stroke=stroke, stroke_width=2.2 if hl else 1.4, rx=8)
            c.text(rx + (cw - 12) / 2, ry + 29, f"{val}", size=24, weight="700", fill=RUST if hl else INK, anchor="middle")
            c.text(rx + (cw - 12) / 2, ry + 46, f"({i}, {j})", size=15, weight="400", fill=RUST if hl else MUTED, anchor="middle")

    c.text(x0 + cols * cw + 22, y0 + 2 * ch, "⋯", size=34, weight="700", fill=MUTED, anchor="middle")
    c.text(x0 + 2.5 * cw, y0 + rows * ch + 24, "⋮  （每行都是奇数乘 2ⁱ⁻¹，行与行互不相交）", size=20, weight="600", fill=MUTED, anchor="middle")

    c.footer_note(542, [
        "反查样例（红框）：给定 n = 12，先把因子 2 全部提出得 12 = 2² × 3，于是 p = 2 ⇒ i = 3，2j−1 = 3 ⇒ j = 2。",
        "由算术基本定理，2 的幂次与奇数因子都唯一，因此不同格子不会撞值（单射），每个正整数都有格（满射）。",
    ])
    return c


def gen_hw01_q09() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "题 9　恒等式 arctan(1/2) + arctan(1/3) = π/4 的整数格点几何直观",
        "在 4 × 4 方格中，向量 AB = (3, 1) 与 AH = (2, 2) 直接拼出 arctan(1/3) + arctan(1/2) = 45°",
    )
    c.card(36, 120, 580, 396, "格点", "4 × 4 网格中的精确直角三角形")
    pb = PlotBox(c, 92, 198, 456, 290, -0.3, 4.4, -0.3, 3.0)
    # Use equal aspect ratio: 4.7 units in 456px -> 97 px/unit, 3.3 units -> 320px. Adjust box to exact square grid!
    unit = 86.0
    gx0, gy0 = 112.0, 476.0  # origin A(0,0)

    def gp(x: float, y: float) -> tuple[float, float]:
        return (gx0 + x * unit, gy0 - y * unit)

    # 4 x 3 grid
    for ix in range(5):
        p1, p2 = gp(ix, 0), gp(ix, 3)
        c.line(p1[0], p1[1], p2[0], p2[1], stroke=GRID, stroke_width=1.5)
    for iy in range(4):
        p1, p2 = gp(0, iy), gp(4, iy)
        c.line(p1[0], p1[1], p2[0], p2[1], stroke=GRID, stroke_width=1.5)

    A, B, H, C_pt = gp(0, 0), gp(3, 1), gp(2, 2), gp(3, 3)
    # Verify exact math:
    # vec AH = (2,2), vec HB = (1,-1) -> dot = 0, |AH| = 2*sqrt(2), |HB| = sqrt(2) -> tan(HAB) = 1/2
    assert 2 * 1 + 2 * (-1) == 0
    assert abs(math.atan(1 / 2) + math.atan(1 / 3) - math.pi / 4) < 1e-12

    # Shaded triangles
    c.polygon([A, gp(3, 0), B], fill=BLUE_SOFT, fill_opacity=0.65)
    c.polygon([A, B, H], fill=GOLD_SOFT, fill_opacity=0.68)

    # Right angle marks
    # at (3,0)
    r1, r2, r3 = gp(2.82, 0), gp(2.82, 0.18), gp(3, 0.18)
    c.polyline([r1, r2, r3], stroke=BLUE, stroke_width=2.0)
    # at H(2,2): directions along HA=(-1,-1)/sqrt2 and HB=(1,-1)/sqrt2
    s = 0.17
    ha = gp(2 - s, 2 - s)
    hab = gp(2, 2 - 2 * s)
    hb = gp(2 + s, 2 - s)
    c.polyline([ha, hab, hb], stroke=RUST, stroke_width=2.2)

    # Axes and rays
    c.line(*gp(-0.2, 0), *gp(4.25, 0), stroke=INK, stroke_width=2.4, marker_end="arr-ink")
    c.line(*gp(0, -0.15), *gp(0, 3.15), stroke=INK, stroke_width=2.4, marker_end="arr-ink")
    c.line(*A, *C_pt, stroke=OLIVE, stroke_width=3.2)
    c.line(*A, *B, stroke=BLUE, stroke_width=3.2)
    c.line(*H, *B, stroke=RUST, stroke_width=3.2)
    c.line(*gp(3, 0), *B, stroke=BLUE, stroke_width=2.4, dasharray="6 4")

    # Angle arcs at A
    r_b = 98
    a_b = math.atan(1 / 3)
    a_45 = math.pi / 4
    c.raw(
        f'<path d="M {fmt(A[0] + r_b)} {fmt(A[1])} A {r_b} {r_b} 0 0 0 '
        f'{fmt(A[0] + r_b * math.cos(a_b))} {fmt(A[1] - r_b * math.sin(a_b))}" '
        f'fill="none" stroke="{BLUE}" stroke-width="3.2"/>'
    )
    r_a = 122
    c.raw(
        f'<path d="M {fmt(A[0] + r_a * math.cos(a_b))} {fmt(A[1] - r_a * math.sin(a_b))} A {r_a} {r_a} 0 0 0 '
        f'{fmt(A[0] + r_a * math.cos(a_45))} {fmt(A[1] - r_a * math.sin(a_45))}" '
        f'fill="none" stroke="{RUST}" stroke-width="3.2"/>'
    )

    c.dot(*A, color=INK, r=5)
    c.dot(*B, color=BLUE, r=6)
    c.dot(*H, color=RUST, r=6)
    c.dot(*C_pt, color=OLIVE, r=5)

    c.pill_label(A[0] - 8, A[1] + 28, "A(0,0)", size=20, fill=INK, anchor="middle")
    c.pill_label(B[0] + 14, B[1] + 6, "B(3,1)", size=20, fill=BLUE, anchor="start")
    c.pill_label(H[0] - 12, H[1] - 10, "H(2,2)", size=20, fill=RUST, anchor="end")
    c.pill_label(C_pt[0] + 12, C_pt[1] + 4, "y = x (45°)", size=20, fill=OLIVE, anchor="start")
    c.pill_label(A[0] + 132, A[1] - 14, "β = arctan(1/3)", size=18.5, fill=BLUE, anchor="start")
    c.pill_label(A[0] + 82, A[1] - 96, "α = arctan(1/2)", size=18.5, fill=RUST, anchor="start")

    # Right explanation card
    c.card(636, 120, 448, 396, "推理", "为何必须先限定角的范围？")
    c.rect(660, 198, 400, 96, fill=BLUE_SOFT, stroke=BLUE, stroke_width=1.8, rx=12)
    c.text(680, 232, "1. 格点几何读数", size=22, weight="700", fill=BLUE)
    c.text(680, 264, "|AH| = 2√2，|HB| = √2，AH ⊥ HB", size=20, weight="600", fill=INK)
    c.text(680, 286, "⇒ tan α = 1/2，tan β = 1/3，α+β = 45°", size=19, weight="400", fill=MUTED)

    c.rect(660, 310, 400, 90, fill=GOLD_SOFT, stroke=GOLD, stroke_width=1.8, rx=12)
    c.text(680, 344, "2. 代数证明的关键一步", size=22, weight="700", fill=GOLD)
    c.text(680, 378, "tan(α+β) = 1 只推出 α+β = π/4 + kπ", size=20, weight="600", fill=INK)

    c.rect(660, 416, 400, 82, fill=OLIVE_SOFT, stroke=OLIVE, stroke_width=1.8, rx=12)
    c.text(680, 450, "3. 单射区间锁死 k = 0", size=22, weight="700", fill=OLIVE)
    c.text(680, 482, "0 < α, β < π/4 ⇒ α+β ∈ (0, π/2)", size=20, weight="600", fill=INK)

    c.footer_note(534, [
        "读图：蓝色直角三角形底 3 高 1 给出 β = arctan(1/3)；金色直角三角形 △AHB 中 |HB|/|AH| = 1/2 给出 α。",
        "两者无缝拼在对角线 y = x 下方，既直观印证和为 π/4，也说明 α + β 严格落在第一象限 (0, π/2) 内。",
    ])
    return c


def gen_hw01_q10() -> SvgCanvas:
    c = SvgCanvas(
        1120, 670,
        "题 10　对合双射 f(x) 在任意非退化子区间 I 上都不单调",
        "有理点落在上升线 y = x，无理点落在下降线 y = 1 − x；任意小区间内两类点都稠密",
    )
    c.card(36, 120, 1048, 416, "双线", "f(x) = x (x ∈ ℚ) 与 f(x) = 1 − x (x ∉ ℚ) 的图像与局部非单调性")

    pb = PlotBox(c, 110, 200, 560, 306, -0.08, 1.08, -0.08, 1.12)
    pb.draw_grid(
        xticks=[0, 0.25, 0.5, 0.75, 1.0],
        yticks=[0, 0.5, 1.0],
        xlabels={0: "0", 0.5: "0.5", 1.0: "1"},
        ylabels={0.5: "0.5", 1.0: "1"},
    )

    # Highlight arbitrary subinterval I = [0.62, 0.88]
    il, ir = 0.62, 0.88
    c.rect(pb.sx(il), pb.y, pb.sx(ir) - pb.sx(il), pb.h, fill=GOLD_SOFT, fill_opacity=0.65, clip_path=pb.clip)
    c.line(pb.sx(il), pb.y, pb.sx(il), pb.y + pb.h, stroke=GOLD, stroke_width=1.6, dasharray="5 4")
    c.line(pb.sx(ir), pb.y, pb.sx(ir), pb.y + pb.h, stroke=GOLD, stroke_width=1.6, dasharray="5 4")
    c.pill_label(pb.sx((il + ir) / 2), pb.y + 24, "任意子区间 I", size=20, fill=GOLD, anchor="middle", bg=NOTE_BG)

    # Dotted lines for y=x (rationals) and y=1-x (irrationals)
    c.line(*pb.pt(0, 0), *pb.pt(1, 1), stroke=BLUE, stroke_width=3.6, dasharray="3 7")
    c.line(*pb.pt(0, 1), *pb.pt(1, 0), stroke=RUST, stroke_width=3.6, dasharray="8 6")

    # Rational rising pair q1 < q2 in I
    q1, q2 = 0.68, 0.82
    c.dot(*pb.pt(q1, q1), color=BLUE, r=6.5)
    c.dot(*pb.pt(q2, q2), color=BLUE, r=6.5)
    c.line(*pb.pt(q1, q1), *pb.pt(q2, q2), stroke=BLUE, stroke_width=3.0, marker_end="arr-blue")

    # Irrational falling pair r1 < r2 in I
    r1, r2 = 0.67, 0.83
    c.dot(*pb.pt(r1, 1 - r1), color=RUST, r=6.5)
    c.dot(*pb.pt(r2, 1 - r2), color=RUST, r=6.5)
    c.line(*pb.pt(r1, 1 - r1), *pb.pt(r2, 1 - r2), stroke=RUST, stroke_width=3.0, marker_end="arr-rust")

    c.pill_label(*pb.pt(0.24, 0.34), "有理点：y = x（上升）", size=20, fill=BLUE, anchor="middle")
    c.pill_label(*pb.pt(0.24, 0.84), "无理点：y = 1 − x（下降）", size=20, fill=RUST, anchor="middle")

    # Right summary panel
    rx = 716
    c.rect(rx, 202, 344, 134, fill=BLUE_SOFT, stroke=BLUE, stroke_width=1.8, rx=12)
    c.text(rx + 18, 236, "为什么自动是双射？（对合）", size=21, weight="700", fill=BLUE)
    c.text(rx + 18, 270, "x ∈ ℚ ⇒ f(f(x)) = x", size=20, weight="600", fill=INK)
    c.text(rx + 18, 302, "x ∉ ℚ ⇒ 1 − (1 − x) = x", size=20, weight="600", fill=INK)
    c.text(rx + 18, 328, "（值域始终留在 [0, 1] 内）", size=18, weight="400", fill=MUTED)

    c.rect(rx, 356, 344, 150, fill=RUST_SOFT, stroke=RUST, stroke_width=1.8, rx=12)
    c.text(rx + 18, 390, "为什么在 I 上不单调？", size=21, weight="700", fill=RUST)
    c.text(rx + 18, 424, "• 取 q₁ < q₂ ∈ I∩ℚ：f(q₁) < f(q₂)", size=19, weight="600", fill=BLUE)
    c.text(rx + 18, 456, "• 取 r₁ < r₂ ∈ I∖ℚ：f(r₁) > f(r₂)", size=19, weight="600", fill=RUST)
    c.text(rx + 18, 488, "⇒ 同一区间内既有升又有降", size=20, weight="700", fill=INK)

    c.footer_note(554, [
        "读图：在黄色竖带 I 中，蓝色虚线上的有理点随 x 增大而升高，红色虚线上的无理点随 x 增大而降低。",
        "两条线在 (0.5, 0.5) 交叉，但任一非退化子区间 I（哪怕不含 0.5）里都同时稠密地含两类点。",
    ])
    return c


# ============================================================================
# HOMEWORK 02 DIAGRAMS
# ============================================================================

def gen_hw02_q03() -> SvgCanvas:
    c = SvgCanvas(
        1120, 680,
        "题 3　e 的双侧单调夹逼与欧拉常数 xₙ = ∑(1/k) − ln n 的面积几何",
        "左图：aₙ = (1+1/n)ⁿ 严格增、bₙ = (1+1/n)ⁿ⁺¹ 严格减同趋于 e；右图：调和矩形减去曲线下面积",
    )
    # Left panel: a_n and b_n converging to e
    c.card(36, 120, 512, 424, "夹逼", "aₙ ↗ e ↙ bₙ（n = 1, …, 8）")
    pb1 = PlotBox(c, 102, 200, 412, 304, 0.5, 8.6, 1.8, 4.25)
    pb1.draw_grid(
        xticks=[1, 2, 3, 4, 5, 6, 7, 8],
        yticks=[2.0, 2.5, 3.0, 3.5, 4.0],
        xlabels={1: "1", 2: "2", 4: "4", 6: "6", 8: "8"},
        ylabels={2.0: "2", 3.0: "3", 4.0: "4"},
        xlabel="n",
        ylabel="",
    )
    e_val = math.e
    c.line(pb1.sx(0.5), pb1.sy(e_val), pb1.sx(8.6), pb1.sy(e_val), stroke=GOLD, stroke_width=2.4, dasharray="7 5")
    c.pill_label(pb1.sx(2.0), pb1.sy(e_val) - 10, "y = e ≈ 2.718", size=19, fill=GOLD, anchor="start", bg=NOTE_BG)

    a_pts = [pb1.pt(n, (1 + 1 / n) ** n) for n in range(1, 9)]
    b_pts = [pb1.pt(n, (1 + 1 / n) ** (n + 1)) for n in range(1, 9)]
    assert (1 + 1 / 1) ** 1 == 2.0 and (1 + 1 / 1) ** 2 == 4.0
    c.polyline(a_pts, stroke=BLUE, stroke_width=2.6)
    c.polyline(b_pts, stroke=RUST, stroke_width=2.6)
    for px, py in a_pts:
        c.dot(px, py, color=BLUE, r=5)
    for px, py in b_pts:
        c.dot(px, py, color=RUST, r=5)
    c.pill_label(pb1.sx(3.1), pb1.sy(3.7), "bₙ = (1 + 1/n)ⁿ⁺¹ ↓ e", size=19, fill=RUST, anchor="start")
    c.pill_label(pb1.sx(2.4), pb1.sy(2.05), "aₙ = (1 + 1/n)ⁿ ↑ e", size=19, fill=BLUE, anchor="start")

    # Right panel: Euler constant area picture on [1, 6]
    c.card(572, 120, 512, 424, "面积", "1/(k+1) < ln(1+1/k) < 1/k 与 xₙ 面积差")
    pb2 = PlotBox(c, 636, 200, 412, 304, 0.7, 6.3, 0.0, 1.15)
    pb2.draw_grid(
        xticks=[1, 2, 3, 4, 5, 6],
        yticks=[0.25, 0.5, 0.75, 1.0],
        xlabels={1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6"},
        ylabels={0.5: "0.5", 1.0: "1"},
        xlabel="t",
        ylabel="1/t",
    )
    # Draw upper rectangles [k, k+1] of height 1/k and shade excess above 1/t
    for k in range(1, 5):
        xL, xR = pb2.sx(k), pb2.sx(k + 1)
        yT, yB = pb2.sy(1 / k), pb2.sy(0)
        c.rect(xL, yT, xR - xL, yB - yT, fill=BLUE_SOFT, fill_opacity=0.32, stroke=BLUE, stroke_width=1.8)
        # Shade excess between y=1/k and y=1/t
        poly = [pb2.pt(k, 1 / k), pb2.pt(k + 1, 1 / k)]
        for i in range(25, -1, -1):
            tv = k + i / 25.0
            poly.append(pb2.pt(tv, 1 / tv))
        c.polygon(poly, fill=GOLD_SOFT, fill_opacity=0.92, clip_path=pb2.clip)
    pb2.plot_curve(lambda t: 1.0 / t, 0.88, 6.2, samples=220, stroke=RUST, stroke_width=3.5)
    c.pill_label(pb2.sx(2.5), pb2.sy(0.95), "阴影总面积 = xₙ − 1/n", size=19, fill=GOLD, anchor="start", bg=NOTE_BG)
    c.pill_label(pb2.sx(3.8), pb2.sy(0.36), "y = 1/t", size=20, fill=RUST, anchor="start")

    c.footer_note(562, [
        "左图取对数直接得到 1/(n+1) < ln(1+1/n) < 1/n：左侧给 xₙ₊₁ − xₙ < 0（递减），右侧给 xₙ > 0（有下界）。",
        "右图直观显示：每个宽 1、高 1/k 的矩形都比曲线 1/t 下方的 ln((k+1)/k) 多出一小块金色曲边三角，总和收敛到 γ ≈ 0.5772。",
    ])
    return c


def gen_hw02_q04() -> SvgCanvas:
    c = SvgCanvas(
        1120, 670,
        "题 4　递推数列 x₁ = 2，xₙ = sin xₙ₋₁ 的蛛网迭代过程",
        "首项 x₁ = 2 落在 (π/2, π) 内，第一步跳入 (0, 1) 后进入 0 < sin t < t 的单调递减通道",
    )
    c.card(36, 120, 1048, 414, "蛛网", "y = sin x 与 y = x 的交点及前 6 步迭代路径")
    pb = PlotBox(c, 110, 198, 620, 310, -0.1, 2.35, -0.05, 1.35)
    pb.draw_grid(
        xticks=[0, 0.5, 1.0, math.pi / 2, 2.0],
        yticks=[0, 0.5, 1.0],
        xlabels={0: "0", 0.5: "0.5", 1.0: "1", math.pi / 2: "π/2", 2.0: "2"},
        ylabels={0.5: "0.5", 1.0: "1"},
    )
    # Mark (0, 1) trapping zone
    c.rect(pb.sx(0), pb.y, pb.sx(1.0) - pb.sx(0), pb.h, fill=OLIVE_SOFT, fill_opacity=0.35, clip_path=pb.clip)
    pb.plot_curve(lambda x: x, 0, 1.35, samples=80, stroke=MUTED, stroke_width=2.4, dasharray="7 5")
    pb.plot_curve(math.sin, 0, 2.35, samples=220, stroke=BLUE, stroke_width=3.6)

    # Cobweb from x1 = 2
    xs = [2.0]
    for _ in range(7):
        xs.append(math.sin(xs[-1]))
    assert abs(xs[1] - math.sin(2.0)) < 1e-12 and 0 < xs[1] < 1
    assert all(xs[i + 1] < xs[i] for i in range(1, len(xs) - 1))

    # Draw first step from (x1, 0) -> (x1, x2) -> (x2, x2)
    c.line(*pb.pt(xs[0], 0), *pb.pt(xs[0], xs[1]), stroke=RUST, stroke_width=2.8, marker_end="arr-rust")
    c.line(*pb.pt(xs[0], xs[1]), *pb.pt(xs[1], xs[1]), stroke=RUST, stroke_width=2.8, marker_end="arr-rust")
    c.dot(*pb.pt(xs[0], 0), color=RUST, r=6)
    c.dot(*pb.pt(xs[0], xs[1]), color=RUST, r=5.5)
    c.pill_label(*pb.pt(xs[0], 0.16), "x₁ = 2", size=20, fill=RUST, anchor="end")

    for i in range(1, 5):
        c.line(*pb.pt(xs[i], xs[i]), *pb.pt(xs[i], xs[i + 1]), stroke=OLIVE, stroke_width=2.4)
        c.line(*pb.pt(xs[i], xs[i + 1]), *pb.pt(xs[i + 1], xs[i + 1]), stroke=OLIVE, stroke_width=2.4)
        c.dot(*pb.pt(xs[i], xs[i]), color=OLIVE, r=4.5)

    c.dot(*pb.pt(0, 0), color=GOLD, r=6)
    c.pill_label(*pb.pt(1.26, 1.24), "y = x", size=20, fill=MUTED, anchor="start")
    c.pill_label(*pb.pt(1.75, 1.07), "y = sin x", size=21, fill=BLUE, anchor="start")
    c.pill_label(*pb.pt(0.95, 0.96), "x₂ ≈ 0.909", size=19, fill=RUST, anchor="end")

    # Right table of iterates
    tx = 766
    c.rect(tx, 200, 294, 306, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(tx + 18, 236, "前几项精确数值", size=22, weight="700", fill=INK)
    c.line(tx + 14, 250, tx + 280, 250, stroke=DIVIDER, stroke_width=1.5)
    for idx in range(6):
        ry = 286 + idx * 36
        col = RUST if idx == 0 else OLIVE
        note = "  (在 π/2 外)" if idx == 0 else ("  (落入 (0,1))" if idx == 1 else "  (< 前项)")
        c.text(tx + 18, ry, f"x_{idx+1} = {xs[idx]:.4f}{note}", size=19, weight="600", fill=col)

    c.footer_note(552, [
        "读图：红色折线先从 x₁ = 2 垂直上到 sin 2 ≈ 0.909，再水平移到 y = x 上完成“回代”。",
        "绿色阶梯全程夹在 y = sin x（下）与 y = x（上）之间，不断向左下收缩到唯一交点 (0, 0)。",
    ])
    return c


# ============================================================================
# HOMEWORK 03 DIAGRAMS
# ============================================================================

def gen_hw03_q01() -> SvgCanvas:
    c = SvgCanvas(
        1120, 670,
        "题 1　递推数列 x₁ = 10，xₙ₊₁ = √(6 + xₙ) 的单调收敛蛛网图",
        "在交点 (3, 3) 右侧曲线 y = √(6+x) 始终位于直线 y = x 下方，因而迭代值单调下降且恒大于 3",
    )
    c.card(36, 120, 1048, 414, "蛛网", "y = √(6 + x) 与 y = x 在 x > 3 区域的单调下楼梯")
    pb = PlotBox(c, 110, 198, 630, 310, 0.0, 10.8, 0.0, 10.8)
    pb.draw_grid(
        xticks=[2, 3, 4, 6, 8, 10],
        yticks=[2, 3, 4, 6, 8, 10],
        xlabels={3: "3", 6: "6", 10: "10"},
        ylabels={3: "3", 6: "6", 10: "10"},
    )
    pb.plot_curve(lambda x: x, 0, 10.6, samples=80, stroke=MUTED, stroke_width=2.4, dasharray="7 5")
    pb.plot_curve(lambda x: math.sqrt(6 + x), 0, 10.6, samples=220, stroke=BLUE, stroke_width=3.6)

    xs = [10.0]
    for _ in range(5):
        xs.append(math.sqrt(6 + xs[-1]))
    assert abs(xs[1] - 4.0) < 1e-12 and abs(xs[2] - math.sqrt(10.0)) < 1e-12

    # Draw cobweb starting from (10, 10) down to (10, 4) -> (4, 4) -> (4, sqrt(10)) ...
    c.line(*pb.pt(10, 0), *pb.pt(10, 4), stroke=RUST, stroke_width=2.8, marker_end="arr-rust")
    c.line(*pb.pt(10, 4), *pb.pt(4, 4), stroke=RUST, stroke_width=2.8, marker_end="arr-rust")
    c.line(*pb.pt(4, 4), *pb.pt(4, xs[2]), stroke=OLIVE, stroke_width=2.8)
    c.line(*pb.pt(4, xs[2]), *pb.pt(xs[2], xs[2]), stroke=OLIVE, stroke_width=2.8)

    c.dot(*pb.pt(3, 3), color=GOLD, r=7)
    c.dot(*pb.pt(10, 4), color=RUST, r=5.5)
    c.dot(*pb.pt(4, 4), color=RUST, r=5.5)
    c.pill_label(*pb.pt(8.8, 9.5), "y = x", size=20, fill=MUTED, anchor="end")
    c.pill_label(*pb.pt(8.0, 5.0), "y = √(6 + x)", size=21, fill=BLUE, anchor="middle")
    c.pill_label(*pb.pt(3.0, 1.7), "不动点 L = 3", size=20, fill=GOLD, anchor="middle", bg=NOTE_BG)
    c.pill_label(*pb.pt(10.0, 2.2), "x₁ = 10", size=19, fill=RUST, anchor="end")
    c.pill_label(*pb.pt(5.5, 4.7), "x₂ = 4", size=19, fill=RUST, anchor="start")

    tx = 772
    c.rect(tx, 200, 288, 306, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(tx + 18, 236, "迭代数值与证明顺序", size=22, weight="700", fill=INK)
    c.line(tx + 14, 250, tx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(tx + 18, 286, f"x₁ = {xs[0]:.4f}", size=19, weight="600", fill=RUST)
    c.text(tx + 18, 320, f"x₂ = {xs[1]:.4f}", size=19, weight="600", fill=RUST)
    c.text(tx + 18, 354, f"x₃ = {xs[2]:.4f}", size=19, weight="600", fill=OLIVE)
    c.text(tx + 18, 388, f"x₄ = {xs[3]:.4f}", size=19, weight="600", fill=OLIVE)
    c.text(tx + 18, 434, "① 先证 xₙ > 3（下界）", size=19, weight="700", fill=BLUE)
    c.text(tx + 18, 466, "② 再用 xₙ > 3 证单减", size=19, weight="700", fill=BLUE)
    c.text(tx + 18, 494, "③ 取极限 L = √(6+L) ⇒ 3", size=18, weight="600", fill=GOLD)

    c.footer_note(552, [
        "读图：在 x > 3 区域，蓝线总在虚线 y = x 下方，说明每一步 √(6+xₙ) < xₙ；又因 xₙ > 3，不会跨过交点 (3, 3)。",
        "因此“先证有下界 3、再证单调减”的逻辑顺序正对应图中“被挡在 (3, 3) 右上方逐步下降”。",
    ])
    return c


def gen_hw03_q04() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 4　长度 π/2 > 1 的角度带必然捕获整数 n，迫使 {sin n} 反复大幅振荡",
        "每个周期内绿带 Iₖ 与红带 Jₖ 的宽度都等于 π/2 ≈ 1.571 > 1，间距为 1 的整数点不可能全部跳过",
    )
    c.card(36, 120, 1048, 404, "振荡", "y = sin t 与整数采样点 (n, sin n)（n = 1, …, 12）")
    pb = PlotBox(c, 104, 200, 944, 304, 0.0, 12.9, -1.28, 1.28)
    pb.draw_grid(
        xticks=list(range(1, 13)),
        yticks=[-1.0, -math.sqrt(2) / 2, 0, math.sqrt(2) / 2, 1.0],
        xlabels={1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", 10: "10", 11: "11", 12: "12"},
        ylabels={-1.0: "−1", -math.sqrt(2) / 2: "−√2/2", math.sqrt(2) / 2: "√2/2", 1.0: "1"},
        xlabel="t, n",
        ylabel="sin",
    )

    s2 = math.sqrt(2) / 2
    # Shade I_0, I_1 and J_1, J_2
    for k in (0, 1):
        a, b = 2 * k * math.pi + math.pi / 4, 2 * k * math.pi + 3 * math.pi / 4
        c.rect(pb.sx(a), pb.y, pb.sx(b) - pb.sx(a), pb.h, fill=OLIVE_SOFT, fill_opacity=0.65, clip_path=pb.clip)
        c.pill_label(pb.sx((a + b) / 2), pb.y + 22, f"I_{k} (宽 π/2)", size=18, fill=OLIVE, anchor="middle", bg=CARD)
    for k in (1, 2):
        a, b = 2 * k * math.pi - 3 * math.pi / 4, 2 * k * math.pi - math.pi / 4
        c.rect(pb.sx(a), pb.y, pb.sx(b) - pb.sx(a), pb.h, fill=RUST_SOFT, fill_opacity=0.65, clip_path=pb.clip)
        c.pill_label(pb.sx((a + b) / 2), pb.y + pb.h - 10, f"J_{k} (宽 π/2)", size=18, fill=RUST, anchor="middle", bg=CARD)

    # Threshold lines ±√2/2
    c.line(pb.sx(0), pb.sy(s2), pb.sx(12.9), pb.sy(s2), stroke=OLIVE, stroke_width=2.0, dasharray="7 5")
    c.line(pb.sx(0), pb.sy(-s2), pb.sx(12.9), pb.sy(-s2), stroke=RUST, stroke_width=2.0, dasharray="7 5")

    pb.plot_curve(math.sin, 0, 12.85, samples=360, stroke=BLUE, stroke_width=3.2)

    high_ns = []
    low_ns = []
    for n in range(1, 13):
        sv = math.sin(n)
        if sv > s2:
            col = OLIVE
            high_ns.append(n)
        elif sv < -s2:
            col = RUST
            low_ns.append(n)
        else:
            col = MUTED
        c.dot(*pb.pt(n, sv), color=col, r=6.2 if col != MUTED else 4.5)
    assert high_ns == [1, 2, 8] and low_ns == [4, 5, 11]

    c.footer_note(542, [
        "读图：前 12 个正整数中，n = 1, 2, 8（绿点）落入高位带 sin n > √2/2；n = 4, 5, 11（红点）落入低位带 sin n < −√2/2。",
        "只要窗口宽度 d − c = π/2 > 1，每段区间至少包含一个整数，故总能找到相距至少 √2 的两项，违反柯西收敛条件。",
    ])
    return c


def gen_hw03_q08() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 8　曲线 y = (x² + 1)/(x + 1) = x − 1 + 2/(x + 1) 的渐近线结构",
        "多项式除法直接拆出一次主部 y = x − 1 与衰减余项 2/(x + 1)，竖直差距随 |x| → ∞ 趋于 0",
    )
    c.card(36, 120, 1048, 404, "渐近线", "斜渐近线 y = x − 1 与铅直渐近线 x = −1")
    pb = PlotBox(c, 110, 198, 630, 306, -6.5, 5.5, -8.5, 6.5)
    pb.draw_grid(
        xticks=[-5, -3, -1, 1, 3, 5],
        yticks=[-6, -4, -2, 0, 2, 4, 6],
        xlabels={-5: "−5", -3: "−3", -1: "−1", 1: "1", 3: "3", 5: "5"},
        ylabels={-6: "−6", -2: "−2", 2: "2", 6: "6"},
    )
    # Asymptotes
    c.line(pb.sx(-1), pb.y, pb.sx(-1), pb.y + pb.h, stroke=RUST, stroke_width=2.4, dasharray="7 5")
    pb.plot_curve(lambda x: x - 1, -6.5, 5.5, samples=80, stroke=GOLD, stroke_width=2.6, dasharray="8 5")
    # Curve branches
    f = lambda x: (x * x + 1) / (x + 1)
    pb.plot_curve(f, -6.5, -1.26, samples=220, stroke=BLUE, stroke_width=3.6)
    pb.plot_curve(f, -0.74, 5.5, samples=220, stroke=BLUE, stroke_width=3.6)

    # Gap arrow at x = 2: y = 5/3, asym = 1, gap = 2/3
    assert abs(f(2) - 5 / 3) < 1e-12
    c.line(*pb.pt(2, 1), *pb.pt(2, 5 / 3), stroke=OLIVE, stroke_width=3.0)
    c.dot(*pb.pt(2, 5 / 3), color=BLUE, r=5)
    c.dot(*pb.pt(2, 1), color=GOLD, r=5)
    c.pill_label(*pb.pt(2.25, 2.3), "竖直差 = 2/(x+1) → 0", size=19, fill=OLIVE, anchor="start", bg=CARD)
    c.pill_label(*pb.pt(-1.15, 5.2), "x = −1", size=20, fill=RUST, anchor="end")
    c.pill_label(*pb.pt(-4.6, -3.7), "y = x − 1", size=20, fill=GOLD, anchor="start")

    rx = 772
    c.rect(rx, 200, 288, 302, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "系数为何唯一确定？", size=22, weight="700", fill=INK)
    c.line(tx := rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 286, "y − (ax + b)", size=20, weight="700", fill=BLUE)
    c.text(rx + 18, 318, "= (1−a)x − (1+b)", size=20, weight="600", fill=INK)
    c.text(rx + 18, 348, "  + 2/(x + 1)", size=20, weight="600", fill=OLIVE)
    c.text(rx + 18, 396, "• 余项 2/(x+1) → 0", size=19, weight="600", fill=OLIVE)
    c.text(rx + 18, 430, "• 令一次项消失 ⇒ a = 1", size=19, weight="600", fill=RUST)
    c.text(rx + 18, 464, "• 令常数项消失 ⇒ b = −1", size=19, weight="600", fill=RUST)

    c.footer_note(542, [
        "读图：右侧分支（x > −1）中 2/(x+1) > 0，曲线从斜渐近线上方贴近；左侧分支（x < −1）从下方贴近。",
        "只要 a ≠ 1，曲线与直线 y = ax+b 的竖直距离就会随 x 线性发散，不可能趋于 0。",
    ])
    return c


def gen_hw03_q09() -> SvgCanvas:
    c = SvgCanvas(
        1120, 670,
        "题 9　单调增函数在 x₀ 处用确界原理锁定左、右极限",
        "左侧函数值集合 A 有上界 f(x₀)，其上确界 L 就是 f(x₀⁻)；由单调性把 (x₁, x₀) 全夹进 (L−ε, L]",
    )
    c.card(36, 120, 1048, 414, "确界", "单调递增函数（允许在 x₀ 跳跃）的 ε-δ 夹逼构造")
    pb = PlotBox(c, 110, 200, 620, 306, 0.4, 5.6, 0.3, 4.7)
    pb.draw_grid(
        xticks=[1, 3, 5],
        yticks=[],
        xlabels={1: "a", 3: "x₀", 5: "b"},
        ylabels={},
        xlabel="x",
        ylabel="f(x)",
    )
    f_left = lambda x: 1.0 + 0.5 * (x - 1) + 0.15 * (x - 1) ** 2  # at x=3: 1 + 1 + 0.6 = 2.6
    f_right = lambda x: 3.3 + 0.35 * (x - 3) + 0.1 * (x - 3) ** 2  # at x=3+: 3.3
    L = f_left(3.0)
    M = f_right(3.0)
    f0 = 2.95
    assert abs(L - 2.6) < 1e-12 and abs(M - 3.3) < 1e-12 and L < f0 < M

    eps = 0.45
    # Find x1 such that f_left(x1) > L - eps
    x1 = 2.68
    assert f_left(x1) > L - eps

    # Horizontal epsilon band (L - eps, L]
    c.rect(pb.x, pb.sy(L), pb.sx(3.0) - pb.x, pb.sy(L - eps) - pb.sy(L), fill=GOLD_SOFT, fill_opacity=0.65, clip_path=pb.clip)
    # Vertical delta band (x1, x0)
    c.rect(pb.sx(x1), pb.y, pb.sx(3.0) - pb.sx(x1), pb.h, fill=OLIVE_SOFT, fill_opacity=0.42, clip_path=pb.clip)

    c.line(pb.sx(0.4), pb.sy(L), pb.sx(3.0), pb.sy(L), stroke=BLUE, stroke_width=2.0, dasharray="6 4")
    c.line(pb.sx(0.4), pb.sy(L - eps), pb.sx(3.0), pb.sy(L - eps), stroke=GOLD, stroke_width=2.0, dasharray="6 4")
    c.line(pb.sx(3.0), pb.y, pb.sx(3.0), pb.y + pb.h, stroke=MUTED, stroke_width=1.6, dasharray="5 4")
    c.line(pb.sx(x1), pb.sy(0.3), pb.sx(x1), pb.sy(f_left(x1)), stroke=OLIVE, stroke_width=2.0, dasharray="5 4")

    pb.plot_curve(f_left, 1.0, 2.99, samples=160, stroke=BLUE, stroke_width=3.8)
    pb.plot_curve(f_right, 3.01, 5.0, samples=160, stroke=RUST, stroke_width=3.8)
    c.dot(*pb.pt(3.0, L), color=BLUE, r=6, hollow=True)
    c.dot(*pb.pt(3.0, M), color=RUST, r=6, hollow=True)
    c.dot(*pb.pt(3.0, f0), color=INK, r=6)
    c.dot(*pb.pt(x1, f_left(x1)), color=OLIVE, r=6)

    c.pill_label(pb.sx(0.55), pb.sy(L) - 8, "L = sup A = f(x₀⁻)", size=19, fill=BLUE, anchor="start")
    c.pill_label(pb.sx(0.55), pb.sy(L - eps) + 22, "L − ε", size=19, fill=GOLD, anchor="start")
    c.pill_label(pb.sx(3.15), pb.sy(M) - 10, "M = inf B = f(x₀⁺)", size=19, fill=RUST, anchor="start")
    c.pill_label(pb.sx(3.15), pb.sy(f0) + 6, "f(x₀)", size=19, fill=INK, anchor="start")
    c.pill_label(pb.sx(x1), pb.sy(0.3) + 28, "x₁", size=19, fill=OLIVE, anchor="middle")

    # Right summary card
    rx = 766
    c.rect(rx, 200, 294, 306, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "证明的四步链条", size=22, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 280, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 286, "1. A = {f(x): a ≤ x < x₀}", size=19, weight="600", fill=BLUE)
    c.text(rx + 18, 316, "   非空且受 f(x₀) 上界约束", size=18, weight="400", fill=MUTED)
    c.text(rx + 18, 354, "2. 记 L = sup A，任给 ε > 0", size=19, weight="600", fill=GOLD)
    c.text(rx + 18, 384, "   必有 x₁ ∈ [a, x₀) 使 f(x₁) > L−ε", size=18, weight="400", fill=MUTED)
    c.text(rx + 18, 422, "3. 取 δ = x₀ − x₁，凡 x ∈ (x₁, x₀)", size=19, weight="600", fill=OLIVE)
    c.text(rx + 18, 452, "   单调性 ⇒ L−ε < f(x₁) ≤ f(x) ≤ L", size=18, weight="600", fill=OLIVE)
    c.text(rx + 18, 488, "4. 右侧同理，且 L ≤ f(x₀) ≤ M", size=19, weight="700", fill=RUST)

    c.footer_note(552, [
        "读图：一旦在横带 (L−ε, L] 内抓到一点 (x₁, f(x₁))，绿色竖带 (x₁, x₀) 上的整段曲线都会被单调性“托在 f(x₁) 之上、压在 L 之下”。",
        "整个论证完全不需要连续性，单调函数在 x₀ 处最多发生跳跃间断（L < M）。",
    ])
    return c


# ============================================================================
# HOMEWORK 04 DIAGRAMS
# ============================================================================

def gen_hw04_q02() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 2　函数 y = 2x² / (1 − x)² 的垂直渐近线与水平渐近线",
        "x → 1 两侧同趋于 +∞；x → +∞ 从上方趋近 y = 2，x → −∞ 从下方趋近 y = 2（在 x = 1/2 处穿过 y = 2）",
    )
    c.card(36, 120, 1048, 404, "渐近线", "y − 2 = (4x − 2)/(1 − x)² 的正负直接决定曲线在 y = 2 上方还是下方")
    pb = PlotBox(c, 106, 198, 636, 306, -5.5, 6.5, -0.4, 9.5)
    pb.draw_grid(
        xticks=[-4, -2, 0, 1, 2, 4, 6],
        yticks=[2, 4, 6, 8],
        xlabels={-4: "−4", -2: "−2", 1: "1", 2: "2", 4: "4", 6: "6"},
        ylabels={2: "2", 4: "4", 6: "6", 8: "8"},
    )
    f = lambda x: 2 * x * x / ((1 - x) ** 2)
    assert abs(f(0.5) - 2.0) < 1e-12 and f(-4.0) < 2.0 and f(4.0) > 2.0

    # Asymptotes
    c.line(pb.sx(1), pb.y, pb.sx(1), pb.y + pb.h, stroke=RUST, stroke_width=2.5, dasharray="7 5")
    c.line(pb.sx(-5.5), pb.sy(2), pb.sx(6.5), pb.sy(2), stroke=GOLD, stroke_width=2.5, dasharray="8 5")

    pb.plot_curve(f, -5.5, 0.56, samples=260, stroke=BLUE, stroke_width=3.6)
    pb.plot_curve(f, 0.56, 0.69, samples=60, stroke=BLUE, stroke_width=3.6)
    pb.plot_curve(f, 1.38, 6.5, samples=260, stroke=BLUE, stroke_width=3.6)

    c.dot(*pb.pt(0, 0), color=BLUE, r=5.5)
    c.dot(*pb.pt(0.5, 2.0), color=OLIVE, r=6)
    c.pill_label(*pb.pt(1.18, 8.4), "x = 1（两侧均 +∞）", size=19, fill=RUST, anchor="start")
    c.pill_label(*pb.pt(6.2, 2.45), "y = 2", size=20, fill=GOLD, anchor="end")
    c.pill_label(*pb.pt(-3.3, 4.5), "x < 1/2：从下方逼近 2", size=19, fill=BLUE, anchor="middle")
    c.pill_label(*pb.pt(4.2, 4.9), "x > 1：从上方逼近 2", size=19, fill=BLUE, anchor="middle")
    c.pill_label(*pb.pt(-0.2, 2.75), "交点 (1/2, 2)", size=18, fill=OLIVE, anchor="end", bg=OLIVE_SOFT)

    rx = 772
    c.rect(rx, 200, 288, 302, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "三条关键位置校验", size=22, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 286, "• 竖直渐近线：x = 1", size=19, weight="700", fill=RUST)
    c.text(rx + 18, 316, "  分母 (1−x)² → 0⁺，恒正", size=18, weight="400", fill=MUTED)
    c.text(rx + 18, 356, "• 水平渐近线：y = 2", size=19, weight="700", fill=GOLD)
    c.text(rx + 18, 386, "  y − 2 = (4x − 2)/(1 − x)²", size=18, weight="600", fill=INK)
    c.text(rx + 18, 424, "• 逼近方向（非全在上方）", size=19, weight="700", fill=OLIVE)
    c.text(rx + 18, 454, "  x → +∞：y > 2（上方）", size=18, weight="400", fill=INK)
    c.text(rx + 18, 482, "  x → −∞：y < 2（下方）", size=18, weight="400", fill=INK)

    c.footer_note(542, [
        "读图：分母平方恒非负，因此图像全程在 x 轴上方，且在 x = 1 两侧同时冲向 +∞。",
        "水平渐近线允许被曲线穿过：曲线在 (1/2, 2) 处穿过 y = 2，故 x → −∞ 从下方、x → +∞ 从上方趋近 y = 2。",
    ])
    return c


def gen_hw04_q06() -> SvgCanvas:
    c = SvgCanvas(
        1120, 640,
        "题 6　f(x) = (e^(1/x) + 1) / (e^(1/x) − 1) 在 x = 0 处的跳跃间断点",
        "x → 0⁺ 时 e^(1/x) → +∞ 给出右极限 +1；x → 0⁻ 时 e^(1/x) → 0 给出左极限 −1，跃度为 2",
    )
    c.card(36, 120, 1048, 384, "间断", "左、右单侧极限分道扬镳（f(0) = 0 为孤立点）")
    pb = PlotBox(c, 110, 198, 630, 286, -2.6, 2.6, -3.2, 3.2)
    pb.draw_grid(
        xticks=[-2, -1, 0, 1, 2],
        yticks=[-2, -1, 0, 1, 2],
        xlabels={-2: "−2", -1: "−1", 1: "1", 2: "2"},
        ylabels={-2: "−2", -1: "−1", 1: "1", 2: "2"},
    )

    def f(x: float) -> float:
        if x > 0.04:
            if 1 / x > 50:
                return 1.0
            e = math.exp(1 / x)
            return (e + 1) / (e - 1)
        elif x < -0.04:
            if -1 / x > 50:
                return -1.0
            e = math.exp(1 / x)
            return (e + 1) / (e - 1)
        return 1.0 if x > 0 else -1.0

    assert abs(f(0.05) - 1.0) < 1e-6 and abs(f(-0.05) + 1.0) < 1e-6

    c.line(pb.sx(-2.6), pb.sy(1), pb.sx(2.6), pb.sy(1), stroke=BLUE, stroke_width=1.6, dasharray="6 5", opacity=0.6)
    c.line(pb.sx(-2.6), pb.sy(-1), pb.sx(2.6), pb.sy(-1), stroke=RUST, stroke_width=1.6, dasharray="6 5", opacity=0.6)

    pb.plot_curve(lambda x: (math.exp(1 / x) + 1) / (math.exp(1 / x) - 1) if 1 / x < 40 else 1.0, 0.015, 2.55, samples=260, stroke=BLUE, stroke_width=3.6)
    pb.plot_curve(lambda x: (math.exp(1 / x) + 1) / (math.exp(1 / x) - 1) if -1 / x < 40 else -1.0, -2.55, -0.015, samples=260, stroke=RUST, stroke_width=3.6)

    c.dot(*pb.pt(0, 1), color=BLUE, r=6.5, hollow=True)
    c.dot(*pb.pt(0, -1), color=RUST, r=6.5, hollow=True)
    c.dot(*pb.pt(0, 0), color=GOLD, r=6.5)

    # Jump bracket
    c.line(pb.sx(0.24), pb.sy(-0.92), pb.sx(0.24), pb.sy(0.92), stroke=GOLD, stroke_width=2.8, marker_start="arr-gold", marker_end="arr-gold")
    c.pill_label(*pb.pt(0.36, 0.05), "跃度 = 1 − (−1) = 2", size=20, fill=GOLD, anchor="start", bg=NOTE_BG)
    c.pill_label(*pb.pt(0.9, 2.4), "x → 0⁺：右极限 +1", size=19, fill=BLUE, anchor="start")
    c.pill_label(*pb.pt(-0.9, -2.4), "x → 0⁻：左极限 −1", size=19, fill=RUST, anchor="end")

    rx = 772
    c.rect(rx, 200, 288, 284, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "为何必须分左右极限？", size=22, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 288, "x → 0⁺ ⇒ 1/x → +∞", size=19, weight="700", fill=BLUE)
    c.text(rx + 18, 318, "  e^(1/x) → +∞，分子分母同除", size=18, weight="400", fill=MUTED)
    c.text(rx + 18, 346, "  得 (1+0)/(1−0) = +1", size=19, weight="600", fill=BLUE)
    c.text(rx + 18, 392, "x → 0⁻ ⇒ 1/x → −∞", size=19, weight="700", fill=RUST)
    c.text(rx + 18, 422, "  e^(1/x) → 0，直接代入", size=18, weight="400", fill=MUTED)
    c.text(rx + 18, 450, "  得 (0+1)/(0−1) = −1", size=19, weight="600", fill=RUST)

    c.footer_note(522, [
        "读图：原点处两个空心圆 (0, +1) 与 (0, −1) 标出左右极限，金色实心点 (0, 0) 是题目给定的点值 f(0)。",
        "只要看到 e^(1/x)、arctan(1/x) 或 |x|/x 在 x = 0 附近，必须第一时间拆开 x → 0⁺ 与 x → 0⁻。",
    ])
    return c


def gen_hw04_q09() -> SvgCanvas:
    c = SvgCanvas(
        1120, 640,
        "题 9　f(x) = x³ + x + 1 的严格单调性与唯一零点定位",
        "f(−1) = −1 < 0 与 f(−1/2) = 3/8 > 0 锁定零点存在；严格单调递增保证零点唯一",
    )
    c.card(36, 120, 1048, 384, "零点", "三次曲线 y = x³ + x + 1 在区间 [−1, −1/2] 内唯一一次穿过 x 轴")
    pb = PlotBox(c, 110, 198, 630, 286, -1.65, 1.05, -2.8, 2.8)
    pb.draw_grid(
        xticks=[-1.5, -1.0, -0.5, 0, 0.5, 1.0],
        yticks=[-2, -1, 0, 1, 2],
        xlabels={-1.0: "−1", -0.5: "−1/2", 0.5: "0.5", 1.0: "1"},
        ylabels={-2: "−2", -1: "−1", 1: "1", 2: "2"},
    )
    # Exact root via Newton
    xi = -0.68
    for _ in range(12):
        xi -= (xi**3 + xi + 1) / (3 * xi**2 + 1)
    assert abs(xi**3 + xi + 1) < 1e-12 and -1.0 < xi < -0.5

    # Highlight bracket [-1, -0.5]
    c.rect(pb.sx(-1.0), pb.y, pb.sx(-0.5) - pb.sx(-1.0), pb.h, fill=GOLD_SOFT, fill_opacity=0.55, clip_path=pb.clip)
    pb.plot_curve(lambda x: x**3 + x + 1, -1.55, 0.98, samples=220, stroke=BLUE, stroke_width=3.8)

    c.dot(*pb.pt(-1.0, -1.0), color=RUST, r=6.5)
    c.dot(*pb.pt(-0.5, 0.375), color=OLIVE, r=6.5)
    c.dot(*pb.pt(xi, 0.0), color=GOLD, r=7)

    c.pill_label(*pb.pt(-1.05, -1.65), "f(−1) = −1 < 0", size=19, fill=RUST, anchor="end")
    c.pill_label(*pb.pt(-0.42, 0.95), "f(−1/2) = 3/8 > 0", size=19, fill=OLIVE, anchor="start")
    c.line(*pb.pt(xi, -0.1), *pb.pt(xi + 0.16, -0.92), stroke=GOLD, stroke_width=1.8, dasharray="4 3")
    c.pill_label(*pb.pt(xi + 0.18, -1.18), f"唯一零点 ξ ≈ {xi:.3f}", size=19, fill=GOLD, anchor="start", bg=NOTE_BG)

    rx = 772
    c.rect(rx, 200, 288, 284, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "存在性 + 唯一性分工", size=22, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 290, "① 存在性（零点定理）", size=20, weight="700", fill=GOLD)
    c.text(rx + 18, 322, "  f 连续且 f(−1)·f(−1/2) < 0", size=18, weight="400", fill=INK)
    c.text(rx + 18, 350, "  ⇒ 至少有一零点 ξ ∈ (−1, −1/2)", size=18, weight="400", fill=MUTED)
    c.text(rx + 18, 398, "② 唯一性（严格单调增）", size=20, weight="700", fill=BLUE)
    c.text(rx + 18, 430, "  x₁ < x₂ ⇒ x₂³−x₁³ > 0", size=18, weight="400", fill=INK)
    c.text(rx + 18, 458, "  曲线只能向上穿过 x 轴一次", size=18, weight="400", fill=MUTED)

    c.footer_note(522, [
        "读图：黄色竖带 [−1, −1/2] 内曲线从 x 轴下方 (−1, −1) 连续升到上方 (−1/2, 3/8)，必有交点 ξ。",
        "由于全实轴上严格单调上升，曲线穿过 x 轴后不会回头，因此零点全局唯一。",
    ])
    return c


# ============================================================================
# HOMEWORK 05 DIAGRAMS
# ============================================================================

def gen_hw05_q02() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "题 2　抛物线 f(x) = x² 与 g(x) = x² − 2x 的公切线",
        "两条开口相同的抛物线顶点相差 (1, −1)，公切线 y = −x − 1/4 同时切于 A(−1/2, 1/4) 与 B(1/2, −3/4)",
    )
    c.card(36, 120, 1048, 396, "公切线", "斜率相等 + 截距重合 ⇒ 两个未知切点唯一确定")
    pb = PlotBox(c, 110, 198, 630, 296, -2.0, 3.0, -1.6, 3.2)
    pb.draw_grid(
        xticks=[-1, 0, 1, 2],
        yticks=[-1, 0, 1, 2, 3],
        xlabels={-1: "−1", 1: "1", 2: "2"},
        ylabels={-1: "−1", 1: "1", 2: "2", 3: "3"},
    )
    f = lambda x: x * x
    g = lambda x: x * x - 2 * x
    tan_line = lambda x: -x - 0.25
    assert abs(f(-0.5) - tan_line(-0.5)) < 1e-12 and abs(g(0.5) - tan_line(0.5)) < 1e-12

    pb.plot_curve(f, -1.75, 1.78, samples=220, stroke=BLUE, stroke_width=3.6)
    pb.plot_curve(g, -0.95, 2.95, samples=220, stroke=TEAL, stroke_width=3.6)
    pb.plot_curve(tan_line, -1.9, 1.35, samples=80, stroke=RUST, stroke_width=3.4)

    c.dot(*pb.pt(-0.5, 0.25), color=RUST, r=6.5)
    c.dot(*pb.pt(0.5, -0.75), color=RUST, r=6.5)
    c.pill_label(*pb.pt(-1.35, 2.3), "f(x) = x²", size=20, fill=BLUE, anchor="middle")
    c.pill_label(*pb.pt(2.35, 2.1), "g(x) = x² − 2x", size=20, fill=TEAL, anchor="middle")
    c.pill_label(*pb.pt(-0.68, 0.18), "A(−1/2, 1/4)", size=18.5, fill=RUST, anchor="end")
    c.pill_label(*pb.pt(0.66, -1.15), "B(1/2, −3/4)", size=18.5, fill=RUST, anchor="start")
    c.pill_label(*pb.pt(-1.32, 1.48), "y = −x − 1/4", size=19, fill=RUST, anchor="middle", bg=RUST_SOFT)

    rx = 772
    c.rect(rx, 200, 288, 294, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "联立两条重合条件", size=22, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 288, "1. 斜率相等：", size=19, weight="700", fill=BLUE)
    c.text(rx + 18, 318, "   2x₁ = 2x₂ − 2 ⇒ x₁ = x₂ − 1", size=18, weight="600", fill=INK)
    c.text(rx + 18, 360, "2. 纵截距相等：", size=19, weight="700", fill=RUST)
    c.text(rx + 18, 390, "   −x₁² = −x₂² ⇒ x₁ = ±x₂", size=18, weight="600", fill=INK)
    c.text(rx + 18, 434, "3. 排除 x₁ = x₂ 后得：", size=19, weight="700", fill=OLIVE)
    c.text(rx + 18, 464, "   x₁ = −1/2，x₂ = 1/2，k = −1", size=18, weight="600", fill=OLIVE)

    c.footer_note(534, [
        "读图：把抛物线 y = x² 沿向量 (1, −1) 平移就得到 g(x) = (x−1)² − 1，因此公切线的方向恰好是斜率 k = −1。",
        "设两个切点 (x₁, f(x₁))、(x₂, g(x₂))，写两条切线的斜截式，让斜率与截距同时相等即可解出唯一公切线。",
    ])
    return c


def gen_hw05_q05() -> SvgCanvas:
    c = SvgCanvas(
        1120, 670,
        "题 5　心脏线 r = a(1 + cos θ) 的几何特征与 θ = π/2 处的切线",
        "切点 (0, a) 并非曲线最高点（最高点在 θ = π/3），该处切线斜率 k = −cot(3π/4) = 1，方程 y = x + a",
    )
    c.card(36, 120, 610, 414, "极坐标", "心脏线 r = a(1 + cos θ) 与关键特征点")
    pb = PlotBox(c, 84, 196, 520, 316, -0.75, 2.35, -1.55, 1.55)
    pb.draw_grid(
        xticks=[0, 1, 2],
        yticks=[-1, 0, 1],
        xlabels={1: "a", 2: "2a"},
        ylabels={-1: "−a", 1: "a"},
    )
    # Sample cardioid (a=1)
    pts = []
    for i in range(361):
        th = 2 * math.pi * i / 360
        r = 1 + math.cos(th)
        pts.append(pb.pt(r * math.cos(th), r * math.sin(th)))
    c.polyline(pts, stroke=BLUE, stroke_width=3.8, clip_path=pb.clip)

    # Tangent at theta = pi/2: point (0, 1), slope 1 -> y = x + 1
    pb.plot_curve(lambda x: x + 1, -0.7, 0.52, samples=40, stroke=RUST, stroke_width=3.2)

    # Key points
    # Highest point at theta = pi/3: r = 1.5, x = 0.75, y = 1.5*sqrt(3)/2 = 1.299038
    xh, yh = 0.75, 1.5 * math.sqrt(3) / 2
    assert abs(yh - 1.2990381) < 1e-5
    # Vertical tangent at theta = 2pi/3: r = 0.5, x = -0.25, y = sqrt(3)/4 = 0.433
    xv, yv = -0.25, math.sqrt(3) / 4

    c.dot(*pb.pt(0, 1), color=RUST, r=6.5)
    c.dot(*pb.pt(xh, yh), color=OLIVE, r=6)
    c.dot(*pb.pt(0, 0), color=GOLD, r=6)
    c.dot(*pb.pt(2, 0), color=BLUE, r=5.5)
    c.dot(*pb.pt(xv, yv), color=TEAL, r=5.5)

    c.pill_label(*pb.pt(-0.08, 1.32), "y = x + a", size=19, fill=RUST, anchor="end", bg=RUST_SOFT)
    c.pill_label(*pb.pt(xh + 0.14, yh + 0.04), "最高点 θ=π/3", size=18, fill=OLIVE, anchor="start")
    c.pill_label(*pb.pt(0.10, -0.26), "尖点 θ=π", size=18, fill=GOLD, anchor="start")
    c.pill_label(*pb.pt(xv - 0.08, yv + 0.14), "竖直切线", size=17, fill=TEAL, anchor="end")

    # Right summary card
    c.card(668, 120, 416, 414, "导数", "极坐标求导的公式与失效点")
    c.rect(690, 198, 372, 102, fill=BLUE_SOFT, stroke=BLUE, stroke_width=1.8, rx=12)
    c.text(708, 232, "1. 化为参数方程再求导", size=21, weight="700", fill=BLUE)
    c.text(708, 264, "x = a(1+cos θ)cos θ, y = a(1+cos θ)sin θ", size=17, weight="600", fill=INK)
    c.text(708, 290, "dy/dx = y'(θ)/x'(θ) = −cot(3θ/2)", size=19, weight="700", fill=BLUE)

    c.rect(690, 316, 372, 92, fill=RUST_SOFT, stroke=RUST, stroke_width=1.8, rx=12)
    c.text(708, 350, "2. 在 θ = π/2 处代入", size=21, weight="700", fill=RUST)
    c.text(708, 384, "切点 (0, a)，k = −cot(3π/4) = 1", size=19, weight="600", fill=INK)

    c.rect(690, 424, 372, 92, fill=GOLD_SOFT, stroke=GOLD, stroke_width=1.8, rx=12)
    c.text(708, 456, "3. x'(θ) = 0 的四个特殊角", size=21, weight="700", fill=GOLD)
    c.text(708, 486, "θ = π 为尖点；0, 2π/3, 4π/3 切线竖直", size=18, weight="600", fill=INK)

    c.footer_note(552, [
        "读图：沿 θ 增大的方向，曲线在 θ = π/3 到达最高点，随后向左下经过 (0, a)，此处切线斜率为 1。",
        "化简关键：x' = −a sin θ(1+2cos θ) = −a(sin θ + sin 2θ)，与 y' = a(cos θ + cos 2θ) 同时和差化积约去 cos(θ/2)。",
    ])
    return c


def gen_hw05_q07() -> SvgCanvas:
    c = SvgCanvas(
        1120, 670,
        "题 7　抛物线 y = x² 切线与 x 轴、x = 1 围成三角形面积的最优化",
        "切点 P(x, x²) 在 (0, 1] 移动时，直角三角形面积 S(x) = x(2 − x)²/4 在 x = 2/3 处取唯一最大值 8/27",
    )
    # Left: geometric triangle at optimal x = 2/3
    c.card(36, 120, 512, 414, "几何", "最优切点 P(2/3, 4/9) 与直角 △ABC")
    pb1 = PlotBox(c, 100, 198, 416, 304, -0.1, 1.25, -0.15, 1.18)
    pb1.draw_grid(
        xticks=[0, 1 / 3, 2 / 3, 1.0],
        yticks=[0, 4 / 9, 8 / 9, 1.0],
        xlabels={0: "0", 1 / 3: "1/3", 2 / 3: "2/3", 1.0: "1"},
        ylabels={4 / 9: "4/9", 1.0: "1"},
    )
    pb1.plot_curve(lambda x: x * x, 0, 1.08, samples=160, stroke=BLUE, stroke_width=3.6)
    # Vertical line x = 1
    c.line(pb1.sx(1), pb1.y, pb1.sx(1), pb1.y + pb1.h, stroke=MUTED, stroke_width=2.2, dasharray="6 4")

    # Optimal x = 2/3: A(1/3, 0), B(1, 8/9), C(1, 0), P(2/3, 4/9)
    A_pt, B_pt, C_pt, P_pt = pb1.pt(1 / 3, 0), pb1.pt(1, 8 / 9), pb1.pt(1, 0), pb1.pt(2 / 3, 4 / 9)
    assert abs(0.5 * (1 - 1 / 3) * (8 / 9) - 8 / 27) < 1e-12
    c.polygon([A_pt, B_pt, C_pt], fill=GOLD_SOFT, fill_opacity=0.82, stroke=RUST, stroke_width=2.4)
    pb1.plot_curve(lambda X: (4 / 3) * X - 4 / 9, 0.22, 1.15, samples=40, stroke=RUST, stroke_width=3.2)

    c.dot(*P_pt, color=BLUE, r=6.5)
    c.dot(*A_pt, color=RUST, r=5.5)
    c.dot(*B_pt, color=RUST, r=5.5)
    c.dot(*C_pt, color=INK, r=5)
    c.pill_label(*pb1.pt(0.56, 0.62), "P(2/3, 4/9)", size=18, fill=BLUE, anchor="end")
    c.pill_label(*pb1.pt(1.03, 0.89), "B(1, 8/9)", size=18, fill=RUST, anchor="start")
    c.pill_label(*pb1.pt(0.32, -0.10), "A(x/2,0)", size=17, fill=RUST, anchor="middle")
    c.pill_label(*pb1.pt(0.78, 0.24), "S_max = 8/27", size=19, fill=GOLD, anchor="middle", bg=NOTE_BG)

    # Right: S(x) curve on (0, 1]
    c.card(572, 120, 512, 414, "函数", "面积函数 S(x) = x(2 − x)² / 4 的单峰曲线")
    pb2 = PlotBox(c, 646, 198, 404, 304, -0.05, 1.15, -0.02, 0.36)
    pb2.draw_grid(
        xticks=[0, 1 / 3, 2 / 3, 1.0],
        yticks=[0.1, 0.2, 8 / 27],
        xlabels={0: "0", 2 / 3: "2/3", 1.0: "1"},
        ylabels={0.1: "0.1", 0.2: "0.2", 8 / 27: "8/27"},
        xlabel="x",
        ylabel="S(x)",
    )
    S = lambda x: 0.25 * x * (2 - x) ** 2
    assert abs(S(2 / 3) - 8 / 27) < 1e-12 and abs(S(1.0) - 0.25) < 1e-12
    pb2.plot_curve(S, 0.0, 1.0, samples=180, stroke=OLIVE, stroke_width=3.8)
    c.line(pb2.sx(2 / 3), pb2.sy(0), pb2.sx(2 / 3), pb2.sy(8 / 27), stroke=RUST, stroke_width=2.0, dasharray="6 4")
    c.line(pb2.sx(0), pb2.sy(8 / 27), pb2.sx(2 / 3), pb2.sy(8 / 27), stroke=RUST, stroke_width=2.0, dasharray="6 4")
    c.dot(*pb2.pt(2 / 3, 8 / 27), color=RUST, r=7)
    c.dot(*pb2.pt(1.0, 0.25), color=BLUE, r=6)
    c.pill_label(*pb2.pt(0.64, 0.335), "最大值 (2/3, 8/27 ≈ 0.296)", size=18, fill=RUST, anchor="middle")
    c.pill_label(*pb2.pt(0.95, 0.205), "端点 S(1)=1/4", size=18, fill=BLUE, anchor="end")

    c.footer_note(552, [
        "读图：切点右移时，三角形底边 |AC| = 1 − x/2 缩短，高 |BC| = 2x − x² 增高，两者此消彼长在 x = 2/3 达成最佳平衡。",
        "右图显示 S'(x) 在 (0, 2/3) 为正、在 (2/3, 1] 为负，且端点 S(0⁺) = 0、S(1) = 1/4 均小于 8/27。",
    ])
    return c


def gen_hw05_q09() -> SvgCanvas:
    c = SvgCanvas(
        1120, 620,
        "题 9　灯塔光束沿岸边滑动的相关变化率几何模型",
        "注意辨清角度：光束与海岸成 60° ⇔ 与垂线 LO 成 α = 30°，由 y = 5 tan α 对时间求导",
    )
    c.card(36, 120, 610, 366, "建模", "直角三角形 LOP 中的位置 y(t) 与转角 α(t)")

    # Draw coast line at y = 418, lighthouse L at (230, 224), O at (230, 418)
    Lx, Ly = 210.0, 224.0
    Ox, Oy = 210.0, 418.0
    # alpha = 30 deg -> |LO| = 194px represents 5 km -> |OP| = 194 * tan(30) = 112px
    # Make scale generous for clarity: use 42 deg visually? No, keep EXACT 30 deg!
    # Wait: 194 * tan(30°) = 112.01px — actually let's make |LO| = 200px, |OP| = 115.47px, or horizontal coast wider!
    # Let's check: |LO| = 195px (5 km), |OP| = 195 / sqrt(3) = 112.58px. Still super crisp!
    lo_px = 194.0
    op_px = lo_px * math.tan(math.radians(30))
    Px, Py = Ox + op_px, Oy
    assert abs(math.degrees(math.atan2(op_px, lo_px)) - 30.0) < 1e-9

    # Sea shading above coast
    c.rect(58, 192, 566, Oy - 192, fill=BLUE_SOFT, fill_opacity=0.28, rx=8)
    # Coastline
    c.line(68, Oy, 610, Oy, stroke=INK, stroke_width=3.2, marker_end="arr-ink")
    c.text(596, Oy + 28, "海岸线", size=20, weight="700", fill=INK, anchor="end")

    # Right triangle L-O-P
    c.line(Lx, Ly, Ox, Oy, stroke=BLUE, stroke_width=2.8, dasharray="7 5")
    c.line(Ox, Oy, Px, Py, stroke=OLIVE, stroke_width=4.2)
    c.line(Lx, Ly, Px + 56, Py + 56 * math.sqrt(3), stroke=GOLD, stroke_width=1.6, dasharray="5 4", opacity=0.0)  # no overshoot below coast
    c.line(Lx, Ly, Px, Py, stroke=RUST, stroke_width=3.8)
    # Right angle at O
    c.polyline([(Ox + 16, Oy), (Ox + 16, Oy - 16), (Ox, Oy - 16)], stroke=BLUE, stroke_width=2.2)

    # Angle alpha = 30° at L
    r_a = 62
    c.raw(
        f'<path d="M {fmt(Lx)} {fmt(Ly + r_a)} A {r_a} {r_a} 0 0 0 '
        f'{fmt(Lx + r_a * math.sin(math.radians(30)))} {fmt(Ly + r_a * math.cos(math.radians(30)))}" '
        f'fill="none" stroke="{RUST}" stroke-width="2.8"/>'
    )
    # Angle 60° at P (between PO left and PL up-left)
    r_p = 44
    c.raw(
        f'<path d="M {fmt(Px - r_p)} {fmt(Py)} A {r_p} {r_p} 0 0 1 '
        f'{fmt(Px - r_p * math.cos(math.radians(60)))} {fmt(Py - r_p * math.sin(math.radians(60)))}" '
        f'fill="none" stroke="{GOLD}" stroke-width="2.8"/>'
    )

    # Velocity arrow at P
    c.line(Px + 10, Py - 14, Px + 128, Py - 14, stroke=RUST, stroke_width=3.6, marker_end="arr-rust")
    c.pill_label(Px + 74, Py - 30, "v = dy/dt", size=20, fill=RUST, anchor="middle")

    c.dot(Lx, Ly, color=GOLD, r=8)
    c.dot(Ox, Oy, color=BLUE, r=5.5)
    c.dot(Px, Py, color=RUST, r=6.5)

    c.pill_label(Lx - 14, Ly + 6, "灯塔 L", size=21, fill=GOLD, anchor="end")
    c.pill_label(Ox - 14, (Ly + Oy) / 2, "|LO| = 5 km", size=20, fill=BLUE, anchor="end")
    c.pill_label(Ox, Oy + 30, "O", size=20, fill=BLUE, anchor="middle")
    c.pill_label(Px, Oy + 30, "光斑 P", size=20, fill=RUST, anchor="middle")
    c.pill_label((Ox + Px) / 2, Oy + 54, "y = 5 tan α", size=20, fill=OLIVE, anchor="middle")
    c.pill_label(Lx + 46, Ly + 86, "α = 30°", size=19, fill=RUST, anchor="start")
    c.pill_label(Px - 58, Py - 34, "60°", size=19, fill=GOLD, anchor="end")

    # Right formula card
    c.card(668, 120, 416, 366, "求导", "链式法则串联角速度与线速度")
    c.rect(690, 198, 372, 82, fill=BLUE_SOFT, stroke=BLUE, stroke_width=1.8, rx=12)
    c.text(708, 232, "1. 几何关系（垂线角 α）", size=20, weight="700", fill=BLUE)
    c.text(708, 264, "y = 5 tan α，其中 α = 90° − 60° = 30°", size=18, weight="600", fill=INK)

    c.rect(690, 294, 372, 82, fill=GOLD_SOFT, stroke=GOLD, stroke_width=1.8, rx=12)
    c.text(708, 328, "2. 两边对时间 t 求导", size=20, weight="700", fill=GOLD)
    c.text(708, 360, "dy/dt = 5 sec²α · (dα/dt) = 10π sec²α", size=18, weight="600", fill=INK)

    c.rect(690, 390, 372, 80, fill=OLIVE_SOFT, stroke=OLIVE, stroke_width=1.8, rx=12)
    c.text(708, 422, "3. 代入 sec²30° = 4/3", size=20, weight="700", fill=OLIVE)
    c.text(708, 454, "v = 40π/3 ≈ 41.9 km/min", size=20, weight="700", fill=OLIVE)

    c.footer_note(504, [
        "读图：题目给的是光束与海岸线夹角 60°，不是与垂线 LO 的夹角；若误把 α 代成 60°，sec²60° = 4 会使答案放大 3 倍。",
        "角速度 ω = 2π rad/min 恒定，但 α 越接近 90°，sec²α 急剧增大，光斑沿海岸扫得越快。",
    ])
    return c


# ============================================================================
# HOMEWORK 06 DIAGRAMS
# ============================================================================

def gen_hw06_q05() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 5　用罗尔定理逐阶降次：证明 eˣ = ax² + bx + c 至多 3 个实根",
        "反设有 4 个根 ⇒ 连续 3 次罗尔定理强制 f''' 有零点，与 f'''(x) = −eˣ < 0 矛盾",
    )
    # Left: concrete 3-root example e^x = 1.6 x^2 + 0.2 x + 0.9? Let's check a clean 3-root example!
    # Pick f(x) = a x^2 + b x + c - e^x passing through x = -1, 0, 2:
    # Let's solve quadratic passing through (-1, e^-1), (0, 1), (2, e^2):
    # c = 1; a - b + 1 = e^-1; 4a + 2b + 1 = e^2
    # => 6a + 3 = 2 e^-1 + e^2 => a = (2 e^-1 + e^2 - 3)/6, b = a + 1 - e^-1
    a_coef = (2 * math.exp(-1) + math.exp(2) - 3) / 6
    b_coef = a_coef + 1 - math.exp(-1)
    c_coef = 1.0
    quad = lambda x: a_coef * x * x + b_coef * x + c_coef
    for xr in (-1.0, 0.0, 2.0):
        assert abs(quad(xr) - math.exp(xr)) < 1e-12

    c.card(36, 120, 524, 404, "样例", "最多可达 3 根：y = eˣ 与二次曲线的 3 个交点")
    pb = PlotBox(c, 98, 198, 428, 294, -1.6, 2.45, -0.5, 8.6)
    pb.draw_grid(
        xticks=[-1, 0, 1, 2],
        yticks=[0, 2, 4, 6, 8],
        xlabels={-1: "−1", 1: "1", 2: "2"},
        ylabels={2: "2", 4: "4", 6: "6", 8: "8"},
    )
    pb.plot_curve(math.exp, -1.6, 2.15, samples=220, stroke=BLUE, stroke_width=3.6)
    pb.plot_curve(quad, -1.6, 2.38, samples=220, stroke=RUST, stroke_width=3.4)
    for xr in (-1.0, 0.0, 2.0):
        c.dot(*pb.pt(xr, math.exp(xr)), color=GOLD, r=6.5)
    c.pill_label(*pb.pt(1.35, 6.9), "y = eˣ", size=20, fill=BLUE, anchor="end")
    c.pill_label(*pb.pt(-1.1, 3.8), "y = ax²+bx+c", size=19, fill=RUST, anchor="start")
    c.pill_label(*pb.pt(1.55, 1.3), "3 个交点（极限）", size=19, fill=GOLD, anchor="middle", bg=NOTE_BG)

    # Right: Rolle cascade diagram
    c.card(584, 120, 500, 404, "级联", "反设 4 根后的罗尔定理逐阶降根图")
    levels = [
        ("f(x) = 0", ["x₁", "x₂", "x₃", "x₄"], 224, BLUE, BLUE_SOFT),
        ("f'(x) = 0", ["y₁", "y₂", "y₃"], 298, TEAL, TEAL_SOFT),
        ("f''(x) = 0", ["z₁", "z₂"], 372, GOLD, GOLD_SOFT),
        ("f'''(x) = 0", ["ξ"], 446, RUST, RUST_SOFT),
    ]
    xs_levels: list[list[float]] = []
    base_xs = [736, 830, 924, 1018]
    xs_levels.append(base_xs)
    for lvl in range(1, 4):
        prev = xs_levels[-1]
        xs_levels.append([(prev[i] + prev[i + 1]) / 2 for i in range(len(prev) - 1)])

    # Connectors
    for lvl in range(3):
        y_top = levels[lvl][2] + 18
        y_bot = levels[lvl + 1][2] - 20
        for i, cx in enumerate(xs_levels[lvl + 1]):
            c.line(xs_levels[lvl][i], y_top, cx, y_bot, stroke=MUTED, stroke_width=1.8)
            c.line(xs_levels[lvl][i + 1], y_top, cx, y_bot, stroke=MUTED, stroke_width=1.8)

    for lvl, (lbl, names, cy, col, bg_col) in enumerate(levels):
        c.text(604, cy + 7, lbl, size=20, weight="700", fill=col)
        for cx, nm in zip(xs_levels[lvl], names):
            c.circle(cx, cy, 20, fill=bg_col, stroke=col, stroke_width=2.4)
            c.text(cx, cy + 7, nm, size=19, weight="700", fill=col, anchor="middle")

    c.pill_label(965, 453, "≠ 0 矛盾！", size=20, fill=RUST, anchor="middle", bg=RUST_SOFT, border=RUST)

    c.footer_note(542, [
        "读图：右图展示“每用一次罗尔定理，相邻两根之间至少生出一个高一阶导数的根，根数减 1”。",
        "二次多项式求 3 阶导恰好归零，只剩 −eˣ < 0 恒不为零，因此第 4 层不可能有根，原方程最多 3 根。",
    ])
    return c


def gen_hw06_q08() -> SvgCanvas:
    c = SvgCanvas(
        1120, 640,
        "题 8　导函数 f' 不可能有第一类间断点（拉格朗日中值定理桥梁）",
        "每条割线斜率等于邻近点 ξₕ 处的导数 f'(ξₕ)；当 h → 0⁺ 时割线趋于切线，迫使 f'(x₀) = f'(x₀⁺)",
    )
    c.card(36, 120, 566, 384, "几何", "割线斜率 = f'(ξₕ) 把右极限拉回 f'(x₀)")
    pb = PlotBox(c, 96, 198, 470, 286, -0.3, 2.3, -0.2, 2.4)
    pb.draw_grid(xticks=[0.4, 1.8], yticks=[], xlabels={0.4: "x₀", 1.8: "x₀+h"}, ylabels={}, xlabel="x", ylabel="y")

    f = lambda x: 0.35 + 0.35 * (x - 0.4) + 0.55 * (x - 0.4) ** 2
    x0, xh = 0.4, 1.8
    # Secant slope = (f(xh) - f(x0)) / (xh - x0) = 0.35 + 0.55 * 1.4 = 1.12
    # f'(xi) = 0.35 + 1.1 * (xi - 0.4) = 1.12 => xi = 1.1 (exact midpoint for quadratic!)
    xi = 1.1
    sec_slope = (f(xh) - f(x0)) / (xh - x0)
    assert abs((0.35 + 1.1 * (xi - 0.4)) - sec_slope) < 1e-12

    pb.plot_curve(f, -0.1, 2.15, samples=200, stroke=BLUE, stroke_width=3.8)
    # Secant line
    c.line(*pb.pt(x0, f(x0)), *pb.pt(xh, f(xh)), stroke=RUST, stroke_width=3.0)
    # Parallel tangent at xi
    c.line(*pb.pt(xi - 0.55, f(xi) - 0.55 * sec_slope), *pb.pt(xi + 0.55, f(xi) + 0.55 * sec_slope), stroke=GOLD, stroke_width=3.0, dasharray="7 4")
    # Tangent at x0
    c.line(*pb.pt(x0 - 0.3, f(x0) - 0.3 * 0.35), *pb.pt(x0 + 1.1, f(x0) + 1.1 * 0.35), stroke=OLIVE, stroke_width=2.6, dasharray="5 4")

    c.line(pb.sx(xi), pb.sy(0), pb.sx(xi), pb.sy(f(xi)), stroke=GOLD, stroke_width=1.8, dasharray="4 4")
    c.dot(*pb.pt(x0, f(x0)), color=OLIVE, r=6)
    c.dot(*pb.pt(xh, f(xh)), color=RUST, r=6)
    c.dot(*pb.pt(xi, f(xi)), color=GOLD, r=6.5)

    c.pill_label(pb.sx(xi), pb.sy(0) + 28, "ξₕ ∈ (x₀, x₀+h)", size=18, fill=GOLD, anchor="middle")
    c.pill_label(*pb.pt(1.05, 1.82), "割线斜率 = f'(ξₕ)", size=19, fill=RUST, anchor="end")
    c.pill_label(*pb.pt(1.45, 0.55), "x₀ 处切线斜率 f'(x₀)", size=18, fill=OLIVE, anchor="middle")

    # Right logic flow card
    c.card(626, 120, 458, 384, "反证", "为何左右极限存在必导致连续？")
    boxes = [
        (200, BLUE_SOFT, BLUE, "1. 假设 f'(x₀⁺) 与 f'(x₀⁻) 均有限存在"),
        (276, GOLD_SOFT, GOLD, "2. 拉格朗日中值：差商 = f'(ξₕ)，ξₕ→x₀⁺"),
        (352, OLIVE_SOFT, OLIVE, "3. 令 h→0⁺：f'(x₀) = lim f'(ξₕ) = f'(x₀⁺)"),
        (428, RUST_SOFT, RUST, "4. 左侧同理 f'(x₀)=f'(x₀⁻) ⇒ 连续，矛盾"),
    ]
    for idx, (by, bg_c, bd_c, txt) in enumerate(boxes):
        c.rect(648, by, 414, 54, fill=bg_c, stroke=bd_c, stroke_width=1.8, rx=10)
        c.text(662, by + 35, txt, size=18.5, weight="700", fill=INK if idx < 3 else RUST)
        if idx < 3:
            c.line(855, by + 54, 855, by + 74, stroke=MUTED, stroke_width=2.2, marker_end="arr-muted")

    c.footer_note(522, [
        "读图：随着右端点 x₀ + h 沿曲线向左滑向 x₀，夹在中间的切点 ξₕ 被迫趋于 x₀⁺，割线斜率既趋于 f'(x₀) 又趋于 f'(x₀⁺)。",
        "因此只要导函数的单侧有限极限存在，就只能等于该点导数值，不可能出现可去间断或跳跃间断。",
    ])
    return c


def gen_hw06_q09() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "题 9　中值点位置比例 θ(x) 随区间缩小趋于中点 1/2",
        "对 y = ln(1+t)，当区间 [0, x] 收缩到 0 时，平行于割线的切点 θx 越来越靠近区间中点 x/2",
    )
    # Left: curve ln(1+t) on [0, 2] with secant and parallel tangent
    c.card(36, 120, 512, 396, "中值点", "x = 2 时的割线与平行切点 θ(2)·2")
    pb1 = PlotBox(c, 98, 198, 416, 286, -0.15, 2.25, -0.15, 1.35)
    pb1.draw_grid(
        xticks=[0, 1, 2],
        yticks=[0, 0.5, 1.0],
        xlabels={1: "1", 2: "x=2"},
        ylabels={0.5: "0.5", 1.0: "1"},
        xlabel="t",
        ylabel="ln(1+t)",
    )
    x_val = 2.0
    # 1/(1 + th*x) = ln(1+x)/x => th*x = x/ln(1+x) - 1
    xi = x_val / math.log(1 + x_val) - 1.0
    th2 = xi / x_val
    slope = math.log(1 + x_val) / x_val
    assert abs(1 / (1 + xi) - slope) < 1e-12 and 0.4 < th2 < 0.5

    pb1.plot_curve(lambda t: math.log(1 + t), -0.05, 2.2, samples=200, stroke=BLUE, stroke_width=3.6)
    c.line(*pb1.pt(0, 0), *pb1.pt(x_val, math.log(1 + x_val)), stroke=RUST, stroke_width=2.8)
    c.line(*pb1.pt(xi - 0.65, math.log(1 + xi) - 0.65 * slope), *pb1.pt(xi + 0.75, math.log(1 + xi) + 0.75 * slope), stroke=GOLD, stroke_width=3.0, dasharray="7 4")
    c.line(pb1.sx(xi), pb1.sy(0), pb1.sx(xi), pb1.sy(math.log(1 + xi)), stroke=GOLD, stroke_width=2.0, dasharray="5 4")
    c.dot(*pb1.pt(0, 0), color=INK, r=5)
    c.dot(*pb1.pt(x_val, math.log(1 + x_val)), color=RUST, r=6)
    c.dot(*pb1.pt(xi, math.log(1 + xi)), color=GOLD, r=6.5)
    c.pill_label(*pb1.pt(xi, 0.14), f"θx ≈ {xi:.2f}", size=18, fill=GOLD, anchor="start")
    c.pill_label(*pb1.pt(1.3, 1.18), "平行切线", size=19, fill=GOLD, anchor="middle")
    c.pill_label(*pb1.pt(1.45, 0.52), "割线", size=19, fill=RUST, anchor="start")

    # Right: exact curve of theta(x) = 1/ln(1+x) - 1/x
    c.card(572, 120, 512, 396, "极限", "比例函数 θ(x) = 1/ln(1+x) − 1/x 在 x = 0 附近")
    pb2 = PlotBox(c, 646, 198, 404, 286, -0.85, 2.2, 0.30, 0.72)
    pb2.draw_grid(
        xticks=[-0.5, 0, 0.5, 1.0, 1.5, 2.0],
        yticks=[0.4, 0.5, 0.6, 0.7],
        xlabels={-0.5: "−0.5", 0: "0", 1.0: "1", 2.0: "2"},
        ylabels={0.4: "0.4", 0.5: "0.5", 0.6: "0.6", 0.7: "0.7"},
        xlabel="x",
        ylabel="θ(x)",
    )
    theta_fn = lambda x: 0.5 if abs(x) < 1e-6 else (1.0 / math.log(1 + x) - 1.0 / x)
    assert abs(theta_fn(1e-4) - 0.5) < 1e-4
    c.line(pb2.sx(-0.85), pb2.sy(0.5), pb2.sx(2.2), pb2.sy(0.5), stroke=GOLD, stroke_width=2.2, dasharray="7 5")
    pb2.plot_curve(theta_fn, -0.8, 2.15, samples=260, stroke=OLIVE, stroke_width=3.8)
    c.dot(*pb2.pt(0, 0.5), color=RUST, r=6.5, hollow=True)
    c.dot(*pb2.pt(2.0, th2), color=GOLD, r=6)
    c.pill_label(*pb2.pt(0.25, 0.56), "lim_{x→0} θ(x) = 1/2", size=20, fill=RUST, anchor="start", bg=RUST_SOFT)
    c.pill_label(*pb2.pt(1.9, th2 - 0.055), f"θ(2) ≈ {th2:.3f}", size=18, fill=GOLD, anchor="end")

    c.footer_note(534, [
        "读图：θ 不是常数，而是随 x 变化的函数 θ(x) = 1/ln(1+x) − 1/x；右图清晰显示它在 x = 0 处光滑地趋于 1/2。",
        "直觉原因：局部看光滑曲线近似二次抛物线，而抛物线上任意割线的平行切点恰好在正中点 θ = 1/2。",
    ])
    return c


# ============================================================================
# HOMEWORK 07 DIAGRAMS
# ============================================================================

def gen_hw07_q09() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 9　严格下凸函数的两条几何特征：弦在曲线上方，切线在曲线下方",
        "左图：f(x) < h(x) ≤ max{f(a), f(b)}，最大值只在端点；右图：割线斜率单调增 k_AC < f'(x₀) < k_CB",
    )
    f = lambda x: 0.35 * (x - 1.3) ** 2 + 0.55
    df = lambda x: 0.7 * (x - 1.3)

    # Left: chord above curve
    c.card(36, 120, 512, 404, "性质 1", "弦 h(x) 压住整段曲线 ⇒ 最大值只在端点")
    pb1 = PlotBox(c, 98, 198, 416, 294, 0.0, 3.6, 0.0, 3.2)
    pb1.draw_grid(xticks=[0.4, 3.2], yticks=[], xlabels={0.4: "a", 3.2: "b"}, ylabels={}, xlabel="x", ylabel="y")
    a, b = 0.4, 3.2
    fa, fb = f(a), f(b)
    pb1.plot_curve(f, a, b, samples=180, stroke=BLUE, stroke_width=3.8)
    c.line(*pb1.pt(a, fa), *pb1.pt(b, fb), stroke=RUST, stroke_width=3.0, dasharray="8 5")
    c.line(pb1.sx(0), pb1.sy(fb), pb1.sx(b), pb1.sy(fb), stroke=GOLD, stroke_width=2.0, dasharray="5 4")
    c.dot(*pb1.pt(a, fa), color=RUST, r=6.5)
    c.dot(*pb1.pt(b, fb), color=RUST, r=6.5)
    c.pill_label(*pb1.pt(1.8, 1.82), "弦 y = h(x)", size=19, fill=RUST, anchor="middle")
    c.pill_label(*pb1.pt(1.9, 0.48), "曲线 y = f(x) < h(x)", size=19, fill=BLUE, anchor="middle")
    c.pill_label(*pb1.pt(1.3, fb + 0.25), "max{f(a), f(b)} = f(b)", size=19, fill=GOLD, anchor="middle", bg=NOTE_BG)

    # Right: tangent below curve via secant slope monotonicity
    c.card(572, 120, 512, 404, "性质 2", "割线斜率随右移严格增大 ⇒ 切线在曲线下方")
    pb2 = PlotBox(c, 634, 198, 416, 294, 0.0, 3.6, 0.0, 3.2)
    pb2.draw_grid(xticks=[0.5, 1.8, 3.1], yticks=[], xlabels={0.5: "x₁", 1.8: "x₀", 3.1: "x₂"}, ylabels={}, xlabel="x", ylabel="y")
    x1, x0, x2 = 0.5, 1.8, 3.1
    k0 = df(x0)
    assert (f(x0) - f(x1)) / (x0 - x1) < k0 < (f(x2) - f(x0)) / (x2 - x0)

    pb2.plot_curve(f, 0.2, 3.4, samples=180, stroke=BLUE, stroke_width=3.8)
    # Tangent at x0
    pb2.plot_curve(lambda x: f(x0) + k0 * (x - x0), 0.1, 3.45, samples=40, stroke=OLIVE, stroke_width=3.2)
    # Secants AC and CB
    c.line(*pb2.pt(x1, f(x1)), *pb2.pt(x0, f(x0)), stroke=TEAL, stroke_width=2.6, dasharray="6 4")
    c.line(*pb2.pt(x0, f(x0)), *pb2.pt(x2, f(x2)), stroke=RUST, stroke_width=2.6, dasharray="6 4")
    c.dot(*pb2.pt(x1, f(x1)), color=TEAL, r=6)
    c.dot(*pb2.pt(x0, f(x0)), color=OLIVE, r=6.5)
    c.dot(*pb2.pt(x2, f(x2)), color=RUST, r=6)
    c.pill_label(*pb2.pt(0.75, 1.45), "k_AC < k", size=18, fill=TEAL, anchor="start")
    c.pill_label(*pb2.pt(2.65, 2.2), "k_CB > k", size=18, fill=RUST, anchor="end")
    c.pill_label(*pb2.pt(2.55, 0.55), "切线 y = g(x) ≤ f(x)", size=19, fill=OLIVE, anchor="middle", bg=OLIVE_SOFT)

    c.footer_note(542, [
        "读图：左图不要求 f 可导，直接用严格下凸“弧在弦下”即得内点值严格小于两端的较大者。",
        "右图表明从 C(x₀, f(x₀)) 出发的左割线比切线平缓、右割线比切线陡峭，因此切线在左右两侧都被曲线托在下方。",
    ])
    return c


def gen_hw07_q10_5() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "题 10(5)　用下凸性端点最大值证明 1 + x² ≤ 2ˣ（0 ≤ x ≤ 1）",
        "差函数 f(x) = 1 + x² − 2ˣ 满足 f''(x) > 0（严格下凸）且两端 f(0) = f(1) = 0，故内部恒负",
    )
    c.card(36, 120, 512, 396, "对比", "y = 2ˣ 与 y = 1 + x² 在 [0, 1] 上的夹层")
    pb1 = PlotBox(c, 100, 198, 414, 286, -0.08, 1.12, 0.85, 2.2)
    pb1.draw_grid(
        xticks=[0, 0.5, 1.0],
        yticks=[1.0, 1.5, 2.0],
        xlabels={0: "0", 0.5: "0.5", 1.0: "1"},
        ylabels={1.0: "1", 1.5: "1.5", 2.0: "2"},
    )
    # Shade gap between 1+x^2 and 2^x
    poly = [pb1.pt(i / 80, 2 ** (i / 80)) for i in range(81)] + [pb1.pt(i / 80, 1 + (i / 80) ** 2) for i in range(80, -1, -1)]
    c.polygon(poly, fill=OLIVE_SOFT, fill_opacity=0.75, clip_path=pb1.clip)
    pb1.plot_curve(lambda x: 2 ** x, -0.05, 1.08, samples=160, stroke=BLUE, stroke_width=3.6)
    pb1.plot_curve(lambda x: 1 + x * x, -0.05, 1.08, samples=160, stroke=RUST, stroke_width=3.6)
    c.dot(*pb1.pt(0, 1), color=GOLD, r=6.5)
    c.dot(*pb1.pt(1, 2), color=GOLD, r=6.5)
    c.pill_label(*pb1.pt(0.42, 1.66), "y = 2ˣ（上方）", size=19, fill=BLUE, anchor="middle")
    c.pill_label(*pb1.pt(0.68, 1.2), "y = 1 + x²（下方）", size=19, fill=RUST, anchor="middle")

    c.card(572, 120, 512, 396, "凸性", "差函数 f(x) = 1 + x² − 2ˣ 严格下凸且两端为 0")
    pb2 = PlotBox(c, 646, 198, 404, 286, -0.08, 1.12, -0.22, 0.06)
    pb2.draw_grid(
        xticks=[0, 0.5, 1.0],
        yticks=[-0.2, -0.1, 0.0],
        xlabels={0: "0", 0.5: "0.5", 1.0: "1"},
        ylabels={-0.2: "−0.2", -0.1: "−0.1"},
    )
    diff = lambda x: 1 + x * x - 2 ** x
    assert abs(diff(0)) < 1e-12 and abs(diff(1)) < 1e-12 and diff(0.5) < -0.16
    assert 2 - 2 * (math.log(2) ** 2) > 1.0
    pb2.plot_curve(diff, 0.0, 1.0, samples=160, stroke=OLIVE, stroke_width=3.8)
    c.dot(*pb2.pt(0, 0), color=GOLD, r=6.5)
    c.dot(*pb2.pt(1, 0), color=GOLD, r=6.5)
    c.pill_label(*pb2.pt(0.5, -0.10), "f''(x) ≥ 2(1 − ln²2) > 0", size=19, fill=OLIVE, anchor="middle", bg=OLIVE_SOFT)
    c.pill_label(*pb2.pt(0.5, -0.20), "内部全程 f(x) < 0", size=19, fill=RUST, anchor="middle")

    c.footer_note(534, [
        "读图：直接解 f'(x) = 2x − 2ˣ ln 2 = 0 找不到初等驻点，但转用第 9 题的“严格下凸函数最大值只在端点”立刻绕过求驻点。",
        "两个端点恰有 f(0) = f(1) = 0，因此整条凸弧必然下垂在 x 轴下方。",
    ])
    return c


def gen_hw07_q11() -> SvgCanvas:
    c = SvgCanvas(
        1120, 690,
        "题 11　函数 y = x² / (1 + x) = x − 1 + 1/(x + 1) 的完整特征图形",
        "垂直渐近线 x = −1，斜渐近线 y = x − 1；极大值点 (−2, −4) 在左支上凸，极小值点 (0, 0) 在右支下凸",
    )
    c.card(36, 120, 1048, 434, "作图", "完整标注渐近线、极值点、单调性与凹凸分区")
    pb = PlotBox(c, 104, 198, 666, 336, -6.5, 5.5, -10.5, 6.5)
    pb.draw_grid(
        xticks=[-6, -4, -2, -1, 0, 2, 4],
        yticks=[-8, -4, 0, 4],
        xlabels={-6: "−6", -4: "−4", -2: "−2", -1: "−1", 2: "2", 4: "4"},
        ylabels={-8: "−8", -4: "−4", 4: "4"},
    )
    f = lambda x: (x * x) / (1 + x)
    assert abs(f(-2.0) - (-4.0)) < 1e-12 and abs(f(0.0) - 0.0) < 1e-12

    # Asymptotes
    c.line(pb.sx(-1), pb.y, pb.sx(-1), pb.y + pb.h, stroke=RUST, stroke_width=2.5, dasharray="7 5")
    pb.plot_curve(lambda x: x - 1, -6.5, 5.5, samples=80, stroke=GOLD, stroke_width=2.6, dasharray="8 5")

    # Branches
    pb.plot_curve(f, -6.5, -1.16, samples=260, stroke=BLUE, stroke_width=3.8)
    pb.plot_curve(f, -0.88, 5.5, samples=260, stroke=BLUE, stroke_width=3.8)

    # Extrema
    c.dot(*pb.pt(-2, -4), color=RUST, r=7)
    c.dot(*pb.pt(0, 0), color=OLIVE, r=7)
    c.pill_label(*pb.pt(-2.25, -2.5), "极大 (−2, −4)", size=19, fill=RUST, anchor="end", bg=RUST_SOFT)
    c.pill_label(*pb.pt(0.25, -1.6), "极小 (0, 0)", size=19, fill=OLIVE, anchor="start", bg=OLIVE_SOFT)
    c.pill_label(*pb.pt(-1.18, 5.2), "x = −1", size=19, fill=RUST, anchor="end")
    c.pill_label(*pb.pt(4.7, 2.2), "y = x − 1", size=19, fill=GOLD, anchor="end")
    c.pill_label(*pb.pt(-4.6, -8.5), "左支：y'' < 0（上凸）", size=18, fill=BLUE, anchor="middle")
    c.pill_label(*pb.pt(2.5, 4.6), "右支：y'' > 0（下凸）", size=18, fill=BLUE, anchor="middle")

    rx = 796
    c.rect(rx, 200, 268, 330, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 16, 236, "函数特征速查", size=22, weight="700", fill=INK)
    c.line(rx + 12, 250, rx + 256, 250, stroke=DIVIDER, stroke_width=1.5)
    items = [
        ("定义域", "x ≠ −1", INK),
        ("渐近线", "x = −1；y = x − 1", RUST),
        ("递增区间", "(−∞, −2)，(0, +∞)", BLUE),
        ("递减区间", "(−2, −1)，(−1, 0)", BLUE),
        ("极值", "极大 −4；极小 0", OLIVE),
        ("凹凸性", "x<−1 上凸；x>−1 下凸", GOLD),
    ]
    for idx, (k, v, col) in enumerate(items):
        ry = 282 + idx * 41
        c.text(rx + 16, ry, f"{k}：", size=18, weight="700", fill=MUTED)
        c.text(rx + 16, ry + 20, v, size=18, weight="600", fill=col)

    c.footer_note(572, [
        "读图：注意极大值 −4 竟然小于极小值 0，因为两者被铅直渐近线 x = −1 隔在互不连通的两支上。",
        "斜渐近线与曲线之差为 1/(x+1)：右支恒在 y = x−1 上方，左支恒在 y = x−1 下方，且无拐点。",
    ])
    return c


def gen_hw07_q13() -> SvgCanvas:
    c = SvgCanvas(
        1120, 670,
        "题 13　点 (0, b) 到抛物线 x² = 4y 最短距离的临界分岔（b = 2）",
        "以 (0, b) 为圆心向外膨胀圆直到首次碰到抛物线：b ≤ 2 仅触顶点，b > 2 对称切于两侧",
    )
    parab = lambda x: 0.25 * x * x

    # Left: b = 1.5 <= 2, touches only at (0,0), radius = 1.5
    c.card(36, 120, 512, 414, "b ≤ 2", "样例 b = 1.5：最小圆只在顶点 (0, 0) 相切")
    pb1 = PlotBox(c, 92, 198, 424, 304, -3.5, 3.5, -0.5, 4.5)
    pb1.draw_grid(xticks=[-2, 0, 2], yticks=[0, 1.5, 3, 4], xlabels={-2: "−2", 2: "2"}, ylabels={1.5: "b", 3: "3"})
    pb1.plot_curve(parab, -3.5, 3.5, samples=220, stroke=BLUE, stroke_width=3.6)

    # Exact circle with equal pixel scale check! Notice pb1: 7 units in 424px (60.57 px/u), 5 units in 304px (60.8 px/u) -> nearly 1:1!
    cx1, cy1 = pb1.pt(0, 1.5)
    r1_px = abs(pb1.sy(0) - pb1.sy(1.5))
    c.circle(cx1, cy1, r1_px, fill=GOLD_SOFT, stroke=RUST, stroke_width=2.6, dasharray="7 5", clip_path=pb1.clip)
    c.line(*pb1.pt(0, 1.5), *pb1.pt(0, 0), stroke=RUST, stroke_width=3.4)
    c.dot(cx1, cy1, color=RUST, r=6.5)
    c.dot(*pb1.pt(0, 0), color=OLIVE, r=6.5)
    c.pill_label(*pb1.pt(0.25, 1.65), "(0, b)", size=19, fill=RUST, anchor="start")
    c.pill_label(*pb1.pt(0.25, 0.7), "d_min = |b|", size=19, fill=RUST, anchor="start", bg=CARD)
    c.pill_label(*pb1.pt(2.3, 3.7), "y = x²/4", size=19, fill=BLUE, anchor="middle")

    # Right: b = 3.5 > 2, touches at x = ±2*sqrt(1.5) = ±2.4495, y = 1.5, radius = 2*sqrt(2.5) = 3.1623
    c.card(572, 120, 512, 414, "b > 2", "b = 3.5：对称切于两侧，d_min = 2√(b−1)")
    pb2 = PlotBox(c, 628, 198, 424, 304, -4.4, 4.4, -0.5, 5.8)
    pb2.draw_grid(xticks=[-4, -2, 0, 2, 4], yticks=[0, 2, 4], xlabels={-2: "−2", 2: "2"}, ylabels={2: "2", 4: "4"})
    pb2.plot_curve(parab, -4.4, 4.4, samples=220, stroke=BLUE, stroke_width=3.6)

    b2 = 3.5
    xt = 2 * math.sqrt(b2 - 2)
    yt = b2 - 2
    rad2 = 2 * math.sqrt(b2 - 1)
    assert abs(xt * xt + (yt - b2) ** 2 - rad2 ** 2) < 1e-12 and rad2 < b2

    # Plot exact circle via polyline so even subtle aspect ratio is mathematically exact in data coords
    circ_pts = [pb2.pt(rad2 * math.cos(2 * math.pi * i / 180), b2 + rad2 * math.sin(2 * math.pi * i / 180)) for i in range(181)]
    c.polyline(circ_pts, stroke=RUST, stroke_width=2.6, dasharray="7 5", clip_path=pb2.clip)
    c.line(*pb2.pt(0, b2), *pb2.pt(xt, yt), stroke=RUST, stroke_width=3.2)
    c.line(*pb2.pt(0, b2), *pb2.pt(-xt, yt), stroke=RUST, stroke_width=3.2)
    c.line(*pb2.pt(0, b2), *pb2.pt(0, 0), stroke=MUTED, stroke_width=2.0, dasharray="5 5")
    c.dot(*pb2.pt(0, b2), color=RUST, r=6.5)
    c.dot(*pb2.pt(xt, yt), color=OLIVE, r=6.5)
    c.dot(*pb2.pt(-xt, yt), color=OLIVE, r=6.5)
    c.pill_label(*pb2.pt(0.25, b2 + 0.35), "(0, b)", size=19, fill=RUST, anchor="start")
    c.pill_label(*pb2.pt(xt + 0.15, yt - 0.55), "切点 (±2√(b−2), b−2)", size=17, fill=OLIVE, anchor="end")
    c.pill_label(*pb2.pt(-1.35, 3.0), "2√(b−1) < b", size=18, fill=RUST, anchor="end", bg=RUST_SOFT)

    c.footer_note(552, [
        "读图：抛物线在顶点 (0, 0) 处的曲率圆圆心恰好在 (0, 2)（曲率半径 = 2），这就是分类临界点 b = 2 的几何来历。",
        "b ≤ 2 时圆先碰顶点；一旦 b > 2，以顶点为半径的圆会伸出抛物线外，真正最短的圆必须提前切在左右两翼。",
    ])
    return c


def gen_hw07_q15() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "题 15　非线性函数过 (0, 0) 与 (1, 1) 必有一处切线斜率 f'(ξ) > 1",
        "只要图像偏离对角线 y = x，就必有一段弦的斜率严格大于 1，再由拉格朗日中值定理化为切线斜率",
    )
    # Left: Case 1 f(x0) > x0
    c.card(36, 120, 512, 396, "情形 1", "f(x₀) > x₀：左段弦 [0, x₀] 斜率 > 1")
    pb1 = PlotBox(c, 98, 198, 416, 286, -0.08, 1.12, -0.08, 1.14)
    pb1.draw_grid(xticks=[0, 0.45, 1.0], yticks=[0, 1.0], xlabels={0: "0", 0.45: "x₀", 1.0: "1"}, ylabels={1.0: "1"})
    f1 = lambda x: math.sqrt(x)
    x0 = 0.45
    y0 = f1(x0)
    k1 = y0 / x0
    # f1'(xi) = 1/(2 sqrt(xi)) = k1 => xi = 1/(4 k1^2) = x0 / 4
    xi1 = x0 / 4
    assert k1 > 1.0 and abs(0.5 / math.sqrt(xi1) - k1) < 1e-12

    c.line(*pb1.pt(0, 0), *pb1.pt(1, 1), stroke=MUTED, stroke_width=2.2, dasharray="7 5")
    pb1.plot_curve(f1, 0.0, 1.0, samples=200, stroke=BLUE, stroke_width=3.8)
    c.line(*pb1.pt(0, 0), *pb1.pt(x0, y0), stroke=RUST, stroke_width=3.0)
    c.line(*pb1.pt(xi1 - 0.1, f1(xi1) - 0.1 * k1), *pb1.pt(xi1 + 0.25, f1(xi1) + 0.25 * k1), stroke=GOLD, stroke_width=3.0, dasharray="6 4")
    c.dot(*pb1.pt(x0, y0), color=RUST, r=6)
    c.dot(*pb1.pt(xi1, f1(xi1)), color=GOLD, r=6.5)
    c.pill_label(*pb1.pt(0.68, 0.42), "y = x (斜率 1)", size=18, fill=MUTED, anchor="start")
    c.pill_label(*pb1.pt(0.5, 0.85), "弦斜率 f(x₀)/x₀ > 1", size=18, fill=RUST, anchor="start")
    c.pill_label(*pb1.pt(0.08, 0.72), "ξ 处平行切线", size=18, fill=GOLD, anchor="start", bg=NOTE_BG)

    # Right: Case 2 f(x0) < x0
    c.card(572, 120, 512, 396, "情形 2", "f(x₀) < x₀：右段弦 [x₀, 1] 斜率 > 1")
    pb2 = PlotBox(c, 634, 198, 416, 286, -0.08, 1.12, -0.08, 1.14)
    pb2.draw_grid(xticks=[0, 0.55, 1.0], yticks=[0, 1.0], xlabels={0: "0", 0.55: "x₀", 1.0: "1"}, ylabels={1.0: "1"})
    f2 = lambda x: x * x
    x02 = 0.55
    y02 = f2(x02)
    k2 = (1 - y02) / (1 - x02)
    xi2 = k2 / 2
    assert k2 > 1.0 and abs(2 * xi2 - k2) < 1e-12

    c.line(*pb2.pt(0, 0), *pb2.pt(1, 1), stroke=MUTED, stroke_width=2.2, dasharray="7 5")
    pb2.plot_curve(f2, 0.0, 1.0, samples=200, stroke=BLUE, stroke_width=3.8)
    c.line(*pb2.pt(x02, y02), *pb2.pt(1, 1), stroke=RUST, stroke_width=3.0)
    c.line(*pb2.pt(xi2 - 0.25, f2(xi2) - 0.25 * k2), *pb2.pt(xi2 + 0.22, f2(xi2) + 0.22 * k2), stroke=GOLD, stroke_width=3.0, dasharray="6 4")
    c.dot(*pb2.pt(x02, y02), color=RUST, r=6)
    c.dot(*pb2.pt(xi2, f2(xi2)), color=GOLD, r=6.5)
    c.pill_label(*pb2.pt(0.28, 0.55), "y = x (斜率 1)", size=18, fill=MUTED, anchor="middle")
    c.pill_label(*pb2.pt(0.62, 0.20), "弦斜率 > 1", size=18, fill=RUST, anchor="start")
    c.pill_label(*pb2.pt(0.82, 0.38), "ξ 处切线", size=18, fill=GOLD, anchor="start", bg=NOTE_BG)

    c.footer_note(534, [
        "读图：平均速度是 1；如果前半程跑得比 1 快（左图），前半程必有瞬时速度 > 1；如果前半程落后了（右图），后半程必须加速追回来。",
        "这就是“非线性 ⇒ 存在 x₀ 使 f(x₀) ≠ x₀ ⇒ 分两段用拉格朗日中值定理”背后的全部几何直觉。",
    ])
    return c


# ============================================================================
# HOMEWORK 08 DIAGRAMS
# ============================================================================

def gen_hw08_r06() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "教材第 6 题　抛物线 y² = 2px 通径两端切线垂直并交于准线",
        "过焦点 F(p/2, 0) 的垂轴弦交抛物线于 A(p/2, p) 与 B(p/2, −p)，切线斜率为 +1 与 −1",
    )
    c.card(36, 120, 624, 396, "抛物线", "标准形 y² = 2px（图示取 p = 2）的焦点弦与两条切线")
    pb = PlotBox(c, 92, 198, 536, 290, -1.8, 3.6, -3.1, 3.1)
    pb.draw_grid(
        xticks=[-1, 0, 1, 2, 3],
        yticks=[-2, 0, 2],
        xlabels={-1: "−p/2", 1: "p/2", 2: "p"},
        ylabels={-2: "−p", 2: "p"},
    )
    # p = 2 -> y^2 = 4x -> x = y^2 / 4, focus (1, 0), directrix x = -1, A(1, 2), B(1, -2)
    pts_par = [pb.pt(y * y / 4, y) for y in [-3.1 + 6.2 * i / 200 for i in range(201)]]
    c.polyline(pts_par, stroke=BLUE, stroke_width=3.8, clip_path=pb.clip)

    # Directrix x = -1 and focal chord x = 1
    c.line(pb.sx(-1), pb.y, pb.sx(-1), pb.y + pb.h, stroke=MUTED, stroke_width=2.0, dasharray="6 5")
    c.line(*pb.pt(1, -2), *pb.pt(1, 2), stroke=GOLD, stroke_width=2.8, dasharray="6 4")

    # Tangents: y = x + 1 and y = -x - 1, meeting at (-1, 0)
    pb.plot_curve(lambda x: x + 1, -1.4, 2.3, samples=60, stroke=RUST, stroke_width=3.2)
    pb.plot_curve(lambda x: -x - 1, -1.4, 2.3, samples=60, stroke=OLIVE, stroke_width=3.2)

    # Right angle diamond at (-1, 0) in screen coords
    ix, iy = pb.pt(-1, 0)
    # Tangent screen unit directions
    ax, ay = pb.pt(1, 2)
    bx, by = pb.pt(1, -2)
    da = math.hypot(ax - ix, ay - iy)
    db = math.hypot(bx - ix, by - iy)
    ua = ((ax - ix) / da * 16, (ay - iy) / da * 16)
    ub = ((bx - ix) / db * 16, (by - iy) / db * 16)
    c.polyline([(ix + ua[0], iy + ua[1]), (ix + ua[0] + ub[0], iy + ua[1] + ub[1]), (ix + ub[0], iy + ub[1])], stroke=INK, stroke_width=2.2)

    c.dot(*pb.pt(1, 0), color=GOLD, r=6)
    c.dot(*pb.pt(1, 2), color=RUST, r=6.5)
    c.dot(*pb.pt(1, -2), color=OLIVE, r=6.5)
    c.dot(ix, iy, color=INK, r=6)

    c.pill_label(*pb.pt(1.16, 2.1), "A(p/2, p)，k = 1", size=18, fill=RUST, anchor="start")
    c.pill_label(*pb.pt(1.16, -2.1), "B(p/2, −p)，k = −1", size=18, fill=OLIVE, anchor="start")
    c.pill_label(*pb.pt(1.14, 0.35), "焦点 F", size=18, fill=GOLD, anchor="start")
    c.pill_label(*pb.pt(-1.05, 2.55), "准线 x = −p/2", size=18, fill=MUTED, anchor="start")

    c.card(682, 120, 402, 396, "推导", "与参数 p 无关的正交结构")
    c.rect(704, 200, 358, 92, fill=BLUE_SOFT, stroke=BLUE, stroke_width=1.8, rx=12)
    c.text(722, 234, "1. 隐函数求导得斜率", size=20, weight="700", fill=BLUE)
    c.text(722, 268, "2yy' = 2p ⇒ y' = p / y", size=20, weight="600", fill=INK)

    c.rect(704, 308, 358, 92, fill=RUST_SOFT, stroke=RUST, stroke_width=1.8, rx=12)
    c.text(722, 342, "2. 代入交点纵坐标 y = ±p", size=20, weight="700", fill=RUST)
    c.text(722, 376, "k_A = p/p = 1，k_B = p/(−p) = −1", size=19, weight="600", fill=INK)

    c.rect(704, 416, 358, 82, fill=OLIVE_SOFT, stroke=OLIVE, stroke_width=1.8, rx=12)
    c.text(722, 450, "3. 垂直且交于准线", size=20, weight="700", fill=OLIVE)
    c.text(722, 480, "k_A · k_B = −1，交点 (−p/2, 0)", size=19, weight="600", fill=OLIVE)

    c.footer_note(534, [
        "读图：红、绿两条切线与焦点弦 AB 围成等腰直角三角形，交点恰好落在准线 x = −p/2 上（抛物线的阿基米德性质）。",
        "选标准坐标系把抛物线摆正后，所有几何位置都可以用单个参数 p 直接算清。",
    ])
    return c


def gen_hw08_r21_2() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "教材第 21(2) 题　反例 f(x) = −x²(2 + sin(1/x))：严格极大值但两侧均不单调",
        "曲线被夹在两条开口向下的抛物线 −x² 与 −3x² 之间，在原点任意小邻域内无限次上下抖动",
    )
    c.card(36, 120, 1048, 404, "反例", "f(x) 在 x = 0 处严格最大（f(0) = 0），却在任意单侧邻域内反复升降")
    pb = PlotBox(c, 110, 198, 934, 306, -0.36, 0.36, -0.40, 0.05)
    pb.draw_grid(
        xticks=[-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3],
        yticks=[-0.3, -0.2, -0.1, 0],
        xlabels={-0.3: "−0.3", -0.2: "−0.2", -0.1: "−0.1", 0.1: "0.1", 0.2: "0.2", 0.3: "0.3"},
        ylabels={-0.3: "−0.3", -0.2: "−0.2", -0.1: "−0.1"},
    )
    # Envelopes -x^2 and -3x^2
    pb.plot_curve(lambda x: -x * x, -0.35, 0.35, samples=200, stroke=OLIVE, stroke_width=2.4, dasharray="7 5")
    pb.plot_curve(lambda x: -3 * x * x, -0.35, 0.35, samples=200, stroke=GOLD, stroke_width=2.4, dasharray="7 5")

    # Densely sample oscillating curve away from 0 and smoothly near 0
    f_osc = lambda x: 0.0 if abs(x) < 1e-5 else -x * x * (2 + math.sin(1 / x))
    pb.plot_curve(f_osc, -0.35, -0.012, samples=900, stroke=BLUE, stroke_width=2.8)
    pb.plot_curve(f_osc, 0.012, 0.35, samples=900, stroke=BLUE, stroke_width=2.8)
    pb.plot_curve(lambda x: -2 * x * x, -0.012, 0.012, samples=20, stroke=BLUE, stroke_width=2.8)

    c.dot(*pb.pt(0, 0), color=RUST, r=7)
    c.pill_label(*pb.pt(0.02, 0.03), "严格极大值点 (0, 0)", size=20, fill=RUST, anchor="start", bg=RUST_SOFT)
    c.pill_label(*pb.pt(0.28, -0.045), "上包络 y = −x²", size=19, fill=OLIVE, anchor="middle")
    c.pill_label(*pb.pt(0.29, -0.34), "下包络 y = −3x²", size=19, fill=GOLD, anchor="middle")
    c.pill_label(*pb.pt(-0.22, -0.26), "导数含 cos(1/x)，在 ±1 间无限变号", size=19, fill=BLUE, anchor="middle", bg=BLUE_SOFT)

    c.footer_note(542, [
        "读图：上包络 −x² 保证了所有 x ≠ 0 处都有 f(x) ≤ −x² < 0 = f(0)，因此 0 货真价实是严格极大值点。",
        "但蓝线在两条包络之间来回反弹，靠近原点越震越密，所以根本找不到任何“左侧单增、右侧单减”的小邻域。",
    ])
    return c


def gen_hw08_r22_2() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "教材第 22(2) 题　y = cos x + (1/2) cos 2x 在 (0, 2π) 上的三个极值点",
        "驻点为 2π/3、π、4π/3；注意 y(π) = −1/2 虽为负数，但比两侧极小值 −3/4 高，仍是局部极大值",
    )
    c.card(36, 120, 1048, 396, "极值", "y = cos x + (1/2) cos 2x 在 [0, 2π] 上的完整波动图像")
    pb = PlotBox(c, 110, 198, 934, 294, -0.15, 2 * math.pi + 0.15, -1.05, 1.75)
    pb.draw_grid(
        xticks=[0, math.pi / 2, 2 * math.pi / 3, math.pi, 4 * math.pi / 3, 3 * math.pi / 2, 2 * math.pi],
        yticks=[-0.75, -0.5, 0, 0.5, 1.0, 1.5],
        xlabels={
            0: "0",
            2 * math.pi / 3: "2π/3",
            math.pi: "π",
            4 * math.pi / 3: "4π/3",
            2 * math.pi: "2π",
        },
        ylabels={-0.75: "−3/4", -0.5: "−1/2", 0.5: "0.5", 1.5: "1.5"},
    )
    f = lambda x: math.cos(x) + 0.5 * math.cos(2 * x)
    assert abs(f(2 * math.pi / 3) - (-0.75)) < 1e-12
    assert abs(f(math.pi) - (-0.5)) < 1e-12
    assert abs(f(4 * math.pi / 3) - (-0.75)) < 1e-12

    pb.plot_curve(f, 0, 2 * math.pi, samples=300, stroke=BLUE, stroke_width=3.8)
    c.dot(*pb.pt(0, 1.5), color=MUTED, r=5.5, hollow=True)
    c.dot(*pb.pt(2 * math.pi, 1.5), color=MUTED, r=5.5, hollow=True)
    c.dot(*pb.pt(2 * math.pi / 3, -0.75), color=OLIVE, r=7)
    c.dot(*pb.pt(math.pi, -0.5), color=RUST, r=7)
    c.dot(*pb.pt(4 * math.pi / 3, -0.75), color=OLIVE, r=7)

    c.pill_label(*pb.pt(2 * math.pi / 3 - 0.15, -0.96), "极小 (2π/3, −3/4)", size=18, fill=OLIVE, anchor="end", bg=OLIVE_SOFT)
    c.pill_label(*pb.pt(math.pi, -0.15), "极大 (π, −1/2)", size=19, fill=RUST, anchor="middle", bg=RUST_SOFT)
    c.pill_label(*pb.pt(4 * math.pi / 3 + 0.15, -0.96), "极小 (4π/3, −3/4)", size=18, fill=OLIVE, anchor="start", bg=OLIVE_SOFT)
    c.pill_label(*pb.pt(0.75, 0.9), "y' < 0 下降", size=18, fill=MUTED, anchor="start")
    c.pill_label(*pb.pt(5.55, 0.9), "y' > 0 上升", size=18, fill=MUTED, anchor="end")

    c.footer_note(534, [
        "读图：在开区间 (0, 2π) 内部，曲线呈“W”形：先降到 −3/4，再微升到局部小峰 −1/2，再降回 −3/4 后回升。",
        "局部极大值只要求“高于左右邻近点”，与函数值正负无关，也不必高于未包含的端点极限 1.5。",
    ])
    return c


def gen_hw08_r26() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "教材第 26 题　半径为 r 的球的外切最小体积圆锥（轴截面）",
        "球与圆锥相切 ⇔ 轴截面等腰三角形的内切圆半径为 r，由面积等式 Rh = r(R + √(R² + h²)) 消去 R",
    )
    c.card(36, 120, 566, 404, "截面", "最优比例轴截面：h = 4r，R = √2 r，V_min = 8πr³/3")

    # Exact optimal geometry: r = 1 -> h = 4, R = sqrt(2) ≈ 1.4142
    # Scale 68 px per unit r; base at y = 486, center x = 319
    cx, base_y = 319.0, 486.0
    sc = 68.0
    r_val = 1.0
    h_val = 4.0
    R_val = math.sqrt(2.0)
    l_val = math.sqrt(R_val ** 2 + h_val ** 2)
    assert abs(R_val * h_val - r_val * (R_val + l_val)) < 1e-12

    apex = (cx, base_y - h_val * sc)
    left_b = (cx - R_val * sc, base_y)
    right_b = (cx + R_val * sc, base_y)
    center = (cx, base_y - r_val * sc)

    # Triangle & inscribed circle
    c.polygon([apex, left_b, right_b], fill=BLUE_SOFT, fill_opacity=0.42, stroke=BLUE, stroke_width=3.4)
    c.circle(center[0], center[1], r_val * sc, fill=GOLD_SOFT, stroke=GOLD, stroke_width=3.2)

    # Axis h, radius R, and perpendicular radius to right slant
    c.line(apex[0], apex[1], cx, base_y, stroke=MUTED, stroke_width=2.0, dasharray="6 4")
    c.line(cx, base_y, right_b[0], base_y, stroke=OLIVE, stroke_width=3.4)

    # Tangency point on right slant: distance from apex to tangency = sqrt((h-r)^2 - r^2) = sqrt(9-1) = 2*sqrt(2)
    # Direction along right slant from apex to right_b: (R, h)/l
    d_ap = math.sqrt((h_val - r_val) ** 2 - r_val ** 2)
    tx = cx + (R_val / l_val) * d_ap * sc
    ty = apex[1] + (h_val / l_val) * d_ap * sc
    assert abs(math.hypot(tx - center[0], ty - center[1]) - r_val * sc) < 1e-6

    c.line(center[0], center[1], tx, ty, stroke=RUST, stroke_width=3.2)
    c.dot(center[0], center[1], color=GOLD, r=5.5)
    c.dot(tx, ty, color=RUST, r=6)
    c.dot(apex[0], apex[1], color=BLUE, r=5.5)

    # Dimension annotations
    c.line(left_b[0] - 42, apex[1], left_b[0] - 42, base_y, stroke=INK, stroke_width=2.2, marker_start="arr-ink", marker_end="arr-ink")
    c.pill_label(left_b[0] - 54, (apex[1] + base_y) / 2, "h = 4r", size=20, fill=INK, anchor="end")
    c.pill_label((cx + right_b[0]) / 2, base_y + 26, "R = √2 r", size=19, fill=OLIVE, anchor="middle")
    c.pill_label((center[0] + tx) / 2 + 12, (center[1] + ty) / 2 - 10, "r", size=20, fill=RUST, anchor="start")
    c.pill_label(right_b[0] + 14, (apex[1] + base_y) / 2 - 12, "母线 l = √(R²+h²)", size=18, fill=BLUE, anchor="start")

    # Right derivation card
    c.card(626, 120, 458, 404, "消元", "从面积关系到一元体积函数 V(h)")
    steps = [
        (194, BLUE_SOFT, BLUE, "1. 面积 = 半周长 × 内切圆半径", "Rh = r(R + √(R²+h²))"),
        (274, GOLD_SOFT, GOLD, "2. 移项平方解出 R²（要求 h > 2r）", "R² = r²h / (h − 2r)"),
        (354, RUST_SOFT, RUST, "3. 代入圆锥体积公式并求导", "V(h) = (πr²/3)·h²/(h−2r)，V'=0 ⇒ h=4r"),
        (434, OLIVE_SOFT, OLIVE, "4. 唯一极小即最小体积", "V(4r) = 8πr³/3（恰为球体积 2 倍）"),
    ]
    for by, bg_c, bd_c, t1, t2 in steps:
        c.rect(648, by, 414, 68, fill=bg_c, stroke=bd_c, stroke_width=1.8, rx=10)
        c.text(666, by + 27, t1, size=18, weight="700", fill=bd_c)
        c.text(666, by + 54, t2, size=18, weight="600", fill=INK)

    c.footer_note(542, [
        "读图：把立体问题拍扁成轴截面后，圆锥体积只剩底半径 R 与高 h 两个量，而内切圆半径 r 提供唯一几何约束。",
        "当 h → 2r⁺ 时圆锥被压成极扁的巨盘，h → +∞ 时变成极细的高针，两端体积都趋于 +∞，因此 h = 4r 必为最小值。",
    ])
    return c


def gen_hw08_q04() -> SvgCanvas:
    c = SvgCanvas(
        1120, 620,
        "第 4 题　三类常见根式的三角换元与直角三角形回代图",
        "积分算完得到 t 的三角函数后，不必死背回代公式：按换元定义画一个直角三角形即可直读所有比值",
    )
    panels = [
        (36, "4(2) 型", "√(1 + x²) ：令 x = tan t", "x", "1", "√(1+x²)", "sin t = x / √(1+x²)", "cos t = 1 / √(1+x²)", BLUE, BLUE_SOFT),
        (392, "4(3) 型", "√(x² − 9) ：令 x = 3 sec t", "√(x²−9)", "3", "x", "tan t = √(x²−9) / 3", "cos t = 3 / x (x > 3)", RUST, RUST_SOFT),
        (748, "4(4) 型", "√(x² + a²) ：令 x = a tan t", "x", "a", "√(x²+a²)", "sin t = x / √(x²+a²)", "cos t = a / √(x²+a²)", OLIVE, OLIVE_SOFT),
    ]
    for px, badge, heading, opp, adj, hyp, f1, f2, col, bg_c in panels:
        c.card(px, 120, 336, 366, badge, "")
        c.text(px + 116, 159, heading.split("：")[0], size=22, weight="700", fill=INK)
        c.text(px + 20, 206, heading.split("：")[1], size=19, weight="700", fill=col)

        # Draw right triangle
        A = (px + 42, 358)
        B = (px + 258, 358)
        C_pt = (px + 258, 240)
        c.polygon([A, B, C_pt], fill=bg_c, fill_opacity=0.65, stroke=col, stroke_width=3.2)
        c.polyline([(B[0] - 18, B[1]), (B[0] - 18, B[1] - 18), (B[0], B[1] - 18)], stroke=col, stroke_width=2.2)
        # Angle t arc at A
        ang = math.atan2(B[1] - C_pt[1], B[0] - A[0])
        ra = 44
        c.raw(
            f'<path d="M {fmt(A[0] + ra)} {fmt(A[1])} A {ra} {ra} 0 0 0 '
            f'{fmt(A[0] + ra * math.cos(ang))} {fmt(A[1] - ra * math.sin(ang))}" '
            f'fill="none" stroke="{col}" stroke-width="2.6"/>'
        )
        c.text(A[0] + 54, A[1] - 10, "t", size=20, weight="700", fill=col)
        c.pill_label((A[0] + B[0]) / 2, B[1] + 28, adj, size=19, fill=INK, anchor="middle")
        c.pill_label(B[0] + 10, (B[1] + C_pt[1]) / 2 + 6, opp, size=18, fill=col, anchor="start")
        c.pill_label((A[0] + C_pt[0]) / 2 - 14, (A[1] + C_pt[1]) / 2 - 14, hyp, size=18, fill=INK, anchor="end")

        c.rect(px + 18, 398, 300, 74, fill=BG, stroke=BORDER, stroke_width=1.4, rx=10)
        c.text(px + 30, 428, f1, size=18, weight="600", fill=INK)
        c.text(px + 30, 458, f2, size=18, weight="600", fill=MUTED)

    c.footer_note(504, [
        "读图：先由换元式标出两条已知边，再用勾股定理补出第三边（恰是原积分里的根式），即可直接读出回代结果。",
        "特别提醒 4(3)：x = 3 sec t 在 x > 3 时取 t ∈ (0, π/2)（tan t > 0），若 x < −3 需注意根式取正带来的符号分支。",
    ])
    return c


# ============================================================================
# HOMEWORK 09 DIAGRAMS
# ============================================================================

def gen_hw09_q02_8() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 2(8)　对称区间上的镜像相加：eˣ/(1 + eˣ) 与 1/(1 + eˣ) 之和恒为 1",
        "非奇非偶的 g(x) 与左右翻转后的 g(−x) 面积相等，上下叠合后指数因子彻底抵消，只剩偶函数 sin⁴x",
    )
    c.card(36, 120, 1048, 404, "镜像", "g(x)（蓝）、镜像 g(−x)（红）与叠合曲线 sin⁴x（绿）的面积关系")
    pb = PlotBox(c, 110, 198, 934, 304, -math.pi / 2 - 0.12, math.pi / 2 + 0.12, -0.05, 1.15)
    pb.draw_grid(
        xticks=[-math.pi / 2, -math.pi / 4, 0, math.pi / 4, math.pi / 2],
        yticks=[0, 0.5, 1.0],
        xlabels={-math.pi / 2: "−π/2", -math.pi / 4: "−π/4", 0: "0", math.pi / 4: "π/4", math.pi / 2: "π/2"},
        ylabels={0.5: "0.5", 1.0: "1"},
    )
    g = lambda x: (math.exp(x) / (1 + math.exp(x))) * (math.sin(x) ** 4)
    gm = lambda x: (1.0 / (1 + math.exp(x))) * (math.sin(x) ** 4)
    s4 = lambda x: math.sin(x) ** 4
    assert abs((g(1.0) + gm(1.0)) - s4(1.0)) < 1e-12

    pb.shade_under(g, -math.pi / 2, math.pi / 2, fill=BLUE_SOFT, fill_opacity=0.65)
    pb.plot_curve(s4, -math.pi / 2, math.pi / 2, samples=260, stroke=OLIVE, stroke_width=3.6, dasharray="8 5")
    pb.plot_curve(g, -math.pi / 2, math.pi / 2, samples=260, stroke=BLUE, stroke_width=3.8)
    pb.plot_curve(gm, -math.pi / 2, math.pi / 2, samples=260, stroke=RUST, stroke_width=3.2)

    c.pill_label(*pb.pt(1.22, 0.92), "g(x) + g(−x) = sin⁴x", size=20, fill=OLIVE, anchor="end", bg=OLIVE_SOFT)
    c.pill_label(*pb.pt(1.12, 0.50), "g(x)（面积 = I）", size=19, fill=BLUE, anchor="end")
    c.pill_label(*pb.pt(-1.12, 0.50), "g(−x)（面积 = I）", size=19, fill=RUST, anchor="start")

    c.footer_note(542, [
        "读图：蓝色阴影面积 I 与红色镜像曲线下面积完全相等；每一点 x 处把红、蓝高度相加恰好顶到绿色虚线 sin⁴x。",
        "因此 2I = ∫ sin⁴x dx，把棘手的非初等原函数化成了标准 Wallis 积分，直接得 I = 3π/16。",
    ])
    return c


def gen_hw09_q02_12() -> SvgCanvas:
    c = SvgCanvas(
        1120, 650,
        "题 2(12)　被积函数 1/√|x² − 1| 在内部奇点 x = 1 处拆分反常积分",
        "x = 1 左右两侧绝对值去法相反，原函数分别为 arcsin x 与 ln(x + √(x² − 1))，但两段面积都有限",
    )
    c.card(36, 120, 1048, 396, "奇点", "在 [0, 2] 上拆成 [0, 1) 与 (1, 2] 两段瑕积分")
    pb = PlotBox(c, 106, 198, 636, 294, -0.08, 2.15, -0.1, 4.4)
    pb.draw_grid(
        xticks=[0, 0.5, 1.0, 1.5, 2.0],
        yticks=[1, 2, 3, 4],
        xlabels={0: "0", 0.5: "0.5", 1.0: "1 (奇点)", 1.5: "1.5", 2.0: "2"},
        ylabels={1: "1", 2: "2", 3: "3", 4: "4"},
    )
    fL = lambda x: 1.0 / math.sqrt(1 - x * x)
    fR = lambda x: 1.0 / math.sqrt(x * x - 1)
    assert abs(math.pi / 2 + math.log(2 + math.sqrt(3)) - 2.8877542) < 1e-4

    pb.shade_under(fL, 0.0, 0.975, fill=BLUE_SOFT, fill_opacity=0.72)
    pb.shade_under(fR, 1.026, 2.0, fill=RUST_SOFT, fill_opacity=0.72)
    c.line(pb.sx(1), pb.y, pb.sx(1), pb.y + pb.h, stroke=GOLD, stroke_width=2.6, dasharray="7 5")
    pb.plot_curve(fL, 0.0, 0.978, samples=220, stroke=BLUE, stroke_width=3.8)
    pb.plot_curve(fR, 1.024, 2.0, samples=220, stroke=RUST, stroke_width=3.8)

    c.pill_label(*pb.pt(0.45, 2.4), "左段：1/√(1−x²)", size=19, fill=BLUE, anchor="middle")
    c.pill_label(*pb.pt(0.45, 0.65), "面积 = π/2", size=19, fill=BLUE, anchor="middle", bg=CARD)
    c.pill_label(*pb.pt(1.58, 2.4), "右段：1/√(x²−1)", size=19, fill=RUST, anchor="middle")
    c.pill_label(*pb.pt(1.56, 0.36), "面积 = ln(2+√3)", size=18, fill=RUST, anchor="middle", bg=CARD)

    rx = 772
    c.rect(rx, 200, 288, 292, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "为何必须在 x = 1 切开？", size=21, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 286, "1. 0 ≤ x < 1：x²−1 < 0", size=18, weight="700", fill=BLUE)
    c.text(rx + 18, 314, "   原函数 arcsin x，c → 1⁻", size=18, weight="400", fill=INK)
    c.text(rx + 18, 356, "2. 1 < x ≤ 2：x²−1 > 0", size=18, weight="700", fill=RUST)
    c.text(rx + 18, 384, "   原函数 ln(x+√(x²−1))", size=18, weight="400", fill=INK)
    c.text(rx + 18, 426, "3. 两侧奇性 ~ |x−1|^(−1/2)", size=18, weight="700", fill=GOLD)
    c.text(rx + 18, 454, "   p = 1/2 < 1，故都收敛", size=18, weight="600", fill=OLIVE)

    c.footer_note(534, [
        "读图：虽然曲线在 x = 1 两侧冲向正无穷，但“尖刺”收得足够细，蓝、红两片无界区域的面积之和有限。",
        "绝不能跨过奇点直接套同一个原函数，必须先按绝对值符号拆成两段，再分别向 1⁻ 与 1⁺ 取单侧极限。",
    ])
    return c


def gen_hw09_q04() -> SvgCanvas:
    c = SvgCanvas(
        1120, 640,
        "题 4　周期函数在任意长度 T 区间上的积分平移拼合",
        "把 [a, a + T] 拆成 [a, T] 与 [T, a + T]（或 [a, 0] + [0, T] + [T, a + T]），右尾 [T, a + T] 平移 −T 正好补齐 [0, a]",
    )
    c.card(36, 120, 1048, 384, "周期", "滑动窗口 [a, a + T] 与标准周期 [0, T] 的等面积平移")
    pb = PlotBox(c, 104, 198, 944, 286, -0.25, 1.85, -0.2, 2.35)
    pb.draw_grid(
        xticks=[0, 0.38, 1.0, 1.38],
        yticks=[],
        xlabels={0: "0", 0.38: "a", 1.0: "T", 1.38: "a+T"},
        ylabels={},
        xlabel="x",
        ylabel="f(x)",
    )
    f = lambda x: 1.15 + 0.55 * math.sin(2 * math.pi * x) + 0.25 * math.cos(4 * math.pi * x)
    a_val = 0.38
    assert abs(f(a_val) - f(a_val + 1.0)) < 1e-12

    # Shade [0, a] in rust, [a, T] in blue, [T, a+T] in rust
    pb.shade_under(f, 0.0, a_val, fill=RUST_SOFT, fill_opacity=0.80)
    pb.shade_under(f, a_val, 1.0, fill=BLUE_SOFT, fill_opacity=0.72)
    pb.shade_under(f, 1.0, 1.0 + a_val, fill=RUST_SOFT, fill_opacity=0.80)
    pb.plot_curve(f, -0.22, 1.82, samples=320, stroke=BLUE, stroke_width=3.6)

    for xv in (0.0, a_val, 1.0, 1.0 + a_val):
        c.line(pb.sx(xv), pb.sy(0), pb.sx(xv), pb.sy(f(xv)), stroke=INK, stroke_width=1.8, dasharray="5 4")

    # Translation arc from [T, a+T] back to [0, a]
    p_from = pb.pt(1.0 + a_val / 2, 1.95)
    p_to = pb.pt(a_val / 2, 1.95)
    c.raw(
        f'<path d="M {fmt(p_from[0])} {fmt(p_from[1])} Q {fmt((p_from[0]+p_to[0])/2)} {fmt(pb.sy(2.42))} {fmt(p_to[0])} {fmt(p_to[1])}" '
        f'fill="none" stroke="{RUST}" stroke-width="2.8" stroke-dasharray="7 5" marker-end="url(#arr-rust)"/>'
    )
    c.pill_label(*pb.pt(0.70, 2.15), "x = t + T 向左平移 T，两块红区完全重合", size=19, fill=RUST, anchor="middle", bg=NOTE_BG)
    c.pill_label(*pb.pt(a_val / 2, 0.55), "Ⅰ（[0, a]）", size=19, fill=RUST, anchor="middle", bg=CARD)
    c.pill_label(*pb.pt((a_val + 1.0) / 2, 0.55), "公共段 [a, T]", size=19, fill=BLUE, anchor="middle", bg=CARD)
    c.pill_label(*pb.pt(1.0 + a_val / 2, 0.55), "Ⅱ（[T, a+T]）", size=19, fill=RUST, anchor="middle", bg=CARD)

    c.footer_note(522, [
        "读图：无论起点 a 在何处，按有向区间拆成 [a, 0]、[0, T] 与 [T, a+T] 三段；[a, 0] 扣掉红区 Ⅰ，[T, a+T] 补回红区 Ⅱ。",
        "两块红色区域一减一加正好完全抵消，所以积分值恒等于 ∫₀ᵀ f(x) dx，与起点 a 无关。",
    ])
    return c


def gen_hw09_q05() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 5　下凸函数积分不等式 ∫ₐᵇ f(x) dx ≥ f((a+b)/2)(b − a) 的对称配对几何",
        "对每对对称点 m ± t，弦中点值 [f(m+t)+f(m−t)]/2 都不低于 f(m)；逐对积分得曲边面积 ≥ 中点矩形面积",
    )
    c.card(36, 120, 1048, 404, "凸性", "下凸曲线与中点高度矩形 f(m)(b − a) 的面积比较")
    pb = PlotBox(c, 106, 198, 636, 304, 0.2, 5.8, 0.0, 4.4)
    pb.draw_grid(
        xticks=[0.8, 1.8, 3.0, 4.2, 5.2],
        yticks=[],
        xlabels={0.8: "a", 1.8: "m−t", 3.0: "m", 4.2: "m+t", 5.2: "b"},
        ylabels={},
        xlabel="x",
        ylabel="y",
    )
    a, b = 0.8, 5.2
    m = 3.0
    t = 1.2
    f = lambda x: 0.28 * (x - 2.2) ** 2 + 1.05
    fm = f(m)
    avg_t = 0.5 * (f(m - t) + f(m + t))
    assert avg_t > fm

    # Shade integral area under f on [a, b]
    pb.shade_under(f, a, b, fill=BLUE_SOFT, fill_opacity=0.62)
    # Draw midpoint rectangle of height f(m) on [a, b]
    c.rect(pb.sx(a), pb.sy(fm), pb.sx(b) - pb.sx(a), pb.sy(0) - pb.sy(fm), fill=GOLD_SOFT, fill_opacity=0.45, stroke=GOLD, stroke_width=2.4, stroke_dasharray="7 5")
    pb.plot_curve(f, 0.5, 5.5, samples=220, stroke=BLUE, stroke_width=3.8)

    # Chord between m-t and m+t
    c.line(*pb.pt(m - t, f(m - t)), *pb.pt(m + t, f(m + t)), stroke=RUST, stroke_width=2.8)
    c.line(pb.sx(m), pb.sy(0), pb.sx(m), pb.sy(avg_t), stroke=RUST, stroke_width=2.0, dasharray="5 4")
    c.dot(*pb.pt(m - t, f(m - t)), color=RUST, r=6)
    c.dot(*pb.pt(m + t, f(m + t)), color=RUST, r=6)
    c.dot(*pb.pt(m, avg_t), color=RUST, r=6)
    c.dot(*pb.pt(m, fm), color=GOLD, r=6.5)

    c.pill_label(*pb.pt(m + 0.14, avg_t + 0.35), "弦中点 [f(m−t)+f(m+t)]/2", size=18, fill=RUST, anchor="start", bg=RUST_SOFT)
    c.pill_label(*pb.pt(m - 0.14, fm - 0.35), "f(m)", size=19, fill=GOLD, anchor="end", bg=NOTE_BG)
    c.pill_label(*pb.pt(1.7, 0.55), "矩形面积 = f(m)(b−a)", size=19, fill=GOLD, anchor="middle", bg=CARD)

    rx = 772
    c.rect(rx, 200, 288, 302, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "为什么不必假设可导？", size=21, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 288, "• 只用凸性定义：", size=19, weight="700", fill=RUST)
    c.text(rx + 18, 318, "  f(m) ≤ [f(m−t)+f(m+t)]/2", size=18, weight="600", fill=INK)
    c.text(rx + 18, 362, "• 对 t ∈ [0, (b−a)/2] 积分：", size=19, weight="700", fill=BLUE)
    c.text(rx + 18, 392, "  m+t 扫右半 [m, b]", size=18, weight="400", fill=INK)
    c.text(rx + 18, 422, "  m−t 扫左半 [a, m]", size=18, weight="400", fill=INK)
    c.text(rx + 18, 464, "• 拼合即得整段积分下界", size=19, weight="700", fill=OLIVE)

    c.footer_note(542, [
        "读图：在图中红点（弦中点）不低于金点（曲线中点 f(m)）；把所有对称对 t ∈ [0, h] 叠起来就是整块蓝色面积 ≥ 金色矩形面积。",
        "注：若 f 可导，过中点的切线在曲线下方，该切线围成的梯形面积也恰好等于 f(m)(b−a)，给出同一几何直觉。",
    ])
    return c


def gen_hw09_q06() -> SvgCanvas:
    c = SvgCanvas(
        1120, 660,
        "题 6　单调增函数积分不等式 ∫ₐᵇ (x − m) f(x) dx ≥ 0 的对折配对图",
        "关于中点 m = (a+b)/2 对折后，右侧权重 +(x−m) 乘较大的 f(x)，左侧权重 −(x−m) 乘较小的 f(2m−x)",
    )
    c.card(36, 120, 1048, 404, "对折", "把左半段 [a, m] 折到右半段 [m, b]，合并为正权重 × 非负高度差")
    pb = PlotBox(c, 106, 198, 636, 304, 0.2, 5.8, 0.0, 4.4)
    pb.draw_grid(
        xticks=[0.8, 1.8, 3.0, 4.2, 5.2],
        yticks=[],
        xlabels={0.8: "a", 1.8: "2m−x", 3.0: "m", 4.2: "x", 5.2: "b"},
        ylabels={},
        xlabel="x",
        ylabel="f(x)",
    )
    a, b, m = 0.8, 5.2, 3.0
    x_pt = 4.2
    xm_pt = 2 * m - x_pt
    f = lambda x: 0.65 + 0.35 * (x - 0.5) + 0.09 * (x - 0.5) ** 2
    assert f(x_pt) > f(xm_pt)

    # Shade negative-weight side [a, m] lightly rust, positive-weight side [m, b] lightly blue
    pb.shade_under(f, a, m, fill=RUST_SOFT, fill_opacity=0.55)
    pb.shade_under(f, m, b, fill=BLUE_SOFT, fill_opacity=0.60)
    c.line(pb.sx(m), pb.y, pb.sx(m), pb.y + pb.h, stroke=GOLD, stroke_width=2.6, dasharray="7 5")
    pb.plot_curve(f, 0.6, 5.4, samples=220, stroke=BLUE, stroke_width=3.8)

    # Mark symmetric pair 2m-x and x
    c.line(pb.sx(xm_pt), pb.sy(0), pb.sx(xm_pt), pb.sy(f(xm_pt)), stroke=RUST, stroke_width=2.6)
    c.line(pb.sx(x_pt), pb.sy(0), pb.sx(x_pt), pb.sy(f(x_pt)), stroke=OLIVE, stroke_width=2.6)
    # Horizontal reference from f(2m-x) across to x to show f(x) - f(2m-x)
    c.line(*pb.pt(xm_pt, f(xm_pt)), *pb.pt(x_pt, f(xm_pt)), stroke=MUTED, stroke_width=2.0, dasharray="6 4")
    # Vertical bracket of height f(x) - f(2m-x)
    c.line(*pb.pt(x_pt, f(xm_pt)), *pb.pt(x_pt, f(x_pt)), stroke=OLIVE, stroke_width=5.2)

    c.dot(*pb.pt(xm_pt, f(xm_pt)), color=RUST, r=6)
    c.dot(*pb.pt(x_pt, f(x_pt)), color=OLIVE, r=6.5)

    c.pill_label(*pb.pt(1.9, 3.65), "左半：权重 x−m < 0", size=19, fill=RUST, anchor="middle", bg=RUST_SOFT)
    c.pill_label(*pb.pt(4.1, 3.65), "右半：权重 x−m > 0", size=19, fill=BLUE, anchor="middle", bg=BLUE_SOFT)
    c.pill_label(*pb.pt(4.35, 0.5 * (f(xm_pt) + f(x_pt))), "f(x)−f(2m−x) ≥ 0", size=18, fill=OLIVE, anchor="start", bg=OLIVE_SOFT)

    rx = 772
    c.rect(rx, 200, 288, 302, fill=BG, stroke=BORDER, stroke_width=1.6, rx=12)
    c.text(rx + 18, 236, "为何不能直接估符号？", size=21, weight="700", fill=INK)
    c.line(rx + 14, 250, rx + 274, 250, stroke=DIVIDER, stroke_width=1.5)
    c.text(rx + 18, 286, "• 移项目标：", size=19, weight="700", fill=BLUE)
    c.text(rx + 18, 314, "  ∫ₐᵇ (x − m) f(x) dx ≥ 0", size=18, weight="600", fill=INK)
    c.text(rx + 18, 356, "• x − m 在 m 两侧异号", size=19, weight="700", fill=RUST)
    c.text(rx + 18, 384, "  无法逐点判正负", size=18, weight="400", fill=MUTED)
    c.text(rx + 18, 418, "• 左半换元 x = 2m − t 后：", size=18.5, weight="700", fill=OLIVE)
    c.text(rx + 18, 448, "  ∫[m,b] (x−m)[f(x)−f(2m−x)] dx", size=16.5, weight="700", fill=OLIVE)
    c.text(rx + 18, 478, "  两因子均 ≥ 0 ⇒ 积分 ≥ 0", size=18, weight="600", fill=INK)

    c.footer_note(542, [
        "读图：把 [a, b] 看成支点在正中 m 的杠杆，右侧的柱子更高（f(x) ≥ f(2m−x)），因而右侧正力矩总压过左侧负力矩。",
        "这就是“在 m 处切开 + 作对称代换 x = 2m − t 把左右成对相消”的完整思考来源。",
    ])
    return c


# ============================================================================
# REGISTRY & VERIFICATION
# ============================================================================

GENERATORS: dict[str, Callable[[], SvgCanvas]] = {
    "hw01-q02-reflection-inf-sup.svg": gen_hw01_q02,
    "hw01-q05-iteration-curves.svg": gen_hw01_q05,
    "hw01-q06-bijection-grid.svg": gen_hw01_q06,
    "hw01-q09-arctan-grid.svg": gen_hw01_q09,
    "hw01-q10-bijection-nonmonotone.svg": gen_hw01_q10,
    "hw02-q03-e-bounds-euler-gamma.svg": gen_hw02_q03,
    "hw02-q04-sin-cobweb.svg": gen_hw02_q04,
    "hw03-q01-sqrt-cobweb.svg": gen_hw03_q01,
    "hw03-q04-sin-n-bands.svg": gen_hw03_q04,
    "hw03-q08-oblique-asymptote.svg": gen_hw03_q08,
    "hw03-q09-monotone-onesided-limits.svg": gen_hw03_q09,
    "hw04-q02-rational-asymptotes.svg": gen_hw04_q02,
    "hw04-q06-exp-jump.svg": gen_hw04_q06,
    "hw04-q09-cubic-root.svg": gen_hw04_q09,
    "hw05-q02-common-tangent.svg": gen_hw05_q02,
    "hw05-q05-cardioid-tangent.svg": gen_hw05_q05,
    "hw05-q07-tangent-triangle-max.svg": gen_hw05_q07,
    "hw05-q09-lighthouse-rate.svg": gen_hw05_q09,
    "hw06-q05-rolle-root-bound.svg": gen_hw06_q05,
    "hw06-q08-darboux-no-jump.svg": gen_hw06_q08,
    "hw06-q09-lagrange-theta.svg": gen_hw06_q09,
    "hw07-q09-convex-chord-tangent.svg": gen_hw07_q09,
    "hw07-q10-5-convex-ineq.svg": gen_hw07_q10_5,
    "hw07-q11-rational-curve.svg": gen_hw07_q11,
    "hw07-q13-parabola-shortest-dist.svg": gen_hw07_q13,
    "hw07-q15-nonlinear-slope.svg": gen_hw07_q15,
    "hw08-r06-parabola-focal-tangents.svg": gen_hw08_r06,
    "hw08-r21-2-oscillating-max.svg": gen_hw08_r21_2,
    "hw08-r22-2-trig-extrema.svg": gen_hw08_r22_2,
    "hw08-r26-cone-sphere-section.svg": gen_hw08_r26,
    "hw08-q04-trig-subst-triangles.svg": gen_hw08_q04,
    "hw09-q02-8-mirror-symmetry.svg": gen_hw09_q02_8,
    "hw09-q02-12-singularity-split.svg": gen_hw09_q02_12,
    "hw09-q04-periodic-integral.svg": gen_hw09_q04,
    "hw09-q05-convex-midpoint-area.svg": gen_hw09_q05,
    "hw09-q06-monotone-folding.svg": gen_hw09_q06,
}


def validate_svg(path: Path, svg_text: str) -> list[str]:
    warnings: list[str] = []
    root = ET.fromstring(svg_text)
    vb = root.attrib.get("viewBox", "")
    parts = [float(p) for p in vb.split()]
    if len(parts) != 4:
        raise ValueError(f"{path.name}: invalid viewBox {vb}")
    _, _, vw, vh = parts
    ns = "{http://www.w3.org/2000/svg}"
    for elem in root.iter(f"{ns}text"):
        txt = "".join(elem.itertext()).strip()
        if not txt:
            continue
        x = float(elem.attrib["x"])
        y = float(elem.attrib["y"])
        fs = float(elem.attrib.get("font-size", "20"))
        anchor = elem.attrib.get("text-anchor", "start")
        tw = estimate_text_width(txt, fs)
        if anchor == "middle":
            x0, x1 = x - tw / 2, x + tw / 2
        elif anchor == "end":
            x0, x1 = x - tw, x
        else:
            x0, x1 = x, x + tw
        if x0 < 8 or x1 > vw - 8 or y - fs < 4 or y > vh - 4:
            warnings.append(f"{path.name}: text near/outside bounds ({x0:.0f}..{x1:.0f}, y={y:.0f}): {txt!r}")
    return warnings


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    all_warnings: list[str] = []
    for filename, fn in GENERATORS.items():
        canvas = fn()
        svg_text = canvas.render()
        out_path = OUT_DIR / filename
        out_path.write_text(svg_text, encoding="utf-8", newline="\n")
        all_warnings.extend(validate_svg(out_path, svg_text))
    print(f"Generated {len(GENERATORS)} SVGs in {OUT_DIR}")
    if all_warnings:
        print(f"Bounds warnings ({len(all_warnings)}):")
        for w in all_warnings:
            print("  -", w)
    else:
        print("All text bounds and XML checks passed cleanly.")


if __name__ == "__main__":
    main()
