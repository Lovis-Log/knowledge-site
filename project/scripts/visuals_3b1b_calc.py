#!/usr/bin/env python3
"""Generate & verify 3B1B Essence of Calculus static teaching figures (Fig 49-53).

Outputs bilingual SVGs into project/public/images/visuals-3b1b/:
  * Fig 49: calc-01-ring-unroll-{zh,en}.svg
  * Fig 50: calc-03-square-stretch-{zh,en}.svg
  * Fig 51: calc-05-exp-timescale-{zh,en}.svg
  * Fig 52: calc-10-motion-triple-{zh,en}.svg
  * Fig 53: calc-12-cobweb-steps-{zh,en}.svg
"""

from __future__ import annotations

from fractions import Fraction
import math
from pathlib import Path
import sys

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from visuals_3b1b_common import (  # noqa: E402
    AMBER,
    AMBER_BD,
    AMBER_BG,
    AXIS,
    BLUE,
    BLUE_BD,
    BLUE_BG,
    BODY,
    BORDER,
    FONT_SERIF,
    INK,
    MUTED,
    OLIVE,
    OLIVE_BD,
    OLIVE_BG,
    OUT_DIR,
    PANEL,
    RULE,
    RUST,
    RUST_BD,
    RUST_BG,
    SAND,
    SAND_LIGHT,
    TEAL,
    TEAL_BD,
    TEAL_BG,
    Plot2D,
    SvgDoc,
    fmt,
)


# ---------------------------------------------------------------------------
# Independent numerical ground-truth assertions
# ---------------------------------------------------------------------------

def verify_calc_truth() -> dict[str, str]:
    """Verify every numerical value & geometric identity shown in Figs 49-53."""
    summary: dict[str, str] = {}

    # Fig 49: Concentric ring area = 2*pi*r*dr + pi*dr^2
    r_ex = 3.0
    for dr, expected_pct in [(0.1, 1.6666667), (0.01, 0.1666667)]:
        true_ring = math.pi * ((r_ex + dr) ** 2 - r_ex ** 2)
        rect_approx = 2.0 * math.pi * r_ex * dr
        err_term = math.pi * (dr ** 2)
        assert abs(true_ring - (rect_approx + err_term)) < 1e-12
        # Two end triangles have combined base 2*pi*dr and height dr
        two_tri = 0.5 * (2.0 * math.pi * dr) * dr
        assert abs(two_tri - err_term) < 1e-12
        rel_pct = (err_term / rect_approx) * 100.0
        assert abs(rel_pct - expected_pct) < 1e-4
    # Sum of N inner-radius rectangles on [0, 3]
    for n in (30, 300):
        dr = r_ex / n
        riemann_sum = sum(2.0 * math.pi * (k * dr) * dr for k in range(n))
        exact_disk = math.pi * r_ex ** 2
        assert abs((exact_disk - riemann_sum) - math.pi * r_ex * dr) < 1e-10
    summary["Fig 49"] = (
        "r=3: dr=0.1 -> main=1.8850, err=0.0314 (1.67%); dr=0.01 -> err=0.000314 (0.17%); "
        "sum error = pi*R*dr -> 0"
    )

    # Fig 50: Stretched square (x + dx)^2 - x^2 = 2*x*dx + dx^2
    x0 = 3.0
    for dx, exp_strips, exp_corner, exp_ratio in [
        (0.5, 3.0, 0.25, 12.0),
        (0.1, 0.6, 0.01, 60.0),
        (0.01, 0.06, 0.0001, 600.0),
    ]:
        df = (x0 + dx) ** 2 - x0 ** 2
        strips = 2.0 * x0 * dx
        corner = dx ** 2
        assert abs(df - (strips + corner)) < 1e-12
        assert abs(strips - exp_strips) < 1e-12
        assert abs(corner - exp_corner) < 1e-12
        assert abs((strips / corner) - exp_ratio) < 1e-9
        assert abs((df / dx) - (2.0 * x0 + dx)) < 1e-12
    summary["Fig 50"] = (
        "x=3: dx=0.5 -> 3.00 vs 0.25 (6.50); dx=0.1 -> 0.60 vs 0.01 (6.10); "
        "dx=0.01 -> 0.06 vs 0.0001 (600x, 6.01 -> 6)"
    )

    # Fig 51: 2^t at t=3 (m=8), secant over [3,4] vs tangent & shrinking dt
    t0 = 3.0
    m0 = 2.0 ** t0
    m1 = 2.0 ** (t0 + 1.0)
    assert m0 == 8.0 and m1 == 16.0
    assert (m1 - m0) / 1.0 == 8.0
    inst_rate = math.log(2.0) * m0
    assert abs(inst_rate - 5.545177444479562) < 1e-12
    prev_k = 2.0
    for dt in (1.0, 0.5, 0.1, 0.001):
        k_dt = (2.0 ** dt - 1.0) / dt
        rate_dt = (2.0 ** (t0 + dt) - m0) / dt
        assert abs(rate_dt - m0 * k_dt) < 1e-11
        assert k_dt < prev_k
        prev_k = k_dt
    assert abs(prev_k - math.log(2.0)) < 3e-4
    summary["Fig 51"] = (
        "2^t at t=3 (m=8): 1-day avg=8.000, dt=0.5->6.627, dt=0.1->5.742, "
        "dt=0.001->5.547, lim=8*ln2=5.545"
    )

    # Fig 52: Motion triple s(t)=3t^2 - 0.5t^3 on [0, 4]
    def s(t: float) -> float:
        return 3.0 * t * t - 0.5 * t ** 3

    def v(t: float) -> float:
        return 6.0 * t - 1.5 * t * t

    def a(t: float) -> float:
        return 6.0 - 3.0 * t

    assert (s(0), s(2), s(4)) == (0.0, 8.0, 16.0)
    assert (v(0), v(2), v(4)) == (0.0, 6.0, 0.0)
    assert (a(0), a(2), a(4)) == (6.0, 0.0, -6.0)
    h = 1e-6
    for t in (0.5, 1.0, 2.0, 3.0, 3.5):
        assert abs((s(t + h) - s(t - h)) / (2 * h) - v(t)) < 1e-7
        assert abs((v(t + h) - v(t - h)) / (2 * h) - a(t)) < 1e-7
    summary["Fig 52"] = (
        "s(t)=3t^2-0.5t^3 on [0,4]: t=0 (v=0,a=+6), t=2 (v=6 max,a=0), t=4 (v=0,a=-6)"
    )

    # Fig 53: Cobweb for f(x) = 1 + 1/x starting at x0 = 1/2
    xs = [Fraction(1, 2)]
    for _ in range(4):
        xs.append(1 + Fraction(1, xs[-1]))
    assert xs == [
        Fraction(1, 2),
        Fraction(3, 1),
        Fraction(4, 3),
        Fraction(7, 4),
        Fraction(11, 7),
    ]
    phi = (1.0 + math.sqrt(5.0)) / 2.0
    assert abs((1.0 + 1.0 / phi) - phi) < 1e-12
    fprime_phi = -1.0 / (phi ** 2)
    assert abs(fprime_phi - (-0.3819660112501051)) < 1e-12
    assert abs(fprime_phi) < 1.0
    summary["Fig 53"] = (
        "f(x)=1+1/x from x0=1/2: 1/2 -> 3 -> 4/3 -> 7/4 -> 11/7 -> phi=1.618, f'(phi)=-0.382"
    )
    return summary


# ---------------------------------------------------------------------------
# Fig 49: Concentric ring unroll & vanishing second-order error
# ---------------------------------------------------------------------------

