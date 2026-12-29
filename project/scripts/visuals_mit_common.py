#!/usr/bin/env python3
"""Shared SVG editorial primitives for MIT course static teaching diagrams (62–72).

Follows the LovisMind warm-paper editorial palette and new-spec typography rules:
- Standard canvas width 1120px, warm paper background #fbf9f5
- Body / annotation font floor >= 18px, scripts >= 14px
- Rich math via project/scripts/svg_math_text.py (horizontal fraction bars,
  proper superscripts/subscripts, vinculum radicals)
- Full bilingual support (zh-CN / en) with identical geometry and verified values
"""

from __future__ import annotations

import html
import math
import sys
from pathlib import Path
from typing import Sequence

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import svg_math_text as smt  # noqa: E402

FONT_SANS_ZH = (
    "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', "
    "'Segoe UI', Helvetica, Arial, sans-serif"
)
FONT_SANS_EN = (
    "'Segoe UI', 'Helvetica Neue', Helvetica, Arial, "
    "'Microsoft YaHei', sans-serif"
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
    "tick": "#6a645a",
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
    "slate": "#274c77",
    "slate_bg": "#e4eaf2",
    "slate_bd": "#c9d5e6",
    "sand": "#faf4e9",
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


def estimate_width(text: str, font_size: float, *, bold: bool = False, font_family: str = FONT_SANS_ZH) -> float:
    return smt.rich_width(
        text,
        font_size,
        bold=bold,
        slash_fractions=True,
        font_family=font_family,
    )


class MitCanvas:
    """Editorial warm-paper SVG builder enforcing LovisMind new-spec standards."""

    def __init__(self, width: int = 1120, height: int = 780, *, lang: str = "zh") -> None:
        self.width = width
        self.height = height
        self.lang = lang
        self.font_sans = FONT_SANS_ZH if lang == "zh" else FONT_SANS_EN
        self.defs: list[str] = []
        self.body: list[str] = []
        self._clip_counter = 0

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
        head_len: float = 11.5,
        head_w: float = 4.8,
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        dx, dy = x2 - x1, y2 - y1
        dist = math.hypot(dx, dy)
        if dist < 1e-6:
            return
        ux, uy = dx / dist, dy / dist
        sx, sy = x2 - ux * (head_len * 0.78), y2 - uy * (head_len * 0.78)
        self.line(x1, y1, sx, sy, stroke=color, stroke_width=stroke_width, dash=dash, opacity=opacity, clip=clip)
        bx, by = x2 - ux * head_len, y2 - uy * head_len
        px, py = -uy * head_w, ux * head_w
        pts = f"{fmt(x2)},{fmt(y2)} {fmt(bx + px)},{fmt(by + py)} {fmt(bx - px)},{fmt(by - py)}"
        extra = ""
        if opacity is not None:
            extra += f' opacity="{fmt(opacity)}"'
        if clip:
            extra += f' clip-path="url(#{clip})"'
        self.body.append(f'<polygon points="{pts}" fill="{color}"{extra}/>')

    def curved_arrow(
        self,
        x1: float,
        y1: float,
        cx: float,
        cy: float,
        x2: float,
        y2: float,
        *,
        color: str = C["ink"],
        stroke_width: float = 2.6,
        head_len: float = 11.5,
        head_w: float = 4.8,
        dash: str | None = None,
    ) -> None:
        d = f"M {fmt(x1)} {fmt(y1)} Q {fmt(cx)} {fmt(cy)} {fmt(x2)} {fmt(y2)}"
        self.path(d, fill="none", stroke=color, stroke_width=stroke_width, dash=dash)
        dx, dy = x2 - cx, y2 - cy
        dist = math.hypot(dx, dy)
        if dist < 1e-6:
            return
        ux, uy = dx / dist, dy / dist
        bx, by = x2 - ux * head_len, y2 - uy * head_len
        px, py = -uy * head_w, ux * head_w
        pts = f"{fmt(x2)},{fmt(y2)} {fmt(bx + px)},{fmt(by + py)} {fmt(bx - px)},{fmt(by - py)}"
        self.body.append(f'<polygon points="{pts}" fill="{color}"/>')

    def circle(
        self,
        cx: float,
        cy: float,
        r: float,
        *,
        fill: str = C["card"],
        stroke: str = C["ink"],
        stroke_width: float = 2.4,
        dash: str | None = None,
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
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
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
        stroke_width: float = 2.4,
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        attrs = [f'd="{d}"', f'fill="{fill}"']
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
        dash: str | None = None,
        opacity: float | None = None,
        clip: str | None = None,
    ) -> None:
        pstr = " ".join(f"{fmt(x)},{fmt(y)}" for x, y in pts)
        attrs = [f'points="{pstr}"', f'fill="{fill}"']
        if stroke != "none":
            attrs.append(f'stroke="{stroke}"')
            attrs.append(f'stroke-width="{fmt(stroke_width)}"')
            attrs.append('stroke-linejoin="round"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        if clip:
            attrs.append(f'clip-path="url(#{clip})"')
        self.body.append(f"<polygon {' '.join(attrs)}/>")

    def text(
        self,
        x: float,
        y: float,
        content: str,
        *,
        size: float = 21,
        fill: str = C["ink"],
        weight: str | None = None,
        anchor: str = "start",
        math_font: bool = False,
        italic: bool = False,
        halo: str | None = None,
        halo_width: float = 4.2,
        slash_fractions: bool = True,
        opacity: float | None = None,
    ) -> None:
        # Enforce hard floor >= 18px for all primary/body labels
        actual_size = max(18.0, float(size))
        ff = FONT_MATH if math_font else self.font_sans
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
                slash_fractions=slash_fractions,
                opacity=opacity,
            )
        )

    def badge(
        self,
        x: float,
        y: float,
        label: str,
        *,
        bg: str = C["teal_bg"],
        fg: str = C["teal"],
        bd: str = C["teal_bd"],
        size: float = 19,
        pad_x: float = 16,
        height: float = 34,
        anchor: str = "start",
    ) -> float:
        w = max(height + 16, estimate_width(label, size, bold=True, font_family=self.font_sans) + 2 * pad_x)
        bx = x if anchor == "start" else (x - w / 2 if anchor == "middle" else x - w)
        self.rect(bx, y, w, height, rx=height / 2, fill=bg, stroke=bd, stroke_width=1.4)
        self.text(
            bx + w / 2,
            y + height * 0.71,
            label,
            size=size,
            fill=fg,
            weight="700",
            anchor="middle",
        )
        return w

    def header(self, tag: str, title: str, subtitle: str, *, tag_color: str = "teal") -> float:
        self.badge(
            36,
            24,
            tag,
            bg=C[f"{tag_color}_bg"],
            fg=C[tag_color],
            bd=C[f"{tag_color}_bd"],
            size=19,
            height=34,
        )
        self.text(36, 102, title, size=36, fill=C["ink"], weight="700")
        self.text(36, 138, subtitle, size=22, fill=C["muted"])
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
        self.rect(x, y, w, h, rx=14, fill=C["card"], stroke=C["border"], stroke_width=1.6)
        tx = x + 20
        if num:
            self.rect(x + 16, y + 14, 34, 30, rx=15, fill=C["gold_bg"], stroke="none")
            self.text(x + 33, y + 36, num, size=20, fill=C["gold"], weight="700", anchor="middle")
            tx = x + 60
        self.text(tx, y + 38, title, size=24, fill=title_color, weight="700")
        self.line(x + 16, y + 54, x + w - 16, y + 54, stroke=C["divider"], stroke_width=1.4)
        return (x + 16, y + 66, w - 32, h - 80)

    def callout(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        lines: Sequence[str],
        *,
        bg: str = C["sand"],
        bd: str = C["border"],
        fg: str = C["ink"],
        size: float = 20,
        weight: str | None = None,
        anchor: str = "middle",
        line_gap: float = 30,
        math_font: bool = False,
        slash_fractions: bool = True,
    ) -> None:
        self.rect(x, y, w, h, rx=10, fill=bg, stroke=bd, stroke_width=1.4)
        n = len(lines)
        total_h = (n - 1) * line_gap
        start_y = y + h / 2 - total_h / 2 + size * 0.34
        tx = x + w / 2 if anchor == "middle" else x + 16
        for i, line in enumerate(lines):
            self.text(
                tx,
                start_y + i * line_gap,
                line,
                size=size,
                fill=fg,
                weight=weight,
                anchor=anchor,
                math_font=math_font,
                slash_fractions=slash_fractions,
            )

    def footer_notes(
        self,
        y: float,
        bullets: Sequence[str],
        *,
        accent: str = C["teal"],
        line_h: float | None = None,
    ) -> float:
        has_frac = any("\\frac" in b or ("/" in b and smt.has_rich_math(b, slash_fractions=True)) for b in bullets)
        lh = line_h if line_h is not None else (46.0 if has_frac else 34.0)
        box_h = 54 + len(bullets) * lh + 16
        self.rect(36, y, self.width - 72, box_h, rx=14, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.6)
        self.rect(52, y + 16, 7, box_h - 32, rx=3.5, fill=accent, stroke="none")
        heading = "读图要点" if self.lang == "zh" else "How to read"
        self.text(74, y + 40, heading, size=23, fill=accent, weight="700")
        for i, b in enumerate(bullets):
            self.text(74, y + 78 + i * lh, f"• {b}", size=20, fill=C["ink"])
        bottom = y + box_h
        self.height = max(self.height, int(math.ceil(bottom + 24)))
        return bottom

    def matrix_block(
        self,
        cx: float,
        cy: float,
        rows: Sequence[Sequence[str]],
        *,
        col_w: float = 42,
        row_h: float = 34,
        size: float = 21,
        bracket_color: str = C["ink"],
        cell_colors: dict[tuple[int, int], str] | None = None,
        cell_bgs: dict[tuple[int, int], str] | None = None,
        bold_cells: set[tuple[int, int]] | None = None,
    ) -> tuple[float, float, float, float]:
        """Draw a clean bracketed matrix centered at (cx, cy). Returns (x1, y1, x2, y2)."""
        nrows = len(rows)
        ncols = len(rows[0]) if nrows else 0
        w = ncols * col_w + 18
        h = nrows * row_h + 10
        x1, y1 = cx - w / 2, cy - h / 2
        x2, y2 = cx + w / 2, cy + h / 2
        hook = 8.0
        # Left bracket
        self.path(
            f"M {fmt(x1 + hook)} {fmt(y1)} L {fmt(x1)} {fmt(y1)} "
            f"L {fmt(x1)} {fmt(y2)} L {fmt(x1 + hook)} {fmt(y2)}",
            stroke=bracket_color,
            stroke_width=2.2,
        )
        # Right bracket
        self.path(
            f"M {fmt(x2 - hook)} {fmt(y1)} L {fmt(x2)} {fmt(y1)} "
            f"L {fmt(x2)} {fmt(y2)} L {fmt(x2 - hook)} {fmt(y2)}",
            stroke=bracket_color,
            stroke_width=2.2,
        )
        for r in range(nrows):
            for c_idx in range(ncols):
                mx = x1 + 9 + (c_idx + 0.5) * col_w
                my = y1 + 5 + (r + 0.5) * row_h
                if cell_bgs and (r, c_idx) in cell_bgs:
                    self.rect(
                        mx - col_w * 0.44,
                        my - row_h * 0.42,
                        col_w * 0.88,
                        row_h * 0.84,
                        rx=6,
                        fill=cell_bgs[(r, c_idx)],
                        stroke="none",
                    )
                fg = cell_colors.get((r, c_idx), C["ink"]) if cell_colors else C["ink"]
                wt = "700" if (bold_cells and (r, c_idx) in bold_cells) else None
                self.text(
                    mx,
                    my + size * 0.34,
                    rows[r][c_idx],
                    size=size,
                    fill=fg,
                    weight=wt,
                    anchor="middle",
                    math_font=True,
                )
        return (x1, y1, x2, y2)

    def render(self) -> str:
        defs_str = f"<defs>{''.join(self.defs)}</defs>" if self.defs else ""
        xml_lang = "zh-CN" if self.lang == "zh" else "en"
        bg_rect = f'<rect x="0" y="0" width="{self.width}" height="{self.height}" fill="{C["bg"]}"/>'
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'viewBox="0 0 {self.width} {self.height}" '
            f'width="{self.width}" height="{self.height}" '
            f'role="img" lang="{xml_lang}">'
            f"{defs_str}{bg_rect}{''.join(self.body)}</svg>\n"
        )


