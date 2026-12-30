"""Reusable editorial SVG primitives and exact 2D mathematical plotting engine.

Designed to match the LovisMind warm-paper editorial palette used in the
linear algebra and discrete mathematics diagram series, with large mobile-
readable typography, haloed labels, and automatic clipping.
"""

from __future__ import annotations

import html
import math
import sys
from pathlib import Path
from typing import Callable, Iterable, Sequence

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import svg_math_text as smt

FONT_SANS = (
    "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', "
    "'Segoe UI', Helvetica, Arial, sans-serif"
)
FONT_MATH = (
    "'Cambria Math', 'STIX Two Text', 'Times New Roman', "
    "Georgia, 'Microsoft YaHei', serif"
)

# Warm editorial palette matching math-la1 / math-la3 / math-dm
C = {
    "bg": "#fbf9f5",
    "card": "#fffdf9",
    "border": "#d8d0c1",
    "divider": "#e7e1d6",
    "ink": "#1b2b45",
    "muted": "#57534c",
    "tick": "#746e64",
    "grid": "#ebe5da",
    # Accents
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


def estimate_text_width(text: str, font_size: float) -> float:
    if smt.has_rich_math(text, slash_fractions=False):
        return smt.rich_width(text, font_size, bold=True, slash_fractions=False, font_family=FONT_SANS)
    w = 0.0
    for ch in text:
        code = ord(ch)
        if code > 0x2E80:
            w += 1.0
        elif ch in "ilI1.,;:!|()[]' ":
            w += 0.34
        elif ch in "MW@#%&":
            w += 0.85
        elif ch.isupper():
            w += 0.66
        else:
            w += 0.56
    return w * font_size


class SvgCanvas:
    def __init__(self, width: int = 1120, height: int = 860) -> None:
        self.width = width
        self.height = height
        self.defs: list[str] = []
        self.body: list[str] = []
        self._clip_counter = 0
        self.rect(0, 0, width, height, fill=C["bg"], stroke="none")

    def add_clip(self, x: float, y: float, w: float, h: float, rx: float = 0) -> str:
        self._clip_counter += 1
        cid = f"clip{self._clip_counter}"
        self.defs.append(
            f'<clipPath id="{cid}"><rect x="{fmt(x)}" y="{fmt(y)}" '
            f'width="{fmt(w)}" height="{fmt(h)}" rx="{fmt(rx)}"/></clipPath>'
        )
        return cid

    def rect(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        *,
        rx: float = 0,
        fill: str = "none",
        stroke: str = "none",
        stroke_width: float = 1.5,
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        attrs = [
            f'x="{fmt(x)}"',
            f'y="{fmt(y)}"',
            f'width="{fmt(w)}"',
            f'height="{fmt(h)}"',
        ]
        if rx:
            attrs.append(f'rx="{fmt(rx)}"')
        attrs.append(f'fill="{fill}"')
        if stroke != "none":
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<rect {' '.join(attrs)}/>")

    def line(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        *,
        stroke: str = C["ink"],
        stroke_width: float = 2.0,
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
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
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<line {' '.join(attrs)}/>")

    def arrow(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        *,
        color: str = C["ink"],
        stroke_width: float = 2.6,
        head_len: float = 11.0,
        head_w: float = 4.6,
        dash: str | None = None,
        clip: str | None = None,
    ) -> None:
        dx, dy = x2 - x1, y2 - y1
        dist = math.hypot(dx, dy)
        if dist < 1e-6:
            return
        ux, uy = dx / dist, dy / dist
        sx, sy = x2 - ux * (head_len * 0.8), y2 - uy * (head_len * 0.8)
        self.line(x1, y1, sx, sy, stroke=color, stroke_width=stroke_width, dash=dash, clip=clip)
        bx, by = x2 - ux * head_len, y2 - uy * head_len
        px, py = -uy * head_w, ux * head_w
        pts = f"{fmt(x2)},{fmt(y2)} {fmt(bx + px)},{fmt(by + py)} {fmt(bx - px)},{fmt(by - py)}"
        c_attr = f' clip-path="url(#{clip})"' if clip else ""
        self.body.append(f'<polygon points="{pts}" fill="{color}"{c_attr}/>')

    def circle(
        self,
        cx: float,
        cy: float,
        r: float,
        *,
        fill: str = C["card"],
        stroke: str = C["ink"],
        stroke_width: float = 2.4,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        attrs = [
            f'cx="{fmt(cx)}"',
            f'cy="{fmt(cy)}"',
            f'r="{fmt(r)}"',
            f'fill="{fill}"',
        ]
        if stroke != "none":
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<circle {' '.join(attrs)}/>")

    def ellipse(
        self,
        cx: float,
        cy: float,
        rx: float,
        ry: float,
        *,
        fill: str = "none",
        stroke: str = C["ink"],
        stroke_width: float = 2.0,
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        attrs = [
            f'cx="{fmt(cx)}"',
            f'cy="{fmt(cy)}"',
            f'rx="{fmt(rx)}"',
            f'ry="{fmt(ry)}"',
            f'fill="{fill}"',
        ]
        if stroke != "none":
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<ellipse {' '.join(attrs)}/>")

    def path(
        self,
        d: str,
        *,
        fill: str = "none",
        stroke: str = C["ink"],
        stroke_width: float = 2.6,
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        attrs = [
            f'd="{d}"',
            f'fill="{fill}"',
        ]
        if stroke != "none":
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
            attrs.append('stroke-linecap="round"')
            attrs.append('stroke-linejoin="round"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<path {' '.join(attrs)}/>")

    def polygon(
        self,
        pts: Sequence[tuple[float, float]],
        *,
        fill: str = "none",
        stroke: str = "none",
        stroke_width: float = 1.8,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        pstr = " ".join(f"{fmt(x)},{fmt(y)}" for x, y in pts)
        attrs = [f'points="{pstr}"', f'fill="{fill}"']
        if stroke != "none":
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
            attrs.append('stroke-linejoin="round"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<polygon {' '.join(attrs)}/>")

    def polyline(
        self,
        pts: Sequence[tuple[float, float]],
        *,
        stroke: str = C["teal"],
        stroke_width: float = 3.0,
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        if len(pts) < 2:
            return
        d = "M " + " L ".join(f"{fmt(x)} {fmt(y)}" for x, y in pts)
        self.path(d, fill="none", stroke=stroke, stroke_width=stroke_width, dash=dash, opacity=opacity, clip=clip)

    def text(
        self,
        x: float,
        y: float,
        content: str,
        *,
        size: float = 22,
        fill: str = C["ink"],
        weight: str = "400",
        anchor: str = "start",
        math_font: bool = False,
        italic: bool = False,
        halo: str | None = None,
        halo_width: float = 4.5,
        max_width: float | None = None,
    ) -> None:
        actual_size = size
        if max_width is not None:
            est = estimate_text_width(content, size)
            if est > max_width and est > 0:
                actual_size = max(16.0, size * (max_width / est))
        ff = FONT_MATH if math_font else FONT_SANS
        if smt.has_rich_math(content, slash_fractions=False):
            self.body.append(
                smt.render_math_text(
                    content,
                    x=x,
                    y=y,
                    size=actual_size,
                    fill=fill,
                    weight=weight,
                    anchor=anchor,
                    font_family=ff,
                    italic=italic,
                    halo=halo,
                    halo_width=halo_width,
                    slash_fractions=False,
                )
            )
            return
        attrs = [
            f'x="{fmt(x)}"',
            f'y="{fmt(y)}"',
            f'font-size="{fmt(actual_size)}"',
            f'fill="{fill}"',
            f'font-weight="{weight}"',
            f'text-anchor="{anchor}"',
            f'font-family="{ff}"',
        ]
        if italic:
            attrs.append('font-style="italic"')
        if halo:
            attrs.append('paint-order="stroke"')
            attrs.append(f'stroke="{halo}"')
            attrs.append(f'stroke-width="{fmt(halo_width)}"')
            attrs.append('stroke-linejoin="round"')
        self.body.append(f"<text {' '.join(attrs)}>{esc(content)}</text>")

    def badge(
        self,
        x: float,
        y: float,
        label: str,
        *,
        bg: str = C["teal_bg"],
        fg: str = C["teal"],
        bd: str = C["teal_bd"],
        size: float = 20,
        pad_x: float = 16,
        height: float = 34,
        anchor: str = "start",
    ) -> float:
        if smt.has_rich_math(label, slash_fractions=False):
            height = max(height, 50)
        w = max(height, estimate_text_width(label, size) + 2 * pad_x)
        bx = x if anchor == "start" else (x - w / 2 if anchor == "middle" else x - w)
        self.rect(bx, y, w, height, rx=height / 2, fill=bg, stroke=bd, stroke_width=1.4)
        self.text(
            bx + w / 2,
            y + height * 0.72,
            label,
            size=size,
            fill=fg,
            weight="700",
            anchor="middle",
        )
        return w

    def header(self, tag: str, title: str, subtitle: str, tag_color: str = "teal") -> float:
        bg = C[f"{tag_color}_bg"]
        fg = C[tag_color]
        bd = C[f"{tag_color}_bd"]
        self.badge(36, 26, tag, bg=bg, fg=fg, bd=bd, size=20, height=34)
        self.text(36, 102, title, size=34, fill=C["ink"], weight="700", max_width=1048)
        self.text(36, 138, subtitle, size=22, fill=C["muted"], max_width=1048)
        self.line(36, 156, self.width - 36, 156, stroke=C["border"], stroke_width=1.5)
        return 172.0

    def card(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        title: str,
        *,
        title_color: str = C["teal"],
        num: str | None = None,
    ) -> tuple[float, float, float, float]:
        self.rect(x, y, w, h, rx=16, fill=C["card"], stroke=C["border"], stroke_width=1.6)
        tx = x + 22
        if num:
            self.rect(x + 18, y + 14, 34, 30, rx=15, fill=C["gold_bg"], stroke="none")
            self.text(x + 35, y + 36, num, size=20, fill=C["gold"], weight="700", anchor="middle")
            tx = x + 62
        self.text(tx, y + 38, title, size=24, fill=title_color, weight="700", max_width=w - (tx - x) - 18)
        self.line(x + 18, y + 52, x + w - 18, y + 52, stroke=C["divider"], stroke_width=1.4)
        return (x + 18, y + 64, w - 36, h - 78)

    def footer_notes(self, y: float, bullets: Sequence[str], *, accent: str = C["teal"]) -> float:
        rich = any(smt.has_rich_math(f"• {b}", slash_fractions=False) for b in bullets)
        line_h = 42 if rich else 34
        box_h = 54 + len(bullets) * line_h + 14
        self.rect(36, y, self.width - 72, box_h, rx=16, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.6)
        self.rect(52, y + 16, 7, box_h - 32, rx=3.5, fill=accent, stroke="none")
        self.text(74, y + 42, "读图要点", size=24, fill=accent, weight="700")
        for i, b in enumerate(bullets):
            self.text(
                74,
                y + 78 + i * line_h,
                f"• {b}",
                size=21,
                fill=C["ink"],
                max_width=self.width - 130,
            )
        return y + box_h

    def render(self) -> str:
        defs_str = f"<defs>{''.join(self.defs)}</defs>" if self.defs else ""
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'viewBox="0 0 {self.width} {self.height}" '
            f'width="{self.width}" height="{self.height}" '
            f'role="img" lang="zh-CN">'
            f"{defs_str}{''.join(self.body)}</svg>"
        )


class Plot2D:
    """Exact 2D Cartesian coordinate frame inside an SvgCanvas."""

    def __init__(
        self,
        svg: SvgCanvas,
        x: float,
        y: float,
        w: float,
        h: float,
        xmin: float,
        xmax: float,
        ymin: float,
        ymax: float,
        *,
        xlabel: str = "x",
        ylabel: str = "y",
        xticks: Sequence[tuple[float, str]] | None = None,
        yticks: Sequence[tuple[float, str]] | None = None,
        show_grid: bool = True,
        show_origin: bool = True,
        bg: str = C["card"],
    ) -> None:
        self.svg = svg
        self.x, self.y, self.w, self.h = x, y, w, h
        self.xmin, self.xmax = xmin, xmax
        self.ymin, self.ymax = ymin, ymax
        self.clip = svg.add_clip(x + 1, y + 1, w - 2, h - 2, rx=6)
        svg.rect(x, y, w, h, rx=8, fill=bg, stroke=C["divider"], stroke_width=1.2)

        # Gridlines
        if show_grid:
            if xticks:
                for xv, _ in xticks:
                    if xmin < xv < xmax:
                        px = self.sx(xv)
                        svg.line(px, y + 2, px, y + h - 2, stroke=C["grid"], stroke_width=1.0)
            if yticks:
                for yv, _ in yticks:
                    if ymin < yv < ymax:
                        py = self.sy(yv)
                        svg.line(x + 2, py, x + w - 2, py, stroke=C["grid"], stroke_width=1.0)

        # Axes positions (clamped inside box if 0 is outside)
        ax_y = self.sy(0.0) if ymin <= 0.0 <= ymax else (y + h - 28)
        ax_x = self.sx(0.0) if xmin <= 0.0 <= xmax else (x + 50)
        self.ax_x, self.ax_y = ax_x, ax_y

        svg.arrow(x + 6, ax_y, x + w - 6, ax_y, color=C["muted"], stroke_width=1.9, head_len=9, head_w=3.8)
        svg.arrow(ax_x, y + h - 6, ax_x, y + 6, color=C["muted"], stroke_width=1.9, head_len=9, head_w=3.8)

        # Axis labels (placed cleanly away from ticks)
        if xlabel:
            svg.text(
                x + w - 8,
                ax_y - 10 if ax_y > y + 36 else ax_y + 24,
                xlabel,
                size=20,
                fill=C["ink"],
                weight="700",
                anchor="end",
                italic=True,
                halo=bg,
            )
        if ylabel:
            svg.text(
                ax_x + 12 if ax_x < x + w - 58 else ax_x - 12,
                y + 22,
                ylabel,
                size=20,
                fill=C["ink"],
                weight="700",
                anchor="start" if ax_x < x + w - 58 else "end",
                italic=True,
                halo=bg,
            )

        if show_origin and xmin <= 0 <= xmax and ymin <= 0 <= ymax:
            svg.text(ax_x - 8, ax_y + 21, "O", size=18, fill=C["tick"], anchor="end", italic=True, halo=bg)

        # Ticks
        if xticks:
            for xv, lbl in xticks:
                if abs(xv) < 1e-9 and show_origin and xmin <= 0 <= xmax and ymin <= 0 <= ymax:
                    continue
                px = self.sx(xv)
                if x + 10 <= px <= x + w - 10:
                    svg.line(px, ax_y - 4, px, ax_y + 4, stroke=C["muted"], stroke_width=1.5)
                    ty = ax_y + 21 if ax_y < y + h - 22 else ax_y - 10
                    svg.text(px, ty, lbl, size=18, fill=C["tick"], anchor="middle", halo=bg)
        if yticks:
            for yv, lbl in yticks:
                if abs(yv) < 1e-9 and show_origin and xmin <= 0 <= xmax and ymin <= 0 <= ymax:
                    continue
                py = self.sy(yv)
                if y + 28 <= py <= y + h - 10:
                    svg.line(ax_x - 4, py, ax_x + 4, py, stroke=C["muted"], stroke_width=1.5)
                    tx = ax_x - 8 if ax_x > x + 42 else ax_x + 10
                    anc = "end" if ax_x > x + 42 else "start"
                    svg.text(tx, py + 6, lbl, size=18, fill=C["tick"], anchor=anc, halo=bg)

    def sx(self, xv: float) -> float:
        return self.x + (xv - self.xmin) / (self.xmax - self.xmin) * self.w

    def sy(self, yv: float) -> float:
        return self.y + self.h - (yv - self.ymin) / (self.ymax - self.ymin) * self.h

    def pt(self, xv: float, yv: float) -> tuple[float, float]:
        return (self.sx(xv), self.sy(yv))

    def curve(
        self,
        fn: Callable[[float], float | None],
        x0: float | None = None,
        x1: float | None = None,
        *,
        samples: int = 240,
        color: str = C["teal"],
        stroke_width: float = 3.0,
        dash: str | None = None,
        opacity: float | None = None,
        y_jump_break: float | None = None,
    ) -> None:
        a = self.xmin if x0 is None else x0
        b = self.xmax if x1 is None else x1
        span_y = self.ymax - self.ymin
        seg: list[tuple[float, float]] = []
        prev_y: float | None = None
        for i in range(samples + 1):
            xv = a + (b - a) * i / samples
            try:
                yv = fn(xv)
            except Exception:
                yv = None
            if yv is None or not math.isfinite(yv) or abs(yv - (self.ymin + self.ymax) / 2) > span_y * 4:
                if len(seg) >= 2:
                    self.svg.polyline(seg, stroke=color, stroke_width=stroke_width, dash=dash, opacity=opacity, clip=self.clip)
                seg = []
                prev_y = None
                continue
            if y_jump_break is not None and prev_y is not None and abs(yv - prev_y) > y_jump_break:
                if len(seg) >= 2:
                    self.svg.polyline(seg, stroke=color, stroke_width=stroke_width, dash=dash, opacity=opacity, clip=self.clip)
                seg = []
            seg.append(self.pt(xv, yv))
            prev_y = yv
        if len(seg) >= 2:
            self.svg.polyline(seg, stroke=color, stroke_width=stroke_width, dash=dash, opacity=opacity, clip=self.clip)

    def parametric(
        self,
        fx: Callable[[float], float],
        fy: Callable[[float], float],
        t0: float,
        t1: float,
        *,
        samples: int = 260,
        color: str = C["teal"],
        stroke_width: float = 3.0,
        dash: str | None = None,
        opacity: float | None = None,
    ) -> None:
        pts: list[tuple[float, float]] = []
        for i in range(samples + 1):
            t = t0 + (t1 - t0) * i / samples
            pts.append(self.pt(fx(t), fy(t)))
        self.svg.polyline(pts, stroke=color, stroke_width=stroke_width, dash=dash, opacity=opacity, clip=self.clip)

    def shade_between(
        self,
        fn_top: Callable[[float], float],
        fn_bot: Callable[[float], float],
        x0: float,
        x1: float,
        *,
        samples: int = 120,
        fill: str = C["teal_bg"],
        opacity: float = 0.65,
    ) -> None:
        top_pts = [self.pt(x0 + (x1 - x0) * i / samples, fn_top(x0 + (x1 - x0) * i / samples)) for i in range(samples + 1)]
        bot_pts = [self.pt(x0 + (x1 - x0) * i / samples, fn_bot(x0 + (x1 - x0) * i / samples)) for i in range(samples, -1, -1)]
        self.svg.polygon(top_pts + bot_pts, fill=fill, stroke="none", opacity=opacity, clip=self.clip)

    def dot(
        self,
        xv: float,
        yv: float,
        *,
        r: float = 5.2,
        fill: str = C["rust"],
        stroke: str = C["card"],
        stroke_width: float = 2.0,
        hollow: bool = False,
    ) -> None:
        px, py = self.pt(xv, yv)
        if hollow:
            self.svg.circle(px, py, r, fill=C["card"], stroke=fill, stroke_width=2.6, clip=self.clip)
        else:
            self.svg.circle(px, py, r, fill=fill, stroke=stroke, stroke_width=stroke_width, clip=self.clip)

    def vline(self, xv: float, y0: float | None = None, y1: float | None = None, *, color: str = C["rust"], width: float = 1.8, dash: str | None = "6,4") -> None:
        a = self.ymin if y0 is None else y0
        b = self.ymax if y1 is None else y1
        self.svg.line(self.sx(xv), self.sy(a), self.sx(xv), self.sy(b), stroke=color, stroke_width=width, dash=dash, clip=self.clip)

    def hline(self, yv: float, x0: float | None = None, x1: float | None = None, *, color: str = C["rust"], width: float = 1.8, dash: str | None = "6,4") -> None:
        a = self.xmin if x0 is None else x0
        b = self.xmax if x1 is None else x1
        self.svg.line(self.sx(a), self.sy(yv), self.sx(b), self.sy(yv), stroke=color, stroke_width=width, dash=dash, clip=self.clip)

    def label(
        self,
        xv: float,
        yv: float,
        text: str,
        *,
        dx: float = 0,
        dy: float = 0,
        size: float = 20,
        fill: str = C["ink"],
        weight: str = "700",
        anchor: str = "start",
        italic: bool = False,
        halo: str = C["card"],
    ) -> None:
        px, py = self.pt(xv, yv)
        self.svg.text(
            px + dx,
            py + dy,
            text,
            size=size,
            fill=fill,
            weight=weight,
            anchor=anchor,
            italic=italic,
            halo=halo,
        )

    def cobweb(
        self,
        g: Callable[[float], float],
        x0: float,
        steps: int,
        *,
        color: str = C["rust"],
        width: float = 2.2,
    ) -> list[float]:
        vals = [x0]
        x = x0
        px, py = self.pt(x, 0)
        y_first = g(x)
        # First vertical segment from (x0, 0) to (x0, g(x0))
        self.svg.line(px, py, self.sx(x), self.sy(y_first), stroke=color, stroke_width=width, dash="5,3", clip=self.clip)
        self.dot(x, 0, r=4.8, fill=color)
        for _ in range(steps):
            y = g(x)
            vals.append(y)
            # Horizontal to (y, y)
            self.svg.line(self.sx(x), self.sy(y), self.sx(y), self.sy(y), stroke=color, stroke_width=width, clip=self.clip)
            y_next = g(y)
            # Vertical to (y, g(y))
            self.svg.line(self.sx(y), self.sy(y), self.sx(y), self.sy(y_next), stroke=color, stroke_width=width, clip=self.clip)
            x = y
        return vals