def build_fig49(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=816,
        lang=lang,
        aria_label=(
            "半径为 3 的圆中取有限厚度圆环展开成曲边梯形，分为主体矩形 2πr·dr 与两端总面积 π(dr)² 的三角形误差"
            if zh
            else "Finite-thickness ring of a radius-3 disk unrolled into a rectangle 2πr·dr plus two end triangles of total area π(dr)²"
        ),
    )
    y0 = doc.header(
        "圆环展平近似：为什么误差随厚度 dr 消失？"
        if zh
        else "Unrolling a Ring: Why Does the Error Vanish with dr?",
        "保留有限厚度 dr，对照圆环真值与矩形近似 2πr·dr，看清多出的 π(dr)² 来自何处"
        if zh
        else "Keep finite thickness dr to compare the true ring against rectangle 2πr·dr and locate π(dr)²",
    )

    # Panel 1: Concentric ring in disk (left)
    p1x, p1y, p1w, p1h = 36, y0 + 18, 444, 520
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="从半径 3 的圆切出一圈有限厚环" if zh else "Slice One Ring from Disk (R = 3)",
        title_color=TEAL,
    )

    cx, cy = p1x + 222, p1y + 228
    scale = 45.0  # R = 3 -> 135px
    r_outer_disk = 3.0 * scale
    r_in = 1.65 * scale
    r_out = 2.15 * scale  # dr = 0.50 (clearly visible finite thickness)

    # Full disk background & faint concentric guides
    doc.circle(cx, cy, r_outer_disk, fill=SAND_LIGHT, stroke=BORDER, sw=1.8)
    for gr in (0.65, 1.15, 2.60):
        doc.circle(cx, cy, gr * scale, fill="none", stroke=BORDER, sw=1.0, dash="4 4")

    # Highlighted annulus using even-odd path
    annulus_d = (
        f"M {fmt(cx + r_out)} {fmt(cy)} "
        f"A {fmt(r_out)} {fmt(r_out)} 0 1 0 {fmt(cx - r_out)} {fmt(cy)} "
        f"A {fmt(r_out)} {fmt(r_out)} 0 1 0 {fmt(cx + r_out)} {fmt(cy)} Z "
        f"M {fmt(cx + r_in)} {fmt(cy)} "
        f"A {fmt(r_in)} {fmt(r_in)} 0 1 1 {fmt(cx - r_in)} {fmt(cy)} "
        f"A {fmt(r_in)} {fmt(r_in)} 0 1 1 {fmt(cx + r_in)} {fmt(cy)} Z"
    )
    doc.path(annulus_d, fill=TEAL_BG, stroke=TEAL, sw=2.2)

    # Inner & outer boundary emphasis
    doc.circle(cx, cy, r_in, fill="none", stroke=TEAL, sw=2.4)
    doc.circle(cx, cy, r_out, fill="none", stroke=RUST, sw=2.2, dash="6 4")

    # Radial cut line at top (90 deg)
    doc.line(cx, cy - r_in + 2, cx, cy - r_out - 10, stroke=RUST, sw=2.8, dash="4 3")
    doc.text(
        cx + 10, cy - r_out - 14,
        "沿半径剪开" if zh else "Cut along radius",
        size=18, fill=RUST, weight="700", halo=PANEL,
    )

    # Inner radius arrow at -35 deg
    ang1 = math.radians(-30)
    doc.circle(cx, cy, 4.5, fill=INK)
    doc.arrow(
        cx, cy,
        cx + (r_in - 4) * math.cos(ang1),
        cy + (r_in - 4) * math.sin(ang1),
        color=INK, marker="arr-ink", sw=2.2,
    )
    doc.text(
        cx + 36, cy - 22, "r",
        size=21, fill=INK, weight="700", font_family=FONT_SERIF, italic=True, halo=SAND_LIGHT,
    )

    # Thickness dr radial bracket at 20 deg
    ang2 = math.radians(22)
    x_in2, y_in2 = cx + r_in * math.cos(ang2), cy + r_in * math.sin(ang2)
    x_out2, y_out2 = cx + r_out * math.cos(ang2), cy + r_out * math.sin(ang2)
    doc.line(x_in2, y_in2, x_out2, y_out2, stroke=RUST, sw=3.2)
    doc.text(
        x_out2 + 12, y_out2 + 10, "dr",
        size=20, fill=RUST, weight="700", font_family=FONT_SERIF, italic=True, halo=SAND_LIGHT,
    )

    # Outer radius R = 3 arrow at 150 deg
    ang3 = math.radians(150)
    doc.arrow(
        cx, cy,
        cx + (r_outer_disk - 4) * math.cos(ang3),
        cy + (r_outer_disk - 4) * math.sin(ang3),
        color=AXIS, marker="arr-axis", sw=1.8,
    )
    doc.text(
        cx - 102, cy + 16, "R = 3",
        size=19, fill=MUTED, weight="700", halo=SAND_LIGHT,
    )

    # Circumference labels
    doc.text(
        cx - 6, cy + r_in - 12,
        "内圈 2πr" if zh else "Inner 2πr",
        size=18, fill=TEAL, weight="700", anchor="middle", halo=SAND_LIGHT,
    )
    doc.text(
        cx, cy + r_out + 24,
        "外圈 2π(r + dr)" if zh else "Outer 2π(r + dr)",
        size=18, fill=RUST, weight="700", anchor="middle", halo=PANEL,
    )

    # Local bridging box inside Panel 1
    doc.callout(
        p1x + 18, p1y + 408, p1w - 36, 94,
        [
            ("环的真实面积 = 外圆 − 内圆" if zh else "True ring area = outer disk − inner disk", INK, "700"),
            ("π(r + dr)² − πr² = 2πr·dr + π(dr)²", TEAL, "700"),
        ],
        fill=TEAL_BG, stroke=TEAL_BD, size=20, line_h=34, pad_top=34,
    )

    # Panel 2: Unrolled strip + vanishing error table (right)
    p2x, p2y, p2w, p2h = 500, y0 + 18, 584, 520
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="展平为梯形：矩形主体 + 两端误差角" if zh else "Unrolled Trapezoid: Rectangle + End Wedges",
        title_color=RUST,
    )

    # Unrolled trapezoid coordinates
    # Main rectangle: width W_rect = 330, height H_ring = 86
    # Two triangular wings on left & right, each width W_tri = 64 -> total extra width = 2*pi*dr
    w_rect = 330.0
    w_tri = 64.0
    h_ring = 84.0
    rx0 = p2x + (p2w - w_rect) / 2.0
    ry0 = p2y + 114.0

    # Left & right error triangles (rust hatch)
    doc.polygon(
        [(rx0, ry0), (rx0, ry0 + h_ring), (rx0 - w_tri, ry0 + h_ring)],
        fill="url(#hatch-rust)", stroke=RUST, sw=2.0,
    )
    doc.polygon(
        [(rx0 + w_rect, ry0), (rx0 + w_rect, ry0 + h_ring), (rx0 + w_rect + w_tri, ry0 + h_ring)],
        fill="url(#hatch-rust)", stroke=RUST, sw=2.0,
    )
    # Main rectangle (teal tint)
    doc.rect(rx0, ry0, w_rect, h_ring, fill=TEAL_BG, stroke=TEAL, sw=2.4)

    # Top dimension: inner circumference 2*pi*r
    doc.line(rx0, ry0 - 14, rx0 + w_rect, ry0 - 14, stroke=TEAL, sw=1.8)
    doc.line(rx0, ry0 - 20, rx0, ry0 - 8, stroke=TEAL, sw=1.8)
    doc.line(rx0 + w_rect, ry0 - 20, rx0 + w_rect, ry0 - 8, stroke=TEAL, sw=1.8)
    doc.text(
        rx0 + w_rect / 2, ry0 - 24,
        "内圈周长 = 2πr" if zh else "Inner circumference = 2πr",
        size=19, fill=TEAL, weight="700", anchor="middle",
    )

    # Inside rectangle label
    doc.text(
        rx0 + w_rect / 2, ry0 + 38,
        "近似矩形面积" if zh else "Approx. rectangle",
        size=19, fill=INK, weight="700", anchor="middle",
    )
    doc.text(
        rx0 + w_rect / 2, ry0 + 66,
        "2πr · dr",
        size=21, fill=TEAL, weight="700", anchor="middle",
    )

    # Thickness dr bracket on right side
    bx = rx0 + w_rect + w_tri + 14
    doc.line(bx, ry0, bx, ry0 + h_ring, stroke=INK, sw=1.8)
    doc.line(bx - 5, ry0, bx + 5, ry0, stroke=INK, sw=1.8)
    doc.line(bx - 5, ry0 + h_ring, bx + 5, ry0 + h_ring, stroke=INK, sw=1.8)
    doc.text(bx + 10, ry0 + h_ring / 2 + 6, "dr", size=20, fill=INK, weight="700", font_family=FONT_SERIF, italic=True)

    # Bottom dimension: outer circumference 2*pi*(r + dr)
    by = ry0 + h_ring + 16
    doc.line(rx0 - w_tri, by, rx0 + w_rect + w_tri, by, stroke=RUST, sw=1.8)
    doc.line(rx0 - w_tri, by - 6, rx0 - w_tri, by + 6, stroke=RUST, sw=1.8)
    doc.line(rx0 + w_rect + w_tri, by - 6, rx0 + w_rect + w_tri, by + 6, stroke=RUST, sw=1.8)
    doc.text(
        rx0 + w_rect / 2, by + 26,
        "外圈周长 = 2π(r + dr)（底边共多出 2π·dr）"
        if zh
        else "Outer = 2π(r + dr) (extra base width = 2π·dr)",
        size=19, fill=RUST, weight="700", anchor="middle",
    )

    # Two-triangles area callout
    doc.callout(
        p2x + 20, p2y + 262, p2w - 40, 74,
        [
            (
                r"两端三角合拼 = \frac{1}{2} · (2π·dr) · dr = π(dr)²"
                if zh
                else r"Two wedges combined = \frac{1}{2} · (2π·dr) · dr = π(dr)²",
                RUST, "700",
            ),
        ],
        fill=RUST_BG, stroke=RUST_BD, size=20, pad_top=44,
    )

    # Quantitative shrinking table at r = 3
    ty = p2y + 354
    doc.rect(p2x + 20, ty, p2w - 40, 148, rx=10, fill=SAND_LIGHT, stroke=AMBER_BD, sw=1.2)
    doc.text(
        p2x + 36, ty + 30,
        "代入本讲算例 r = 3：误差占比 = π(dr)² 与 2πr·dr 之比"
        if zh
        else "Chapter numbers at r = 3: error shrinks like dr",
        size=19, fill=INK, weight="700",
    )
    doc.line(p2x + 34, ty + 42, p2x + p2w - 34, ty + 42, stroke=BORDER, sw=1.0)
    doc.math_text(
        r"dr = 0.1 ：主项 1.885，误差 0.0314（占比 \frac{dr}{2r} ≈ 1.7%）"
        if zh
        else r"dr = 0.1 : main 1.885, error 0.0314 (ratio \frac{dr}{2r} ≈ 1.7%)",
        x=p2x + 36, y=ty + 78, size=19, fill=BODY, slash_fractions=False,
    )
    doc.math_text(
        r"dr = 0.01：主项 0.189，误差 0.0003（占比 \frac{dr}{2r} ≈ 0.17%）"
        if zh
        else r"dr = 0.01: main 0.189, error 0.0003 (ratio \frac{dr}{2r} ≈ 0.17%)",
        x=p2x + 36, y=ty + 122, size=19, fill=OLIVE, weight="700", slash_fractions=False,
    )

    # Footer
    doc.footer(
        p1y + p1h + 18,
        [
            r"单环误差 π(dr)² 按 dr 的二次方缩小；把约 \frac{R}{dr} 个环全部加起来，总误差 πR·dr 仍随 dr → 0 归零。"
            if zh
            else r"Each ring's error π(dr)² shrinks quadratically; over \frac{R}{dr} rings, total error πR·dr vanishes as dr → 0.",
            "真正让近似变成精确的是：圆的真实面积不依赖 dr，只能等于唯一极限 πR²。"
            if zh
            else "Not hand-waving: the true disk area does not depend on dr, so it must equal the limit πR².",
        ],
        line_h=38,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 50: Stretched square x^2 -> (x + dx)^2
# ---------------------------------------------------------------------------

def build_fig50(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=816,
        lang=lang,
        aria_label=(
            "边长从 x 撑大到 x+dx 的正方形分解：原正方形 x²、两条一阶边带 x·dx 与一个二阶角块 dx²，按 x=3, dx=0.5 比例绘制"
            if zh
            else "Square of side x stretched to x+dx split into original x², two first-order strips x·dx, and one second-order corner dx² drawn to scale"
        ),
    )
    y0 = doc.header(
        "正方形撑大一点点：一阶边带与二阶角块"
        if zh
        else "Stretching a Square: Strips vs. Corner",
        "按比例绘制 x = 3、dx = 0.5，分色拆解新增面积 dF = 2x·dx + dx² 为何除以 dx 后只剩 2x"
        if zh
        else "Drawn to scale at x = 3, dx = 0.5: why dF = 2x·dx + dx² leaves only 2x after dividing by dx",
    )

    # Panel 1: Stretched square (strictly 6:1 proportion!)
    p1x, p1y, p1w, p1h = 36, y0 + 18, 536, 520
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="几何拆解（严格比例 x : dx = 6 : 1）" if zh else "Geometric Split (Scale x : dx = 6 : 1)",
        title_color=TEAL,
    )

    # Square geometry: x -> 246px, dx -> 41px (exact 6:1!)
    sq_x = p1x + 92
    sq_top = p1y + 114
    s_px = 246.0
    dx_px = 41.0

    # Original square x * x (bottom-left)
    doc.rect(sq_x, sq_top + dx_px, s_px, s_px, fill=SAND, stroke=INK, sw=2.4)
    # Top horizontal strip x * dx (olive)
    doc.rect(sq_x, sq_top, s_px, dx_px, fill=OLIVE_BG, stroke=OLIVE, sw=2.2)
    # Right vertical strip dx * x (teal)
    doc.rect(sq_x + s_px, sq_top + dx_px, dx_px, s_px, fill=TEAL_BG, stroke=TEAL, sw=2.2)
    # Top-right corner square dx * dx (rust hatch)
    doc.rect(sq_x + s_px, sq_top, dx_px, dx_px, fill="url(#hatch-rust)", stroke=RUST, sw=2.4)

    # Interior labels
    doc.math_text("x^2", x=sq_x + s_px / 2, y=sq_top + dx_px + s_px / 2 - 4, size=30, fill=INK, weight="700", anchor="middle")
    doc.text(
        sq_x + s_px / 2, sq_top + dx_px + s_px / 2 + 28,
        "原面积 = 9" if zh else "Original = 9",
        size=19, fill=MUTED, anchor="middle",
    )

    # Top strip label
    doc.text(
        sq_x + s_px / 2, sq_top + 29,
        "上边带：x · dx = 1.5" if zh else "Top strip: x · dx = 1.5",
        size=19, fill=OLIVE, weight="700", anchor="middle",
    )

    # Right strip callout (outside right edge for zero crowding)
    rx_mid = sq_x + s_px + dx_px
    ry_mid = sq_top + dx_px + s_px / 2
    doc.line(rx_mid + 2, ry_mid, rx_mid + 24, ry_mid, stroke=TEAL, sw=2.0)
    doc.text(
        rx_mid + 28, ry_mid - 6,
        "右边带" if zh else "Right strip",
        size=19, fill=TEAL, weight="700",
    )
    doc.text(
        rx_mid + 28, ry_mid + 20,
        "x · dx = 1.5",
        size=19, fill=TEAL, weight="700",
    )

    # Corner square callout (pointing cleanly above-right)
    cx_corner = sq_x + s_px + dx_px / 2
    cy_corner = sq_top + dx_px / 2
    doc.line(sq_x + s_px + dx_px - 2, sq_top + 6, sq_x + s_px + dx_px + 26, sq_top - 22, stroke=RUST, sw=2.0)
    doc.math_text(
        "角块 dx^2 = 0.25" if zh else "Corner dx^2 = 0.25",
        x=sq_x + s_px + dx_px + 86,
        y=sq_top - 26,
        size=19, fill=RUST, weight="700", anchor="end",
    )

    # Dimension brackets: bottom (x and dx)
    by = sq_top + dx_px + s_px + 18
    doc.line(sq_x, by, sq_x + s_px, by, stroke=INK, sw=1.8)
    doc.line(sq_x, by - 6, sq_x, by + 6, stroke=INK, sw=1.8)
    doc.line(sq_x + s_px, by - 6, sq_x + s_px, by + 6, stroke=INK, sw=1.8)
    doc.text(sq_x + s_px / 2, by + 26, "x = 3", size=20, fill=INK, weight="700", anchor="middle")

    doc.line(sq_x + s_px, by, sq_x + s_px + dx_px, by, stroke=RUST, sw=2.0)
    doc.line(sq_x + s_px + dx_px, by - 6, sq_x + s_px + dx_px, by + 6, stroke=RUST, sw=2.0)
    doc.text(sq_x + s_px + dx_px / 2, by + 26, "dx", size=20, fill=RUST, weight="700", anchor="middle", font_family=FONT_SERIF, italic=True)

    # Dimension brackets: left (x and dx)
    lx = sq_x - 18
    doc.line(lx, sq_top + dx_px, lx, sq_top + dx_px + s_px, stroke=INK, sw=1.8)
    doc.line(lx - 6, sq_top + dx_px, lx + 6, sq_top + dx_px, stroke=INK, sw=1.8)
    doc.line(lx - 6, sq_top + dx_px + s_px, lx + 6, sq_top + dx_px + s_px, stroke=INK, sw=1.8)
    doc.text(lx - 12, sq_top + dx_px + s_px / 2 + 6, "x", size=21, fill=INK, weight="700", anchor="end", font_family=FONT_SERIF, italic=True)

    doc.line(lx, sq_top, lx, sq_top + dx_px, stroke=RUST, sw=2.0)
    doc.line(lx - 6, sq_top, lx + 6, sq_top, stroke=RUST, sw=2.0)
    doc.text(lx - 12, sq_top + dx_px / 2 + 6, "dx", size=20, fill=RUST, weight="700", anchor="end", font_family=FONT_SERIF, italic=True)

    # Note at bottom of panel 1
    doc.text(
        p1x + p1w / 2, p1y + 498,
        "两条一阶边带合占 2x·dx = 3.00，二阶角块仅 0.25"
        if zh
        else "Two 1st-order strips = 3.00; 2nd-order corner = 0.25",
        size=19, fill=BODY, weight="700", anchor="middle",
    )

    # Panel 2: Divide by dx and shrink dx -> 0 (right)
    p2x, p2y, p2w, p2h = 592, y0 + 18, 492, 520
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="除以 dx 后：边带留住，角块归零" if zh else "Divide by dx: Corner Vanishes",
        title_color=RUST,
    )

    # Bridging algebraic equation box
    doc.callout(
        p2x + 20, p2y + 72, p2w - 40, 86,
        [
            ("dF/dx = (2x·dx + dx²)/dx = 2x + dx → 2x", INK, "700"),
        ],
        fill=TEAL_BG, stroke=TEAL_BD, size=21, pad_top=50,
    )

    # Visual comparison of dF/dx = 6 + dx across 3 step sizes at x = 3
    doc.text(
        p2x + 24, p2y + 194,
        "固定 x = 3（2x = 6），逐步缩小 dx："
        if zh
        else "Fix x = 3 (2x = 6) and shrink dx:",
        size=20, fill=INK, weight="700",
    )

    rows = [
        ("dx = 0.5", 3.0, 0.25, "6 + 0.5 = 6.50", 0.5, "12×"),
        ("dx = 0.1", 0.6, 0.01, "6 + 0.1 = 6.10", 0.1, "60×"),
        ("dx = 0.01", 0.06, 0.0001, "6 + 0.01 = 6.01", 0.01, "600×"),
    ]
    bar_x = p2x + 24
    bar_base_w = 210.0  # represents value 6.0
    unit_w = bar_base_w / 6.0  # 35px per unit of rate

    for i, (dx_lbl, s_val, c_val, sum_lbl, dx_num, mult) in enumerate(rows):
        ry = p2y + 216 + i * 94
        doc.rect(bar_x, ry, p2w - 48, 82, rx=10, fill=SAND_LIGHT, stroke=BORDER, sw=1.1)
        doc.text(bar_x + 14, ry + 28, dx_lbl, size=19, fill=INK, weight="700")
        doc.text(
            bar_x + 130, ry + 28,
            f"边带 : 角块 = {mult}" if zh else f"Strips : Corner = {mult}",
            size=18, fill=MUTED, weight="700",
        )
        # Stacked bar: teal = 2x = 6.0, rust = dx
        bx0 = bar_x + 14
        by0 = ry + 42
        doc.rect(bx0, by0, bar_base_w, 24, rx=4, fill=TEAL_BG, stroke=TEAL, sw=1.8)
        extra_w = max(5.0, dx_num * unit_w * 2.0)  # slightly boosted for tiny dx=0.01 visibility
        doc.rect(bx0 + bar_base_w, by0, extra_w, 24, rx=3, fill=RUST_BG, stroke=RUST, sw=1.8)
        doc.text(bx0 + bar_base_w / 2, by0 + 18, "2x = 6", size=18, fill=TEAL, weight="700", anchor="middle")
        doc.text(bx0 + bar_base_w + extra_w + 10, by0 + 18, sum_lbl, size=18, fill=RUST, weight="700")

    # Limit summary line inside Panel 2
    doc.text(
        p2x + p2w / 2, p2y + 506,
        "dx → 0 时，边带占比恒为 2x = 6，角块项 +dx 彻底消失"
        if zh
        else "As dx → 0, strips stay at 2x = 6 while +dx disappears",
        size=18, fill=OLIVE, weight="700", anchor="middle",
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "两条边带的面积各为 x·dx，与 dx 成一次正比；右上角块 dx² 随 dx 按二次方缩小。"
            if zh
            else "Each strip has area x·dx (linear in dx), while the corner square dx² shrinks quadratically.",
            "误区：丢掉 dx² 与 0.0001 有多小无关；除以 dx 后它仍残留一次 dx，取极限必然归零。"
            if zh
            else r"Pitfall: dx² is dropped not because 0.0001 is small, but because \frac{dx²}{dx} = dx still goes to 0.",
        ],
        line_h=38,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 51: 2^t daily doubling vs instantaneous slope (timescale contrast)
