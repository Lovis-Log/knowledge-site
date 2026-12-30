#!/usr/bin/env python3
"""Generate the Lecture 04 ε–N fallback figure (v2).

The static figure and the `epsilon-n-compare` interactive first frame share one
mathematical model:
  * ε = 0.05, Example 1 sequence xₙ = (n² − n + 2) / (3n² + 2n − 4) → 1/3
  * proof sufficient threshold N = max{2, floor(5 / (9ε)) + 1} = 12
    (N = 11 also suffices because the condition is n > N; neither is minimal)
  * right panel tests candidate limit +1 with the open band (1 − ε, 1 + ε):
    even terms (+1) enter the band, odd terms (−1) stay outside

Run from project/:
  python -X utf8 scripts/visuals_limits.py
  python -X utf8 scripts/visuals_limits.py --check
  python -X utf8 scripts/check-svg-math-layout.py --new-spec \\
      --files public/images/math-ma-lectures/04-epsilon-n-strip-v2.svg
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
sys.path.insert(0, str(SCRIPT_DIR / "math-analysis-diagrams"))

import svg_math_text as smt  # noqa: E402
from svg_core import C, FONT_SANS, SvgCanvas, esc, estimate_text_width  # noqa: E402

OUT_PATH = (
    SCRIPT_DIR.parent
    / "public"
    / "images"
    / "math-ma-lectures"
    / "04-epsilon-n-strip-v2.svg"
)

EPS = 0.05
LIMIT = 1.0 / 3.0
MAX_TERMS = 30
ALT_TERMS = 14
CENTER = 1


def ex1_sequence(n: int) -> float:
    return (n * n - n + 2) / (3 * n * n + 2 * n - 4)


def proof_threshold_n(eps: float) -> int:
    safe = max(1e-12, eps)
    return max(2, math.floor(5 / (9 * safe) + 1e-12) + 1)


def tight_sufficient_n(eps: float) -> int:
    safe = max(1e-12, eps)
    return max(2, math.floor(5 / (9 * safe) + 1e-12))


def alternating_sign(n: int) -> int:
    return 1 if n % 2 == 0 else -1


def model_truth() -> dict:
    """Derive every number painted in the figure from the shared definitions."""
    threshold = proof_threshold_n(EPS)
    tight = tight_sufficient_n(EPS)
    terms = []
    for n in range(2, MAX_TERMS + 1):
        value = ex1_sequence(n)
        error = abs(value - LIMIT)
        terms.append(
            {
                "n": n,
                "value": value,
                "error": error,
                "inside": error < EPS,
                "after": n > threshold,
            }
        )
    contrast = []
    for n in range(1, ALT_TERMS + 1):
        value = alternating_sign(n)
        distance = abs(value - CENTER)
        contrast.append(
            {
                "n": n,
                "value": value,
                "distance": distance,
                "inside": distance < EPS,
                "even": n % 2 == 0,
            }
        )
    truth = {
        "eps": EPS,
        "limit": LIMIT,
        "upper": LIMIT + EPS,
        "lower": LIMIT - EPS,
        "threshold": threshold,
        "tight": tight,
        "terms": terms,
        "contrast": contrast,
        "inside_count": sum(1 for t in contrast if t["inside"]),
        "outside_count": sum(1 for t in contrast if not t["inside"]),
    }
    # Hard invariants: a wording or layout edit must never drift from the model.
    assert threshold == 12, threshold
    assert tight == 11, tight
    assert all(t["inside"] for t in terms if t["after"]), "n > 12 must all be inside"
    assert all(not t["inside"] for t in terms if t["n"] in (3, 4, 5, 6, 7))
    assert all(t["inside"] for t in terms if t["n"] in range(8, 13))
    assert sum(1 for t in contrast if t["inside"] and t["even"]) == 7
    assert sum(1 for t in contrast if not t["inside"] and not t["even"]) == 7
    assert truth["inside_count"] == 7 and truth["outside_count"] == 7
    for t in contrast:
        assert (t["value"] == 1) == t["even"]
        assert t["inside"] == t["even"], "candidate +1 band: even in, odd out"
    return truth


def has_frac(text: str) -> bool:
    return "\\frac" in text


def assert_fits(text: str, size: float, max_width: float, what: str) -> None:
    width = estimate_text_width(text, size)
    assert width <= max_width, f"{what} too wide: {width:.1f} > {max_width:.1f}: {text}"


def draw_card(
    svg: SvgCanvas,
    x: float,
    y: float,
    w: float,
    h: float,
    num: str,
    title: str,
    *,
    title_color: str,
) -> None:
    svg.rect(x, y, w, h, rx=16, fill=C["card"], stroke=C["border"], stroke_width=1.6)
    svg.rect(x + 18, y + 14, 34, 30, rx=15, fill=C["gold_bg"], stroke="none")
    svg.text(x + 35, y + 36, num, size=20, fill=C["gold"], weight="700", anchor="middle")
    tx = x + 62
    assert_fits(title, 24, x + w - 18 - tx, "card title")
    svg.text(tx, y + 38, title, size=24, fill=title_color, weight="700")
    svg.line(x + 18, y + 52, x + w - 18, y + 52, stroke=C["divider"], stroke_width=1.4)


def draw_diamond(svg: SvgCanvas, cx: float, cy: float, r: float, fill: str) -> None:
    svg.polygon(
        [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)],
        fill=fill,
        stroke=C["card"],
        stroke_width=2.2,
    )


def build_svg() -> str:
    truth = model_truth()
    threshold = truth["threshold"]
    width = 1120
    card_y = 178
    card_h = 470
    card_bottom = card_y + card_h
    footer_y = card_bottom + 16

    # --- Footer lines (fixed text, checked to fit before sizing the canvas) ---
    notes = [
        "左图：图取 ε = 0.05，沿用证明的充分门限 N = 12（取 11 也足够）；n > 12 后每一项都在带内。",
        "n = 8…12 虽已在带内，证明只保证 N = 12；取 11 也足够，门限不唯一；有限点不能替代尾部证明。",
        "右图以开带 (1 − ε, 1 + ε) 检验候选极限 +1：偶项恒为 +1 入带（实心圆），奇项恒为 −1 出带（菱形）。",
        "奇、偶子列恒为 −1、+1，排除一切候选极限；无穷多项在带内 ≠ 某项之后全部在带内。",
    ]
    note_size = 21
    note_line_h = 38
    note_x = 74
    note_max_w = width - note_x - 56
    for line in notes:
        assert_fits("• " + line, note_size, note_max_w, "footer note")
    notes_box_h = 54 + len(notes) * note_line_h + 12
    height = int(footer_y + notes_box_h + 24)

    svg = SvgCanvas(width, height)

    # --- Header ---
    svg.badge(
        36,
        26,
        "第 4 讲 · 数列与数列极限",
        bg=C["teal_bg"],
        fg=C["teal"],
        bd=C["teal_bd"],
        size=20,
        height=34,
    )
    title = "数列极限的 ε–N 带状几何意义（对照发散数列）"
    subtitle = "先定精度带，再找门限：图取 ε = 0.05，沿用证明的充分门限 N = 12（取 11 也足够）"
    assert_fits(title, 38, width - 72, "main title")
    assert_fits(subtitle, 23, width - 72, "subtitle")
    svg.text(36, 104, title, size=38, fill=C["ink"], weight="700")
    svg.text(36, 144, subtitle, size=23, fill=C["muted"])
    svg.line(36, 162, width - 36, 162, stroke=C["border"], stroke_width=1.5)

    # ================= Left card: convergent Example 1 =================
    lx, lw = 36, 618
    draw_card(
        svg,
        lx,
        card_y,
        lw,
        card_h,
        "①",
        r"收敛：例 1 的项最终全落入 \frac{1}{3} ± ε 带内",
        title_color=C["teal"],
    )
    plot_x, plot_y, plot_w, plot_h = 122.0, 246.0, 506.0, 272.0
    plot_bottom = plot_y + plot_h
    ymin, ymax = 0.24, 0.42

    def lx_of(n: float) -> float:
        return plot_x + 12 + (n - 2) / (MAX_TERMS - 2) * (plot_w - 24)

    def ly_of(v: float) -> float:
        return plot_bottom - (v - ymin) / (ymax - ymin) * plot_h

    clip = svg.add_clip(plot_x, plot_y, plot_w, plot_h, rx=6)
    svg.rect(plot_x, plot_y, plot_w, plot_h, rx=6, fill=C["card"], stroke=C["divider"], stroke_width=1.2)

    y_top = ly_of(truth["upper"])
    y_bot = ly_of(truth["lower"])
    y_mid = ly_of(LIMIT)
    svg.rect(
        plot_x,
        y_top,
        plot_w,
        y_bot - y_top,
        fill=C["gold_bg"],
        stroke="none",
        opacity=0.92,
        clip=clip,
    )
    svg.line(plot_x, y_top, plot_x + plot_w, y_top, stroke=C["gold"], stroke_width=1.8, dash="7,5", clip=clip)
    svg.line(plot_x, y_bot, plot_x + plot_w, y_bot, stroke=C["gold"], stroke_width=1.8, dash="7,5", clip=clip)
    svg.line(plot_x, y_mid, plot_x + plot_w, y_mid, stroke=C["teal"], stroke_width=2.2, clip=clip)

    gate_x = lx_of(threshold)
    svg.line(gate_x, plot_y, gate_x, plot_bottom, stroke=C["rust"], stroke_width=2.4, dash="8,5", clip=clip)
    svg.text(gate_x + 10, plot_y + 24, f"N = {threshold}", size=21, fill=C["rust"], weight="700")
    svg.text(
        gate_x + 10,
        plot_y + 46,
        "充分门限（非最小）",
        size=18,
        fill=C["rust"],
        weight="600",
    )

    svg.line(plot_x, plot_bottom, plot_x + plot_w, plot_bottom, stroke=C["muted"], stroke_width=1.8)
    svg.line(plot_x, plot_y, plot_x, plot_bottom, stroke=C["muted"], stroke_width=1.8)
    svg.text(plot_x + plot_w - 4, plot_bottom - 8, "n", size=20, fill=C["ink"], weight="700", anchor="end")
    for tick in (5, 10, 15, 20, 25, 30):
        tx = lx_of(tick)
        svg.line(tx, plot_bottom, tx, plot_bottom + 5, stroke=C["muted"], stroke_width=1.6)
        svg.text(tx, plot_bottom + 26, str(tick), size=18, fill=C["tick"], anchor="middle")

    y_labels = [
        (ymax, "0.42"),
        (truth["upper"], r"\frac{1}{3} + ε"),
        (LIMIT, r"\frac{1}{3}"),
        (truth["lower"], r"\frac{1}{3} − ε"),
        (ymin, "0.24"),
    ]
    for value, label in y_labels:
        py = ly_of(value)
        svg.line(plot_x - 5, py, plot_x, py, stroke=C["muted"], stroke_width=1.6)
        assert_fits(label, 19, plot_x - 12 - (lx + 18), f"left y label {label}")
        svg.text(plot_x - 10, py + 6, label, size=19, fill=C["tick"], anchor="end")

    for term in truth["terms"]:
        px, py = lx_of(term["n"]), ly_of(term["value"])
        if not term["inside"]:
            draw_diamond(svg, px, py, 8.0, C["rust"])
        elif term["after"]:
            svg.circle(px, py, 7.0, fill=C["teal"], stroke=C["card"], stroke_width=2.4, clip=clip)
        else:
            svg.circle(px, py, 7.0, fill=C["card"], stroke=C["olive"], stroke_width=2.8, clip=clip)

    # Legend row for the three left-panel marker classes (laid out from measured widths).
    legend_y = plot_bottom + 52
    legend_cursor = plot_x + 4
    for kind, label in (("solid", "n > 12 实心入带"), ("hollow", "n ≤ 12 空心已在带内"), ("diamond", "带外菱形")):
        if kind == "solid":
            svg.circle(legend_cursor + 8, legend_y - 6, 7.0, fill=C["teal"], stroke=C["card"], stroke_width=2.0)
        elif kind == "hollow":
            svg.circle(legend_cursor + 8, legend_y - 6, 7.0, fill=C["card"], stroke=C["olive"], stroke_width=2.8)
        else:
            draw_diamond(svg, legend_cursor + 8, legend_y - 6, 8.0, C["rust"])
        text_x = legend_cursor + 22
        assert_fits(label, 19, plot_w, "left legend")
        svg.text(text_x, legend_y, label, size=19, fill=C["muted"])
        legend_cursor = text_x + estimate_text_width(label, 19) + 18
    assert legend_cursor <= plot_x + plot_w + 4, legend_cursor

    bridge_y = plot_bottom + 92
    bridge = r"放缩 |xₙ − \frac{1}{3}| < \frac{5}{9n} < ε ⇒ N = max{2, ⌊\frac{5}{9ε}⌋ + 1}"
    assert_fits(bridge, 21, lw - 48, "left bridge formula")
    svg.text(lx + lw / 2, bridge_y, bridge, size=21, fill=C["ink"], weight="700", anchor="middle")

    # ================= Right card: divergent contrast =================
    rx, rw = 674, 410
    draw_card(
        svg,
        rx,
        card_y,
        rw,
        card_h,
        "②",
        r"发散：(−1)ⁿ 检验候选极限 +1",
        title_color=C["rust"],
    )
    rp_x, rp_y, rp_w, rp_h = 734.0, 278.0, 314.0, 196.0
    rp_bottom = rp_y + rp_h
    r_ymin, r_ymax = -1.35, 1.35

    def rx_of(n: float) -> float:
        return rp_x + 12 + (n - 1) / (ALT_TERMS - 1) * (rp_w - 24)

    def ry_of(v: float) -> float:
        return rp_bottom - (v - r_ymin) / (r_ymax - r_ymin) * rp_h

    sub = "开带 (1−ε, 1+ε)，中心线 +1；0 轴仅参考"
    assert_fits(sub, 20, rw - 40, "right card subtitle")
    svg.text(rx + 20, card_y + 78, sub, size=20, fill=C["muted"])

    rclip = svg.add_clip(rp_x, rp_y, rp_w, rp_h, rx=6)
    svg.rect(rp_x, rp_y, rp_w, rp_h, rx=6, fill=C["card"], stroke=C["divider"], stroke_width=1.2)

    r_top = ry_of(1 + EPS)
    r_bot = ry_of(1 - EPS)
    svg.rect(rp_x, r_top, rp_w, r_bot - r_top, fill=C["gold_bg"], stroke="none", opacity=0.92, clip=rclip)
    svg.line(rp_x, r_top, rp_x + rp_w, r_top, stroke=C["gold"], stroke_width=1.8, dash="7,5", clip=rclip)
    svg.line(rp_x, r_bot, rp_x + rp_w, r_bot, stroke=C["gold"], stroke_width=1.8, dash="7,5", clip=rclip)
    svg.line(rp_x, ry_of(CENTER), rp_x + rp_w, ry_of(CENTER), stroke=C["teal"], stroke_width=2.4, clip=rclip)
    svg.line(rp_x, ry_of(0), rp_x + rp_w, ry_of(0), stroke=C["muted"], stroke_width=1.6, clip=rclip)
    svg.line(rp_x, rp_y, rp_x, rp_bottom, stroke=C["muted"], stroke_width=1.8)
    svg.line(rp_x, rp_bottom, rp_x + rp_w, rp_bottom, stroke=C["muted"], stroke_width=1.8)

    for value, label, color in ((1, "+1", C["teal"]), (0, "0", C["tick"]), (-1, "−1", C["tick"])):
        py = ry_of(value)
        svg.line(rp_x - 5, py, rp_x, py, stroke=C["muted"], stroke_width=1.6)
        assert_fits(label, 20, rp_x - 12 - (rx + 18), f"right y label {label}")
        svg.text(rp_x - 10, py + 6, label, size=20, fill=color, weight="700", anchor="end")

    svg.text(rp_x + rp_w - 4, rp_bottom - 8, "n", size=20, fill=C["ink"], weight="700", anchor="end")
    for tick in (2, 6, 10, 14):
        tx = rx_of(tick)
        svg.line(tx, rp_bottom, tx, rp_bottom + 5, stroke=C["muted"], stroke_width=1.6)
        svg.text(tx, rp_bottom + 26, str(tick), size=18, fill=C["tick"], anchor="middle")

    for term in truth["contrast"]:
        px, py = rx_of(term["n"]), ry_of(term["value"])
        if term["inside"]:
            svg.circle(px, py, 7.6, fill=C["teal"], stroke=C["card"], stroke_width=2.4, clip=rclip)
        else:
            draw_diamond(svg, px, py, 8.4, C["rust"])

    # Callouts below the right plot (inside the card).
    callout_x = rx + 20
    callout_lines = [
        ("● 偶项恒为 +1：入带 7 项（实心圆）", C["teal"]),
        ("◆ 奇项恒为 −1：出带 7 项（菱形）", C["rust"]),
        ("奇、偶子列恒 −1、+1 ⇒ 排除一切极限", C["rust"]),
        ("“无穷多项入带” ≠ “此后全部入带”", C["muted"]),
    ]
    assert truth["inside_count"] == 7 and truth["outside_count"] == 7
    for i, (line, color) in enumerate(callout_lines):
        assert_fits(line, 20, rw - 40, f"right callout {i}")
        svg.text(callout_x, rp_bottom + 66 + i * 28, line, size=20, fill=color, weight="600" if i < 2 else "500")

    # ================= Footer notes =================
    svg.rect(36, footer_y, width - 72, notes_box_h, rx=16, fill=C["gold_bg"], stroke=C["gold_bd"], stroke_width=1.6)
    svg.rect(52, footer_y + 16, 7, notes_box_h - 32, rx=3.5, fill=C["teal"], stroke="none")
    svg.text(note_x, footer_y + 42, "读图要点", size=24, fill=C["teal"], weight="700")
    for i, line in enumerate(notes):
        svg.text(note_x, footer_y + 80 + i * note_line_h, "• " + line, size=note_size, fill=C["ink"])

    raw = svg.render()
    title_text = "数列极限的 ε–N 带状几何意义与发散对照（v2，ε=0.05，充分门限 N=12）"
    desc_text = (
        "左栏为例 1 数列 xₙ=(n²−n+2)/(3n²+2n−4) 在 ε=0.05 时的邻域带 (1/3−ε,1/3+ε)："
        "沿用证明的充分门限 N=12（取 11 也足够，门限不唯一），n>12 后实心点全部在带内，"
        "n=8…12 虽已在带内仍用空心点标出，带外为菱形；图上只画前 30 项，尾部由证明保证。"
        "右栏在 (−1)ⁿ 上检验候选极限 +1：开带 (1−ε,1+ε) 内偶项恒为 +1（实心圆，14 项中 7 项），"
        "奇项恒为 −1 始终在带外（菱形，7 项）；轴线 0 仅作参考。奇、偶子列分别恒为 −1、+1，"
        "排除一切候选极限，故数列发散。"
    )
    injected = (
        f"<title>{esc(title_text)}</title>"
        f"<desc>{esc(desc_text)}</desc>"
    )
    head_end = raw.index(">") + 1
    return raw[:head_end] + injected + raw[head_end:]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify the checked-in SVG matches the generator")
    parser.add_argument("--stdout", action="store_true", help="print the generated SVG instead of writing")
    args = parser.parse_args()
    svg = build_svg()
    if args.stdout:
        sys.stdout.write(svg)
        return 0
    if args.check:
        if not OUT_PATH.exists():
            print(f"missing: {OUT_PATH}", file=sys.stderr)
            return 1
        if OUT_PATH.read_text(encoding="utf-8") != svg:
            print(f"out of date: {OUT_PATH}; re-run scripts/visuals_limits.py", file=sys.stderr)
            return 1
        print(f"ok: {OUT_PATH.relative_to(SCRIPT_DIR.parent)}")
        return 0
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(svg, encoding="utf-8", newline="\n")
    print(f"wrote: {OUT_PATH.relative_to(SCRIPT_DIR.parent)} ({len(svg.encode('utf-8'))} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
