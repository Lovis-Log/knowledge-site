#!/usr/bin/env python3
"""Shared SVG builder & math/geometry primitives for 3B1B static teaching figures.

Follows LovisMind's --new-spec illustration standard:
  * Comprehensive handout canvas width 1120px, warm paper background #fbf9f5
  * Strict font floors: body/labels/ticks >= 18px, scripts >= 14px
  * Human math typography via svg_math_text.render_math_text(..., slash_fractions=True)
  * Color-blind and grayscale distinguishable strokes, patterns, and explicit text
"""

from __future__ import annotations

import html
import math
import sys
from pathlib import Path
from typing import Iterable, Sequence

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import svg_math_text as smt  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parents[1]
OUT_DIR = REPO_ROOT / "project" / "public" / "images" / "visuals-3b1b"

# Palette aligned with LovisMind mature lecture figures
BG = "#fbf9f5"
PANEL = "#fffdf9"
SAND = "#f3ead9"
SAND_LIGHT = "#faf4e9"
BORDER = "#d8d0c1"
RULE = "#e7e1d6"

INK = "#1b2b45"
BODY = "#3a3630"
MUTED = "#57534c"
AXIS = "#746e64"

TEAL = "#1f5c73"
TEAL_BG = "#e3f0f4"
TEAL_BD = "#b9d6df"

BLUE = "#274c77"
BLUE_BG = "#e4eaf2"
BLUE_BD = "#c9d5e6"

RUST = "#9c4a2f"
RUST_BG = "#f5e6df"
RUST_BD = "#dfbdb0"

AMBER = "#7d5a1e"
AMBER_BG = "#f7eedc"
AMBER_BD = "#dfd1b8"
GOLD_FILL = "#e0b878"

OLIVE = "#446338"
OLIVE_BG = "#e7efe0"
OLIVE_BD = "#c5d6b7"

FONT_ZH = (
    "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', 'Segoe UI', "
    "Helvetica, Arial, sans-serif"
)
FONT_EN = (
    "'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif"
)
FONT_SERIF = "Georgia, 'Times New Roman', 'STIX Two Text', serif"