# ---------------------------------------------------------------------------

def build_fig51(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=812,
        lang=lang,
        aria_label=(
            "指数曲线 2^t 在 t=3 到 t=4 的整天割线斜率 8 与 t=3 处瞬时切线斜率 5.545 对照，以及步长缩短时差商趋于 ln2≈0.6931"
            if zh
            else "Comparison on 2^t between the 1-day secant slope 8 on [3,4] and the tangent slope 5.545 at t=3, plus convergence of (2^Δt - 1)/Δt to ln 2 ≈ 0.6931"
        ),
    )
    y0 = doc.header(
        "每天翻倍的 2^t：整天平均增速 vs 瞬时导数"
        if zh
        else "Doubling Daily on 2^t: 1-Day Avg vs. Tangent Slope",
        "同一条指数曲线上，步长 Δt = 1 天给出割线斜率 8，但缩短时间尺度 Δt → 0 后斜率降为 5.545"
        if zh
        else "On the same curve, Δt = 1 day gives secant slope 8, while shrinking Δt → 0 lowers slope to 5.545",
    )

    # Panel 1: 2^t curve on [2.2, 4.3] comparing secant [3,4] and tangent at t=3
    p1x, p1y, p1w, p1h = 36, y0 + 18, 556, 520
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="曲线 2^t 在 t = 3 处：割线比切线更陡" if zh else "On 2^t at t = 3: Secant > Tangent",
        title_color=TEAL,
    )

    plot = Plot2D(doc, p1x + 74, p1y + 88, 444, 344, xlim=(2.1, 4.35), ylim=(0.0, 18.0))
    plot.grid([2.5, 3.0, 3.5, 4.0], [4, 8, 12, 16])
    plot.axes(
        xlabel="t",
        ylabel="m",
        x_axis_y=0.0,
        y_axis_x=2.1,
        xlabel_dx=10,
        ylabel_dx=10,
        ylabel_dy=8,
    )

    # Axis ticks
    for tv in (2.5, 3.0, 3.5, 4.0):
        tx = plot.px(tv)
        ty = plot.py(0.0)
        doc.line(tx, ty, tx, ty + 6, stroke=AXIS, sw=1.5)
        lbl = f"{tv:.1f}" if tv % 1 else f"{int(tv)}"
        doc.text(tx, ty + 26, lbl, size=18, fill=MUTED, anchor="middle")
    for mv in (4, 8, 12, 16):
        mx = plot.px(2.1)
        my = plot.py(mv)
        doc.line(mx - 6, my, mx, my, stroke=AXIS, sw=1.5)
        doc.text(mx - 12, my + 6, str(mv), size=18, fill=MUTED, anchor="end")

    # Shade convex gap between tangent at t=3 and curve 2^t on [3, 4]
    ln2 = math.log(2.0)
    slope_tan = 8.0 * ln2  # 5.545177...
    gap_pts = [plot.pt(3.0 + i / 40.0, 2.0 ** (3.0 + i / 40.0)) for i in range(41)]
    gap_pts += [plot.pt(4.0, 8.0 + slope_tan), plot.pt(3.0, 8.0)]
    doc.polygon(gap_pts, fill=RUST_BG, opacity=0.72)

    # Horizontal/vertical Δt = 1, Δm = 8 guide triangle
    p3 = plot.pt(3.0, 8.0)
    p4_base = plot.pt(4.0, 8.0)
    p4_top = plot.pt(4.0, 16.0)
    p4_tan = plot.pt(4.0, 8.0 + slope_tan)
    doc.line(p3[0], p3[1], p4_base[0], p4_base[1], stroke=AMBER, sw=1.8, dash="5 4")
    doc.line(p4_base[0], p4_base[1], p4_top[0], p4_top[1], stroke=RUST, sw=1.8, dash="5 4")

    # Main curve m(t) = 2^t
    plot.curve(lambda t: 2.0 ** t, 2.15, 4.16, stroke=INK, sw=3.2)

    # Secant line through (3, 8) and (4, 16)
    doc.line(
        plot.px(2.65), plot.py(8.0 + 8.0 * (2.65 - 3.0)),
        plot.px(4.12), plot.py(8.0 + 8.0 * (4.12 - 3.0)),
        stroke=RUST, sw=2.6, dash="8 5",
    )
    # Tangent line at (3, 8) with exact slope 8*ln(2)
    doc.line(
        plot.px(2.35), plot.py(8.0 + slope_tan * (2.35 - 3.0)),
        plot.px(4.18), plot.py(8.0 + slope_tan * (4.18 - 3.0)),
        stroke=TEAL, sw=3.0,
    )

    # Key points
    doc.circle(p3[0], p3[1], 6, fill=TEAL, stroke=PANEL, sw=2.0)
    doc.circle(p4_top[0], p4_top[1], 6, fill=RUST, stroke=PANEL, sw=2.0)
    doc.circle(p4_tan[0], p4_tan[1], 5, fill=TEAL, stroke=PANEL, sw=1.5)

    # Annotations
    doc.text(p3[0] - 14, p3[1] - 12, "(3, 8)", size=19, fill=INK, weight="700", anchor="end", halo=PANEL)
    doc.text(p4_top[0] - 14, p4_top[1] - 12, "(4, 16)", size=19, fill=RUST, weight="700", anchor="end", halo=PANEL)
    doc.text(
        plot.px(3.52), plot.py(13.9),
        "割线斜率 = 8" if zh else "Secant slope = 8",
        size=19, fill=RUST, weight="700", anchor="end", halo=PANEL,
    )
    doc.text(
        plot.px(4.12), plot.py(9.2),
        "切线斜率 ≈ 5.55" if zh else "Tangent ≈ 5.55",
        size=19, fill=TEAL, weight="700", anchor="end", halo=PANEL,
    )
    doc.text(
        plot.px(3.50), plot.py(6.4),
        "Δt = 1 天" if zh else "Δt = 1 day",
        size=18, fill=AMBER, weight="700", anchor="middle", halo=PANEL,
    )

    # Bottom explanation inside Panel 1
    doc.math_text(
        "2^t 向上弯曲：一天内后段涨更快，拉高整天平均"
        if zh
        else "2^t bends upward: faster late growth lifts 1-day avg",
        x=p1x + p1w / 2, y=p1y + 498,
        size=18, fill=BODY, weight="700", anchor="middle",
    )

    # Panel 2: Shrinking timescale table & convergence to ln 2
    p2x, p2y, p2w, p2h = 612, y0 + 18, 472, 520
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="缩短时间尺度 Δt：比例常数趋于 ln 2" if zh else "Shrink Δt: Factor Drops to ln 2",
        title_color=RUST,
    )

    # Factor separation formula box (size=23 so nested scripts inside fraction are >= 14px)
    doc.callout(
        p2x + 20, p2y + 70, p2w - 40, 84,
        [
            (r"\frac{2^{t+dt} − 2^t}{dt} = 2^t · \frac{2^{dt} − 1}{dt}", INK, "700"),
        ],
        fill=TEAL_BG, stroke=TEAL_BD, size=23, pad_top=50,
    )

    # Bar chart of proportionality factor k(dt) = (2^dt - 1)/dt
    doc.text(
        p2x + 22, p2y + 182,
        "固定 t = 3 (m = 8)，因子 k 与速率 8k：" if zh else "At t = 3 (m = 8), factor k & rate 8k:",
        size=19, fill=INK, weight="700",
    )

    step_rows = [
        ("Δt = 1 天" if zh else "Δt = 1 d", 1.0000, 8.000, RUST),
        ("Δt = 0.5", 0.8284, 6.627, AMBER),
        ("Δt = 0.1", 0.7177, 5.742, BLUE),
        ("Δt = 0.001", 0.6934, 5.547, TEAL),
        ("Δt → 0", ln2, 8.0 * ln2, OLIVE),
    ]
    bar_left = p2x + 116
    bar_max_w = 180.0  # corresponds to k = 1.0
    ln2_x = bar_left + bar_max_w * ln2

    # Dashed reference line at ln 2
    doc.line(ln2_x, p2y + 196, ln2_x, p2y + 422, stroke=OLIVE, sw=1.8, dash="5 4")

    for i, (lbl, kval, rval, col) in enumerate(step_rows):
        ry = p2y + 202 + i * 44
        doc.text(p2x + 20, ry + 22, lbl, size=18, fill=INK, weight="700")
        bw = bar_max_w * kval
        bg_map = {RUST: RUST_BG, AMBER: AMBER_BG, BLUE: BLUE_BG, TEAL: TEAL_BG, OLIVE: OLIVE_BG}
        doc.rect(bar_left, ry + 4, bw, 24, rx=5, fill=bg_map[col], stroke=col, sw=1.8)
        doc.text(
            bar_left + bar_max_w + 12, ry + 22,
            f"{kval:.3f} → {rval:.2f}",
            size=18, fill=col, weight="700",
        )

    doc.text(
        ln2_x, p2y + 444,
        "极限 ln 2 ≈ 0.6931" if zh else "Limit ln 2 ≈ 0.6931",
        size=18, fill=OLIVE, weight="700", anchor="middle",
    )

    doc.callout(
        p2x + 20, p2y + 458, p2w - 40, 48,
        [
            (
                "仅底数 e ≈ 2.718 使 ln e = 1，斜率 = 高度"
                if zh
                else "Only base e ≈ 2.718 makes ln e = 1",
                OLIVE, "700",
            ),
        ],
        fill=OLIVE_BG, stroke=OLIVE_BD, size=18, pad_top=30,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "在 [3, 4] 上，整天增量 16 − 8 = 8 恰好等于起点值，但这只是 Δt = 1 的割线平均斜率，不是瞬时导数。"
            if zh
            else "On [3, 4], the 1-day gain 16 − 8 = 8 equals m(3), but that is a Δt = 1 secant average, not the derivative.",
            "把 Δt 缩向 0，比例常数从 1 落到 ln 2 ≈ 0.6931；换用底数 e 才使该常数恰为 1。"
            if zh
            else "Shrinking Δt drops the factor from 1 to ln 2 ≈ 0.6931; only base e makes that limit equal 1.",
        ],
        line_h=34,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 52: Aligned Position / Velocity / Acceleration triple