class Plot2D:
    """Exact 2D Cartesian coordinate frame for MitCanvas."""

    def __init__(
        self,
        svg: MitCanvas,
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
        bg: str = C["card"],
    ) -> None:
        self.svg = svg
        self.x, self.y, self.w, self.h = x, y, w, h
        self.xmin, self.xmax = xmin, xmax
        self.ymin, self.ymax = ymin, ymax
        self.clip = svg.add_clip(x + 1, y + 1, w - 2, h - 2, rx=6)
        svg.rect(x, y, w, h, rx=8, fill=bg, stroke=C["divider"], stroke_width=1.2)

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

        ax_y = self.sy(0.0) if ymin <= 0.0 <= ymax else (y + h - 28)
        ax_x = self.sx(0.0) if xmin <= 0.0 <= xmax else (x + 44)
        self.ax_x, self.ax_y = ax_x, ax_y

        svg.arrow(x + 8, ax_y, x + w - 8, ax_y, color=C["muted"], stroke_width=1.8, head_len=9, head_w=3.8)
        svg.arrow(ax_x, y + h - 8, ax_x, y + 8, color=C["muted"], stroke_width=1.8, head_len=9, head_w=3.8)

        if xticks:
            for xv, lbl in xticks:
                if abs(xv) < 1e-9 or not (xmin + 0.1 < xv < xmax - 0.1):
                    continue
                px = self.sx(xv)
                svg.line(px, ax_y - 4, px, ax_y + 4, stroke=C["muted"], stroke_width=1.4)
                ty = ax_y + 22 if ax_y < y + h - 28 else ax_y - 10
                svg.text(px, ty, lbl, size=18, fill=C["tick"], anchor="middle", halo=bg, halo_width=3.5)

        if yticks:
            for yv, lbl in yticks:
                if abs(yv) < 1e-9 or not (ymin + 0.1 < yv < ymax - 0.1):
                    continue
                py = self.sy(yv)
                svg.line(ax_x - 4, py, ax_x + 4, py, stroke=C["muted"], stroke_width=1.4)
                tx = ax_x - 10 if ax_x > x + 36 else ax_x + 12
                anc = "end" if ax_x > x + 36 else "start"
                svg.text(tx, py + 6, lbl, size=18, fill=C["tick"], anchor=anc, halo=bg, halo_width=3.5)

        if xlabel:
            svg.text(
                x + w - 10,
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
                ax_x + 14 if ax_x < x + w - 48 else ax_x - 14,
                y + 24,
                ylabel,
                size=20,
                fill=C["ink"],
                weight="700",
                anchor="start" if ax_x < x + w - 48 else "end",
                italic=True,
                halo=bg,
            )

    def sx(self, xv: float) -> float:
        return self.x + (xv - self.xmin) / (self.xmax - self.xmin) * self.w

    def sy(self, yv: float) -> float:
        return self.y + (self.ymax - yv) / (self.ymax - self.ymin) * self.h

    def pt(self, xv: float, yv: float) -> tuple[float, float]:
        return (self.sx(xv), self.sy(yv))

    def vector(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        *,
        color: str = C["teal"],
        stroke_width: float = 3.0,
        dash: str | None = None,
    ) -> None:
        self.svg.arrow(
            self.sx(x1),
            self.sy(y1),
            self.sx(x2),
            self.sy(y2),
            color=color,
            stroke_width=stroke_width,
            dash=dash,
            clip=self.clip,
        )