def fmt(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("", "-0") else s


def esc(text: str) -> str:
    return html.escape(text, quote=False)


def font_for(lang: str) -> str:
    return FONT_ZH if lang == "zh" else FONT_EN


class SvgDoc:
    """Clean, deterministic SVG composer with --new-spec typography guards."""

    def __init__(
        self,
        *,
        width: int = 1120,
        height: int = 760,
        lang: str = "zh",
        aria_label: str = "",
    ) -> None:
        self.width = width
        self.height = height
        self.lang = lang
        self.font = font_for(lang)
        self.aria_label = aria_label
        self.defs: list[str] = []
        self.body: list[str] = []
        self._init_default_defs()
        self.body.append(
            f'<rect x="0" y="0" width="{width}" height="{height}" fill="{BG}"/>'
        )

    def _init_default_defs(self) -> None:
        markers = [
            ("arr-axis", AXIS),
            ("arr-ink", INK),
            ("arr-teal", TEAL),
            ("arr-blue", BLUE),
            ("arr-rust", RUST),
            ("arr-amber", AMBER),
            ("arr-olive", OLIVE),
        ]
        for mid, color in markers:
            self.defs.append(
                f'<marker id="{mid}" viewBox="0 0 10 10" refX="8.2" refY="5" '
                f'markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">'
                f'<path d="M 1 1.4 L 9.2 5 L 1 8.6 z" fill="{color}"/>'
                f"</marker>"
            )
        # Subtle diagonal hatch pattern for grayscale distinction
        self.defs.append(
            '<pattern id="hatch-rust" width="8" height="8" patternUnits="userSpaceOnUse" '
            'patternTransform="rotate(45)">'
            f'<rect width="8" height="8" fill="{RUST_BG}"/>'
            f'<line x1="0" y1="0" x2="0" y2="8" stroke="{RUST}" stroke-width="1.4" opacity="0.32"/>'
            "</pattern>"
        )
        self.defs.append(
            '<pattern id="hatch-olive" width="8" height="8" patternUnits="userSpaceOnUse" '
            'patternTransform="rotate(-45)">'
            f'<rect width="8" height="8" fill="{OLIVE_BG}"/>'
            f'<line x1="0" y1="0" x2="0" y2="8" stroke="{OLIVE}" stroke-width="1.4" opacity="0.28"/>'
            "</pattern>"
        )

    def add(self, raw: str) -> None:
        self.body.append(raw)

    def header(self, title: str, subtitle: str, *, pill: str | None = None) -> float:
        """Emit standard handout header and return y below divider."""
        y_title = 54
        if pill:
            pw = max(180, smt.estimate_visual_width(pill, 18, bold=True) + 34)
            self.rect(36, 16, pw, 32, rx=16, fill=OLIVE_BG, stroke=OLIVE_BD, sw=1.2)
            self.text(36 + pw / 2, 38, pill, size=18, fill=OLIVE, weight="700", anchor="middle")
            y_title = 88
        self.math_text(title, x=36, y=y_title, size=36, fill=INK, weight="700")
        y_sub = y_title + 34
        self.math_text(subtitle, x=36, y=y_sub, size=22, fill=MUTED)
        y_rule = y_sub + 18
        self.line(36, y_rule, self.width - 36, y_rule, stroke=BORDER, sw=1.3)
        return y_rule

    def panel(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        *,
        step: str | None = None,
        title: str = "",
        title_color: str = INK,
    ) -> float:
        """Draw a numbered handout panel and return y below its inner rule."""
        self.rect(x, y, w, h, rx=14, fill=PANEL, stroke=BORDER, sw=1.4)
        tx = x + 20
        if step:
            cx, cy = x + 32, y + 32
            self.circle(cx, cy, 15, fill=SAND, stroke=AMBER_BD, sw=1.2)
            self.text(cx, cy + 6.5, step, size=18, fill=AMBER, weight="700", anchor="middle")
            tx = x + 56
        if title:
            self.math_text(title, x=tx, y=y + 40, size=24, fill=title_color, weight="700")
        y_rule = y + 54
        self.line(x + 18, y_rule, x + w - 18, y_rule, stroke=RULE, sw=1.1)
        return y_rule

    def callout(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        lines: Sequence[tuple[str, str, str]],
        *,
        fill: str = SAND_LIGHT,
        stroke: str = AMBER_BD,
        size: float = 20,
        line_h: float = 30,
        pad_x: float = 16,
        pad_top: float = 28,
    ) -> None:
        """Draw a local bridging callout box.

        Each item in `lines` is (text, fill_color, weight).
        """
        self.rect(x, y, w, h, rx=10, fill=fill, stroke=stroke, sw=1.2)
        for idx, (txt, color, weight) in enumerate(lines):
            self.math_text(
                txt,
                x=x + pad_x,
                y=y + pad_top + idx * line_h,
                size=size,
                fill=color,
                weight=weight or None,
            )

    def footer(
        self,
        y: float,
        bullets: Sequence[str],
        *,
        title: str | None = None,
        line_h: float = 32,
        size: float = 20,
    ) -> float:
        """Draw full-width sand takeaway footer and return bottom y."""
        heading = title if title is not None else ("读图要点" if self.lang == "zh" else "How to Read")
        h = 46 + len(bullets) * line_h + 14
        x, w = 36, self.width - 72
        self.rect(x, y, w, h, rx=12, fill=SAND, stroke=AMBER_BD, sw=1.2)
        self.rect(x + 14, y + 14, 5, h - 28, rx=2.5, fill=OLIVE)
        self.text(x + 32, y + 36, heading, size=22, fill=INK, weight="700")
        for idx, item in enumerate(bullets):
            self.math_text(
                f"• {item}",
                x=x + 32,
                y=y + 68 + idx * line_h,
                size=size,
                fill=BODY,
            )
        return y + h

    # --- Primitives ---------------------------------------------------------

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
        sw: float = 1.2,
        opacity: float | None = None,
        dash: str | None = None,
    ) -> None:
        attrs = [
            f'x="{fmt(x)}"',
            f'y="{fmt(y)}"',
            f'width="{fmt(w)}"',
            f'height="{fmt(h)}"',
        ]
        if rx > 0:
            attrs.append(f'rx="{fmt(rx)}"')
        attrs.append(f'fill="{fill}"')
        if stroke != "none":
            attrs.append(f'stroke="{stroke}" stroke-width="{fmt(sw)}"')
        if opacity is not None:
            attrs.append(f'fill-opacity="{fmt(opacity)}"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f'<rect {" ".join(attrs)}/>')

    def circle(
        self,
        cx: float,
        cy: float,
        r: float,
        *,
        fill: str = "none",
        stroke: str = "none",
        sw: float = 1.5,
        opacity: float | None = None,
        dash: str | None = None,
    ) -> None:
        attrs = [f'cx="{fmt(cx)}"', f'cy="{fmt(cy)}"', f'r="{fmt(r)}"', f'fill="{fill}"']
        if stroke != "none":
            attrs.append(f'stroke="{stroke}" stroke-width="{fmt(sw)}"')
        if opacity is not None:
            attrs.append(f'fill-opacity="{fmt(opacity)}"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f'<circle {" ".join(attrs)}/>')

    def line(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        *,
        stroke: str = INK,
        sw: float = 1.8,
        dash: str | None = None,
        marker_end: str | None = None,
        marker_start: str | None = None,
        opacity: float | None = None,
    ) -> None:
        attrs = [
            f'x1="{fmt(x1)}"',
            f'y1="{fmt(y1)}"',
            f'x2="{fmt(x2)}"',
            f'y2="{fmt(y2)}"',
            f'stroke="{stroke}"',
            f'stroke-width="{fmt(sw)}"',
            'stroke-linecap="round"',
        ]
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if marker_end:
            attrs.append(f'marker-end="url(#{marker_end})"')
        if marker_start:
            attrs.append(f'marker-start="url(#{marker_start})"')
        if opacity is not None:
            attrs.append(f'opacity="{fmt(opacity)}"')
        self.body.append(f'<line {" ".join(attrs)}/>')

    def path(
        self,
        d: str,
        *,
        fill: str = "none",
        stroke: str = "none",
        sw: float = 2.0,
        dash: str | None = None,
        opacity: float | None = None,
        marker_end: str | None = None,
    ) -> None:
        attrs = [f'd="{d}"', f'fill="{fill}"']
        if stroke != "none":
            attrs.append(
                f'stroke="{stroke}" stroke-width="{fmt(sw)}" '
                'stroke-linecap="round" stroke-linejoin="round"'
            )
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        if opacity is not None:
            attrs.append(f'fill-opacity="{fmt(opacity)}"')
        if marker_end:
            attrs.append(f'marker-end="url(#{marker_end})"')
        self.body.append(f'<path {" ".join(attrs)}/>')

    def polygon(
        self,
        pts: Sequence[tuple[float, float]],
        *,
        fill: str = "none",
        stroke: str = "none",
        sw: float = 1.8,
        opacity: float | None = None,
        dash: str | None = None,
    ) -> None:
        pts_str = " ".join(f"{fmt(px)},{fmt(py)}" for px, py in pts)
        attrs = [f'points="{pts_str}"', f'fill="{fill}"']
        if stroke != "none":
            attrs.append(
                f'stroke="{stroke}" stroke-width="{fmt(sw)}" stroke-linejoin="round"'
            )
        if opacity is not None:
            attrs.append(f'fill-opacity="{fmt(opacity)}"')
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f'<polygon {" ".join(attrs)}/>')

    def polyline(
        self,
        pts: Sequence[tuple[float, float]],
        *,
        stroke: str = TEAL,
        sw: float = 2.8,
        dash: str | None = None,
        marker_end: str | None = None,
    ) -> None:
        if not pts:
            return
        d = "M " + " L ".join(f"{fmt(px)} {fmt(py)}" for px, py in pts)
        self.path(d, fill="none", stroke=stroke, sw=sw, dash=dash, marker_end=marker_end)

    def arrow(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        *,
        color: str = TEAL,
        marker: str = "arr-teal",
        sw: float = 2.6,
        dash: str | None = None,
    ) -> None:
        self.line(x1, y1, x2, y2, stroke=color, sw=sw, dash=dash, marker_end=marker)

    def text(
        self,
        x: float,
        y: float,
        text: str,
        *,
        size: float = 20,
        fill: str = INK,
        weight: str | None = None,
        anchor: str = "start",
        italic: bool = False,
        font_family: str | None = None,
        halo: str | None = None,
        halo_width: float = 4.0,
    ) -> None:
        assert size >= 18.0, f"Font size {size} violates --new-spec 18px floor: {text}"
        ff = font_family or self.font
        attrs = [
            f'x="{fmt(x)}"',
            f'y="{fmt(y)}"',
            f'font-size="{fmt(size)}"',
            f'fill="{fill}"',
            f'text-anchor="{anchor}"',
            f'font-family="{ff}"',
        ]
        if weight:
            attrs.append(f'font-weight="{weight}"')
        if italic:
            attrs.append('font-style="italic"')
        if halo:
            attrs.append(
                f'paint-order="stroke" stroke="{halo}" stroke-width="{fmt(halo_width)}" stroke-linejoin="round"'
            )
        self.body.append(f'<text {" ".join(attrs)}>{esc(text)}</text>')

    def math_text(
        self,
        text: str,
        *,
        x: float,
        y: float,
        size: float = 20,
        fill: str = INK,
        weight: str | None = None,
        anchor: str = "start",
        italic: bool = False,
        font_family: str | None = None,
        halo: str | None = None,
        halo_width: float = 4.0,
        slash_fractions: bool = True,
    ) -> None:
        assert size >= 18.0, f"Math font size {size} violates --new-spec 18px floor: {text}"
        ff = font_family or self.font
        self.body.append(
            smt.render_math_text(
                text,
                x=x,
                y=y,
                size=size,
                fill=fill,
                weight=weight,
                anchor=anchor,
                font_family=ff,
                italic=italic,
                halo=halo,
                halo_width=halo_width,
                slash_fractions=slash_fractions,
            )
        )

    def render(self) -> str:
        aria = esc(self.aria_label).replace('"', "&quot;")
        defs_str = "\n  ".join(self.defs)
        body_str = "\n  ".join(self.body)
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'viewBox="0 0 {self.width} {self.height}" '
            f'width="{self.width}" height="{self.height}" '
            f'role="img" lang="{self.lang}" aria-label="{aria}">\n'
            f"  <defs>\n  {defs_str}\n  </defs>\n"
            f"  {body_str}\n"
            f"</svg>\n"
        )

    def save(self, path: Path) -> Path:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(self.render(), encoding="utf-8", newline="\n")
        return path