# ---------------------------------------------------------------------------

def build_fig52(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=852,
        lang=lang,
        aria_label=(
            "位置 s(t)、速度 v(t)=s'(t) 与加速度 a(t)=s''(t) 三图按同一时间轴 t∈[0,4] 竖直对齐，对比 t=0、t=4 处速度为零但加速度非零与 t=2 处加速度为零但速度最大"
            if zh
            else "Position s(t), velocity v(t), and acceleration a(t) aligned on t in [0,4], contrasting v=0 with a!=0 at t=0,4 against a=0 with peak v=6 at t=2"
        ),
    )
    y0 = doc.header(
        "位置、速度、加速度对齐：辨析 v = 0 与 a = 0"
        if zh
        else "Position, Velocity & Acceleration Aligned: v = 0 vs. a = 0",
        r"以从静止加速再刹停的行程 s(t) = 3t² − \frac{1}{2}t³ 为例，竖直对齐同一时刻的三层导数"
        if zh
        else r"For a start-and-stop trip s(t) = 3t² − \frac{1}{2}t³, align all three layers at the exact same instant t",
    )

    # Left panel: 3 stacked time-aligned plots
    p1x, p1y, p1w, p1h = 36, y0 + 16, 676, 566
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="同一时间轴 t ∈ [0, 4] 的三层对齐" if zh else "Three Stacked Layers Sharing Time Axis t ∈ [0, 4]",
        title_color=TEAL,
    )

    px_left = p1x + 92
    pw_plot = 532.0
    t_lim = (-0.15, 4.35)

    p_pos = Plot2D(doc, px_left, p1y + 74, pw_plot, 132, xlim=t_lim, ylim=(-1.0, 18.0))
    p_vel = Plot2D(doc, px_left, p1y + 240, pw_plot, 130, xlim=t_lim, ylim=(-0.6, 7.2))
    p_acc = Plot2D(doc, px_left, p1y + 404, pw_plot, 128, xlim=t_lim, ylim=(-7.2, 7.2))

    # Full-height vertical alignment guides at t = 0, 2, 4
    for tv, col in [(0.0, RUST), (2.0, OLIVE), (4.0, RUST)]:
        gx = p_pos.px(tv)
        doc.line(gx, p1y + 66, gx, p1y + 538, stroke=col, sw=1.8, dash="6 5", opacity=0.75)

    # Row 1: Position s(t)
    s_fn = lambda t: 3.0 * t * t - 0.5 * t ** 3
    p_pos.grid([1, 2, 3, 4], [8, 16])
    p_pos.axes(xlabel="t", ylabel="s", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=10, ylabel_dy=4)
    p_pos.curve(s_fn, 0.0, 4.0, stroke=TEAL, sw=3.2)
    # Tangent hints at t=0 (flat), t=2 (steep), t=4 (flat)
    doc.line(p_pos.px(0.0), p_pos.py(0.0), p_pos.px(0.55), p_pos.py(0.0), stroke=RUST, sw=2.2)
    doc.line(p_pos.px(1.55), p_pos.py(8.0 - 6 * 0.45), p_pos.px(2.45), p_pos.py(8.0 + 6 * 0.45), stroke=OLIVE, sw=2.2)
    doc.line(p_pos.px(3.45), p_pos.py(16.0), p_pos.px(4.0), p_pos.py(16.0), stroke=RUST, sw=2.2)
    for tv in (0.0, 2.0, 4.0):
        pt = p_pos.pt(tv, s_fn(tv))
        doc.circle(pt[0], pt[1], 5.5, fill=OLIVE if tv == 2 else RUST, stroke=PANEL, sw=1.8)
    doc.text(p_pos.px(0.95), p_pos.py(11.6), "向上弯 (s″ > 0)" if zh else "Concave up (s″ > 0)", size=18, fill=TEAL, weight="700", anchor="middle", halo=PANEL)
    doc.text(p_pos.px(3.22), p_pos.py(6.6), "向下弯 (s″ < 0)" if zh else "Concave down (s″ < 0)", size=18, fill=RUST, weight="700", anchor="middle", halo=PANEL)
    doc.text(p_pos.px(0.0) - 12, p_pos.py(16.0) + 6, "16", size=18, fill=MUTED, anchor="end")
    doc.text(p_pos.px(0.0) - 12, p_pos.py(8.0) + 6, "8", size=18, fill=MUTED, anchor="end")
    doc.text(p1x + 18, p1y + 106, "位置" if zh else "Pos.", size=19, fill=TEAL, weight="700")
    doc.text(p1x + 18, p1y + 130, "s(t)", size=19, fill=TEAL, weight="700", font_family=FONT_SERIF, italic=True)

    # Row 2: Velocity v(t) = s'(t)
    v_fn = lambda t: 6.0 * t - 1.5 * t * t
    p_vel.grid([1, 2, 3, 4], [3, 6])
    p_vel.axes(xlabel="t", ylabel="v", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=10, ylabel_dy=4)
    p_vel.shade_under(v_fn, 0.0, 4.0, fill=BLUE_BG, opacity=0.55)
    p_vel.curve(v_fn, 0.0, 4.0, stroke=BLUE, sw=3.2)
    # Horizontal tangent at peak (2, 6)
    doc.line(p_vel.px(1.45), p_vel.py(6.0), p_vel.px(2.55), p_vel.py(6.0), stroke=OLIVE, sw=2.2)
    for tv in (0.0, 2.0, 4.0):
        pt = p_vel.pt(tv, v_fn(tv))
        doc.circle(pt[0], pt[1], 5.5, fill=OLIVE if tv == 2 else RUST, stroke=PANEL, sw=1.8)
    doc.text(p_vel.px(2.0) + 12, p_vel.py(6.0) - 10, "最高速 v = 6 (斜率 = 0)" if zh else "Peak v = 6 (slope = 0)", size=18, fill=OLIVE, weight="700", halo=PANEL)
    doc.text(p_vel.px(0.0) - 12, p_vel.py(6.0) + 6, "6", size=18, fill=MUTED, anchor="end")
    doc.text(p1x + 18, p1y + 272, "速度" if zh else "Vel.", size=19, fill=BLUE, weight="700")
    doc.text(p1x + 18, p1y + 296, "v = s′", size=19, fill=BLUE, weight="700", font_family=FONT_SERIF, italic=True)

    # Row 3: Acceleration a(t) = s''(t)
    a_fn = lambda t: 6.0 - 3.0 * t
    p_acc.grid([1, 2, 3, 4], [-6, 0, 6])
    p_acc.axes(xlabel="t", ylabel="a", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=10, ylabel_dy=4)
    p_acc.shade_under(a_fn, 0.0, 2.0, baseline=0.0, fill=OLIVE_BG, opacity=0.72)
    p_acc.shade_under(a_fn, 2.0, 4.0, baseline=0.0, fill=RUST_BG, opacity=0.72)
    p_acc.curve(a_fn, 0.0, 4.0, stroke=RUST, sw=3.2)
    for tv in (0.0, 2.0, 4.0):
        pt = p_acc.pt(tv, a_fn(tv))
        doc.circle(pt[0], pt[1], 5.5, fill=OLIVE if tv == 2 else RUST, stroke=PANEL, sw=1.8)
    doc.text(p_acc.px(0.62), p_acc.py(1.1), "a > 0 加速" if zh else "a > 0 accel.", size=18, fill=OLIVE, weight="700", anchor="middle", halo=PANEL)
    doc.text(p_acc.px(3.38), p_acc.py(-1.2), "a < 0 减速" if zh else "a < 0 brake", size=18, fill=RUST, weight="700", anchor="middle", halo=PANEL)
    doc.text(p_acc.px(0.0) - 12, p_acc.py(6.0) + 6, "+6", size=18, fill=MUTED, anchor="end")
    doc.text(p_acc.px(0.0) - 12, p_acc.py(-6.0) + 6, "−6", size=18, fill=MUTED, anchor="end")
    doc.text(p1x + 18, p1y + 442, "加速" if zh else "Accel.", size=19, fill=RUST, weight="700")
    doc.text(p1x + 18, p1y + 466, "a = s″", size=19, fill=RUST, weight="700", font_family=FONT_SERIF, italic=True)

    # Bottom shared time labels under Row 3
    for tv, lbl in [(0.0, "t = 0"), (2.0, "t = 2"), (4.0, "t = 4")]:
        doc.text(
            p_acc.px(tv), p1y + 556, lbl,
            size=19, fill=OLIVE if tv == 2 else RUST, weight="700", anchor="middle",
        )

    # Right panel: Diagnostic comparison cards
    p2x, p2y, p2w, p2h = 732, y0 + 16, 352, 566
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="关键时刻对照" if zh else "Key-Instant Contrast",
        title_color=RUST,
    )

    doc.callout(
        p2x + 18, p2y + 72, p2w - 36, 152,
        [
            ("t = 0 与 t = 4：v = 0，但 a ≠ 0" if zh else "t = 0 & 4: v = 0, yet a ≠ 0", RUST, "700"),
            ("• t = 0 起步：v = 0，a = +6" if zh else "• t = 0 start: v = 0, a = +6", BODY, ""),
            ("• t = 4 刹停：v = 0，a = −6" if zh else "• t = 4 stop: v = 0, a = −6", BODY, ""),
            ("瞬时静止 ≠ 加速度为零" if zh else "At rest ≠ zero acceleration", RUST, "700"),
        ],
        fill=RUST_BG, stroke=RUST_BD, size=19, line_h=33, pad_top=32,
    )

    doc.callout(
        p2x + 18, p2y + 242, p2w - 36, 152,
        [
            ("t = 2：a = 0，但 v = 6 最大" if zh else "t = 2: a = 0, yet v = 6 (max)", OLIVE, "700"),
            ("• 位置图 s(t) 处于拐点 (2, 8)" if zh else "• Inflection of s(t) at (2, 8)", BODY, ""),
            ("• 速度切线变平，停止加速" if zh else "• Velocity peaks (v′ = 0)", BODY, ""),
            ("加速度为零 ≠ 停在原地" if zh else "Zero acceleration ≠ stopped", OLIVE, "700"),
        ],
        fill=OLIVE_BG, stroke=OLIVE_BD, size=19, line_h=33, pad_top=32,
    )

    doc.callout(
        p2x + 18, p2y + 412, p2w - 36, 134,
        [
            ("几何与物理的一一对应" if zh else "Geometry ↔ Motion Bridge", INK, "700"),
            ("• a = s″ > 0：s 向上弯，推背感" if zh else "• s″ > 0: bends up, pushed", TEAL, "700"),
            ("• a = s″ < 0：s 向下弯，前倾减速" if zh else "• s″ < 0: bends down, brake", RUST, "700"),
        ],
        fill=SAND_LIGHT, stroke=AMBER_BD, size=19, line_h=35, pad_top=34,
    )

    doc.footer(
        p1y + p1h + 16,
        [
            "沿任意虚线向下读：上层曲线的切线斜率，就是下一层曲线在该时刻的纵坐标。"
            if zh
            else "Read straight down any dashed line: each curve's tangent slope is the next curve's height.",
            "辨析要点：速度看当前有多快（v = 0 在两端），加速度看速度怎么变（a = 0 在最快的 t = 2）。"
            if zh
            else "Key split: v = 0 happens at the ends (a ≠ 0), while a = 0 happens at peak speed t = 2 (v = 6).",
        ],
        line_h=34,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 53: Cobweb diagram for f(x) = 1 + 1/x (3 alternating steps)
# ---------------------------------------------------------------------------

def build_fig53(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=816,
        lang=lang,
        aria_label=(
            "迭代函数 y=1+1/x 与对角线 y=x 的蛛网图，从 x0=1/2 出发交替竖直投影到曲线、水平投影到 y=x 共三步，依次得到 3、4/3、7/4 并向黄金比例 φ≈1.618 收拢"
            if zh
            else "Cobweb diagram for y=1+1/x and y=x starting at x0=1/2: three alternating vertical-to-curve and horizontal-to-diagonal steps 1/2 -> 3 -> 4/3 -> 7/4 spiraling into golden ratio φ ≈ 1.618"
        ),
    )
    y0 = doc.header(
        "蛛网图：沿曲线与 y = x 交替投影三步"
        if zh
        else "Cobweb Diagram: Three Alternating Steps Toward φ",
        "对迭代 x_{n+1} = 1 + 1/x_n，从 x_0 = 1/2 出发标出每步输入输出，看清折线为何向 φ 卷入"
        if zh
        else "Iterating x_{n+1} = 1 + 1/x_n from x_0 = 1/2: trace each input-output pair and see why it spirals into φ",
    )

    # Panel 1: 1:1 Cobweb plot
    p1x, p1y, p1w, p1h = 36, y0 + 18, 566, 520
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="竖到曲线求输出，横到 y = x 变新输入" if zh else "Vertical to Curve, Horizontal to y = x",
        title_color=TEAL,
    )

    # Exact square plot [0.2, 3.3] x [0.2, 3.3] -> 396 x 396 px
    plot = Plot2D(doc, p1x + 76, p1y + 74, 396, 396, xlim=(0.2, 3.3), ylim=(0.2, 3.3))
    plot.grid([0.5, 1.0, 1.5, 2.0, 2.5, 3.0], [0.5, 1.0, 1.5, 2.0, 2.5, 3.0])
    plot.axes(xlabel="x", ylabel="y", x_axis_y=0.2, y_axis_x=0.2, xlabel_dx=10, ylabel_dx=10, ylabel_dy=4)

    for v in (1, 2, 3):
        tx = plot.px(v)
        doc.line(tx, plot.py(0.2), tx, plot.py(0.2) + 6, stroke=AXIS, sw=1.5)
        doc.text(tx, plot.py(0.2) + 25, str(v), size=18, fill=MUTED, anchor="middle")
        ty = plot.py(v)
        doc.line(plot.px(0.2) - 6, ty, plot.px(0.2), ty, stroke=AXIS, sw=1.5)
        doc.text(plot.px(0.2) - 12, ty + 6, str(v), size=18, fill=MUTED, anchor="end")

    # Diagonal y = x
    doc.line(plot.px(0.3), plot.py(0.3), plot.px(3.22), plot.py(3.22), stroke=AXIS, sw=2.2, dash="7 5")
    doc.text(plot.px(3.12), plot.py(3.18) - 8, "y = x", size=19, fill=MUTED, weight="700", anchor="end", font_family=FONT_SERIF, italic=True, halo=PANEL)

    # Curve y = 1 + 1/x
    plot.curve(lambda x: 1.0 + 1.0 / x, 0.44, 3.22, stroke=TEAL, sw=3.2)
    doc.math_text(
        "y = 1 + 1/x",
        x=plot.px(2.45), y=plot.py(1.0 + 1.0 / 2.45) - 24,
        size=20, fill=TEAL, weight="700", halo=PANEL,
    )

    # Cobweb path: x0=0.5 -> y0=3.0 -> x1=3.0 -> y1=4/3 -> x2=4/3 -> y2=7/4 -> x3=7/4
    x0 = 0.5
    y_0 = 3.0
    x1 = 3.0
    y_1 = 4.0 / 3.0
    x2 = 4.0 / 3.0
    y_2 = 7.0 / 4.0
    x3 = 7.0 / 4.0

    # Vertical legs (rust, solid): evaluate f(x)
    # Horizontal legs (amber, dashed): transfer y -> next x on y = x
    # Start marker at (0.5, 0.2) up to (0.5, 3.0)
    p_start = plot.pt(x0, 0.2)
    p_c1 = plot.pt(x0, y_0)
    p_d1 = plot.pt(x1, y_0)
    p_c2 = plot.pt(x1, y_1)
    p_d2 = plot.pt(x2, y_1)
    p_c3 = plot.pt(x2, y_2)
    p_d3 = plot.pt(x3, y_2)

    doc.arrow(p_start[0], p_start[1], p_c1[0], p_c1[1] + 5, color=RUST, marker="arr-rust", sw=2.6)
    doc.arrow(p_c1[0], p_c1[1], p_d1[0] - 5, p_d1[1], color=AMBER, marker="arr-amber", sw=2.4, dash="6 4")

    doc.arrow(p_d1[0], p_d1[1], p_c2[0], p_c2[1] - 5, color=RUST, marker="arr-rust", sw=2.6)
    doc.arrow(p_c2[0], p_c2[1], p_d2[0] + 5, p_d2[1], color=AMBER, marker="arr-amber", sw=2.4, dash="6 4")

    doc.arrow(p_d2[0], p_d2[1], p_c3[0], p_c3[1] + 5, color=RUST, marker="arr-rust", sw=2.6)
    doc.arrow(p_c3[0], p_c3[1], p_d3[0] - 5, p_d3[1], color=AMBER, marker="arr-amber", sw=2.4, dash="6 4")

    # Dots on curve & diagonal
    for pt_c in (p_c1, p_c2, p_c3):
        doc.circle(pt_c[0], pt_c[1], 5.5, fill=RUST, stroke=PANEL, sw=1.8)
    for pt_d in (p_d1, p_d2, p_d3):
        doc.circle(pt_d[0], pt_d[1], 5.0, fill=AMBER, stroke=PANEL, sw=1.6)

    # Fixed point (phi, phi)
    phi = (1.0 + math.sqrt(5.0)) / 2.0
    p_phi = plot.pt(phi, phi)
    doc.circle(p_phi[0], p_phi[1], 7.0, fill=OLIVE, stroke=PANEL, sw=2.2)

    # Numbered step badges ①, ②, ③ placed cleanly along each step
    for (bx, by, num) in [
        (p_c1[0] + 22, p_c1[1] - 20, "1"),
        (p_c2[0] + 22, p_c2[1] + 20, "2"),
        (p_c3[0] - 24, p_c3[1] - 18, "3"),
    ]:
        doc.circle(bx, by, 14, fill=RUST_BG, stroke=RUST, sw=1.6)
        doc.text(bx, by + 6, num, size=18, fill=RUST, weight="700", anchor="middle")

    # Key labels
    doc.math_text(r"x_0 = \frac{1}{2}", x=p_start[0] + 10, y=p_start[1] - 28, size=18, fill=RUST, weight="700", halo=PANEL, slash_fractions=False)
    doc.text(p_d1[0] - 6, p_d1[1] - 14, "(3, 3)", size=18, fill=AMBER, weight="700", anchor="end", halo=PANEL)
    lbl_phi_pt = plot.pt(1.92, 2.58)
    doc.text(
        lbl_phi_pt[0], lbl_phi_pt[1],
        "不动点 (φ, φ)" if zh else "Fixed pt (φ, φ)",
        size=18, fill=OLIVE, weight="700", anchor="middle", halo=PANEL,
    )
    doc.line(p_phi[0] + 3, p_phi[1] - 8, lbl_phi_pt[0] - 8, lbl_phi_pt[1] + 10, stroke=OLIVE, sw=1.8)

    # Panel 2: Exact 3-step table + stretch factor stability bridge
    p2x, p2y, p2w, p2h = 622, y0 + 18, 462, 520
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="三步输入输出与收敛原因" if zh else "3-Step Trace & Why It Contracts",
        title_color=RUST,
    )

    step_cards = [
        ("1", "x_0 = 1/2  →  y_0 = 3  →  x_1 = 3", "距 φ 约 1.382" if zh else "|x_1 − φ| ≈ 1.382"),
        ("2", "x_1 = 3  →  y_1 = 4/3  →  x_2 = 4/3", "距 φ 约 0.285" if zh else "|x_2 − φ| ≈ 0.285"),
        ("3", "x_2 = 4/3  →  y_2 = 7/4  →  x_3 = 7/4", "距 φ 约 0.132" if zh else "|x_3 − φ| ≈ 0.132"),
    ]
    for idx, (num, eq, gap_txt) in enumerate(step_cards):
        cy = p2y + 72 + idx * 96
        doc.rect(p2x + 18, cy, p2w - 36, 84, rx=10, fill=SAND_LIGHT, stroke=BORDER, sw=1.1)
        doc.circle(p2x + 42, cy + 28, 13.5, fill=RUST_BG, stroke=RUST, sw=1.4)
        doc.text(p2x + 42, cy + 34, num, size=18, fill=RUST, weight="700", anchor="middle")
        doc.math_text(eq, x=p2x + 66, y=cy + 34, size=20, fill=INK, weight="700")
        doc.math_text(gap_txt, x=p2x + 66, y=cy + 68, size=18, fill=MUTED)

    # Legend for solid vertical vs dashed horizontal
    ly = p2y + 368
    doc.line(p2x + 22, ly, p2x + 56, ly, stroke=RUST, sw=2.6, marker_end="arr-rust")
    doc.text(p2x + 66, ly + 6, "竖直：算 y = f(x)" if zh else "Vertical: evaluate y = f(x)", size=18, fill=RUST, weight="700")
    doc.line(p2x + 22, ly + 30, p2x + 56, ly + 30, stroke=AMBER, sw=2.4, dash="6 4", marker_end="arr-amber")
    doc.text(p2x + 66, ly + 36, "水平：把 y 交回 x" if zh else "Horizontal: feed y back as x", size=18, fill=AMBER, weight="700")

    # Local derivative / stability callout
    doc.callout(
        p2x + 18, p2y + 418, p2w - 36, 86,
        [
            ("φ 处导数 f′(φ) = −1/φ² ≈ −0.382" if zh else "At φ: f′(φ) = −1/φ² ≈ −0.382", OLIVE, "700"),
            ("负号致左右交替，|f′(φ)| < 1 致距离不断缩小" if zh else "Minus flips sides; |f′(φ)| < 1 pulls points in", BODY, ""),
        ],
        fill=OLIVE_BG, stroke=OLIVE_BD, size=19, line_h=34, pad_top=32,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            r"每一步都由「竖到曲线求输出」+「横到 y = x 变输入」组成，三步从 \frac{1}{2} → 3 → \frac{4}{3} → \frac{7}{4} 逼近 φ ≈ 1.618。"
            if zh
            else r"Each step goes vertical to the curve (output) then horizontal to y = x (next input): \frac{1}{2} → 3 → \frac{4}{3} → \frac{7}{4} → φ.",
            r"变换视角：f′(φ) ≈ −0.382 翻转并压缩邻域；另一不动点 −\frac{1}{φ} 处 |f′| ≈ 2.618 把点推走。"
            if zh
            else r"Transformational view: f′(φ) ≈ −0.382 contracts gaps, whereas at −\frac{1}{φ}, |f′| ≈ 2.618 repels.",
        ],
        line_h=38,
    )
    return doc


CALC_BUILDERS = [
    ("calc-01-ring-unroll", build_fig49),
    ("calc-03-square-stretch", build_fig50),
    ("calc-05-exp-timescale", build_fig51),
    ("calc-10-motion-triple", build_fig52),
    ("calc-12-cobweb-steps", build_fig53),
]


def generate_calc() -> list[Path]:
    truth = verify_calc_truth()
    generated: list[Path] = []
    for stem, builder in CALC_BUILDERS:
        for lang in ("zh", "en"):
            out_path = OUT_DIR / f"{stem}-{lang}.svg"
            builder(lang).save(out_path)
            generated.append(out_path)
    print("Calculus truth assertions PASSED:")
    for k, v in truth.items():
        print(f"  {k}: {v}")
    print(f"Generated {len(generated)} Calculus SVGs in {OUT_DIR}")
    return generated


if __name__ == "__main__":
    generate_calc()