class Plot2D:
    """Exact 2D Cartesian coordinate mapper inside an SvgDoc."""

    def __init__(
        self,
        doc: SvgDoc,
        x: float,
        y: float,
        w: float,
        h: float,
        xlim: tuple[float, float],
        ylim: tuple[float, float],
    ) -> None:
        self.doc = doc
        self.x = x
        self.y = y
        self.w = w
        self.h = h
        self.x0, self.x1 = xlim
        self.y0, self.y1 = ylim

    def px(self, vx: float) -> float:
        return self.x + (vx - self.x0) / (self.x1 - self.x0) * self.w

    def py(self, vy: float) -> float:
        return self.y + self.h - (vy - self.y0) / (self.y1 - self.y0) * self.h

    def pt(self, vx: float, vy: float) -> tuple[float, float]:
        return (self.px(vx), self.py(vy))

    def grid(
        self,
        xticks: Iterable[float],
        yticks: Iterable[float],
        *,
        stroke: str = "#ece6dc",
        sw: float = 1.0,
    ) -> None:
        for gx in xticks:
            sx = self.px(gx)
            self.doc.line(sx, self.y, sx, self.y + self.h, stroke=stroke, sw=sw)
        for gy in yticks:
            sy = self.py(gy)
            self.doc.line(self.x, sy, self.x + self.w, sy, stroke=stroke, sw=sw)

    def axes(
        self,
        *,
        xlabel: str = "",
        ylabel: str = "",
        x_axis_y: float = 0.0,
        y_axis_x: float = 0.0,
        xlabel_dx: float = 12,
        xlabel_dy: float = 6,
        ylabel_dx: float = 10,
        ylabel_dy: float = 4,
    ) -> None:
        ay = self.py(x_axis_y)
        ax = self.px(y_axis_x)
        self.doc.line(
            self.x - 4, ay, self.x + self.w + 8, ay,
            stroke=AXIS, sw=1.7, marker_end="arr-axis",
        )
        self.doc.line(
            ax, self.y + self.h + 4, ax, self.y - 8,
            stroke=AXIS, sw=1.7, marker_end="arr-axis",
        )
        if xlabel:
            self.doc.math_text(
                xlabel,
                x=self.x + self.w + xlabel_dx,
                y=ay + xlabel_dy,
                size=19,
                fill=MUTED,
                font_family=FONT_SERIF,
                italic=True,
            )
        if ylabel:
            self.doc.math_text(
                ylabel,
                x=ax + ylabel_dx,
                y=self.y - ylabel_dy,
                size=19,
                fill=MUTED,
                font_family=FONT_SERIF,
                italic=True,
            )

    def curve(
        self,
        fn,
        t0: float,
        t1: float,
        *,
        steps: int = 120,
        stroke: str = TEAL,
        sw: float = 3.0,
        dash: str | None = None,
    ) -> None:
        pts = []
        for i in range(steps + 1):
            t = t0 + (t1 - t0) * i / steps
            pts.append(self.pt(t, fn(t)))
        self.doc.polyline(pts, stroke=stroke, sw=sw, dash=dash)

    def shade_under(
        self,
        fn,
        t0: float,
        t1: float,
        *,
        baseline: float = 0.0,
        steps: int = 80,
        fill: str = TEAL_BG,
        opacity: float = 0.75,
    ) -> None:
        pts = [self.pt(t0, baseline)]
        for i in range(steps + 1):
            t = t0 + (t1 - t0) * i / steps
            pts.append(self.pt(t, fn(t)))
        pts.append(self.pt(t1, baseline))
        self.doc.polygon(pts, fill=fill, stroke="none", opacity=opacity)


def iso_project(
    x: float,
    y: float,
    z: float,
    *,
    ox: float,
    oy: float,
    scale: float,
    ex: tuple[float, float] = (-0.72, 0.36),
    ey: tuple[float, float] = (0.88, 0.24),
    ez: tuple[float, float] = (0.0, -0.96),
) -> tuple[float, float]:
    """Deterministic right-handed 3D oblique/isometric projection to 2D SVG coords.

    Standard math right-handed frame: +x toward front-left, +y toward front-right, +z straight up.
    """
    sx = ox + scale * (x * ex[0] + y * ey[0] + z * ez[0])
    sy = oy + scale * (x * ex[1] + y * ey[1] + z * ez[1])
    return (sx, sy)


def dot3(a: Sequence[float], b: Sequence[float]) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cross3(a: Sequence[float], b: Sequence[float]) -> tuple[float, float, float]:
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def norm3(a: Sequence[float]) -> float:
    return math.sqrt(dot3(a, a))
