#!/usr/bin/env python3
"""Generate & verify 3B1B Essence of Linear Algebra static teaching figures (Fig 54-61).

Outputs bilingual SVGs into project/public/images/visuals-3b1b/:
  * Fig 54: la-01-vector-addition-{zh,en}.svg
  * Fig 55: la-02-span-contrast-{zh,en}.svg
  * Fig 56: la-04-noncommute-order-{zh,en}.svg
  * Fig 57: la-05-3d-rotation-y-{zh,en}.svg
  * Fig 58: la-07-nullspace-fiber-{zh,en}.svg
  * Fig 59: la-08-nonsquare-dims-{zh,en}.svg
  * Fig 60: la-10-cross-product-{zh,en}.svg
  * Fig 61: la-12-cramer-area-{zh,en}.svg
"""

from __future__ import annotations

import math
from pathlib import Path
import sys
from typing import Sequence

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
    cross3,
    dot3,
    fmt,
    iso_project,
    norm3,
)


def _mat2_mul(a: Sequence[Sequence[float]], b: Sequence[Sequence[float]]) -> list[list[float]]:
    return [
        [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
        [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
    ]


def _mat2_vec(m: Sequence[Sequence[float]], v: tuple[float, float]) -> tuple[float, float]:
    return (m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1])


def _mat3_vec(m: Sequence[Sequence[float]], v: Sequence[float]) -> tuple[float, float, float]:
    return (
        m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
        m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
        m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
    )


def _draw_matrix_box(
    doc: SvgDoc,
    x: float,
    y: float,
    cols: Sequence[Sequence[str]],
    col_colors: Sequence[str],
    *,
    col_w: float = 44.0,
    row_h: float = 28.0,
    size: float = 20.0,
) -> float:
    """Draw a clean bracketed column-colored matrix; returns total width."""
    nrows = len(cols[0])
    ncols = len(cols)
    pad_x = 12.0
    total_w = ncols * col_w + 2 * pad_x
    total_h = nrows * row_h + 10.0
    top = y
    bot = y + total_h
    # Left & right square brackets
    doc.path(
        f"M {fmt(x + 8)} {fmt(top)} L {fmt(x)} {fmt(top)} L {fmt(x)} {fmt(bot)} L {fmt(x + 8)} {fmt(bot)}",
        stroke=INK, sw=2.2,
    )
    doc.path(
        f"M {fmt(x + total_w - 8)} {fmt(top)} L {fmt(x + total_w)} {fmt(top)} "
        f"L {fmt(x + total_w)} {fmt(bot)} L {fmt(x + total_w - 8)} {fmt(bot)}",
        stroke=INK, sw=2.2,
    )
    for c_idx, col in enumerate(cols):
        cx = x + pad_x + c_idx * col_w + col_w / 2.0
        for r_idx, val in enumerate(col):
            ry = top + 5 + r_idx * row_h + row_h * 0.72
            doc.text(cx, ry, val, size=size, fill=col_colors[c_idx], weight="700", anchor="middle")
    return total_w


# ---------------------------------------------------------------------------
# Independent numerical ground-truth assertions (Part A: Figs 54-57)
# ---------------------------------------------------------------------------

def verify_la_part_a_truth() -> dict[str, str]:
    summary: dict[str, str] = {}

    # Fig 54: Vector addition [1,2] + [3,-1] = [4,1]
    v = (1, 2)
    w = (3, -1)
    tip_to_tail = (v[0] + w[0], v[1] + w[1])
    coord_sum = (1 + 3, 2 + (-1))
    assert tip_to_tail == coord_sum == (4, 1)
    summary["Fig 54"] = "[1,2] + [3,-1] = [4,1]: tip-to-tail endpoint == componentwise walk (1+3, 2-1)"

    # Fig 55: Span contrast — independent vs collinear
    v_ind, w_ind = (2, 1), (-1, 2)
    det_ind = v_ind[0] * w_ind[1] - v_ind[1] * w_ind[0]
    assert det_ind == 5 != 0
    # Check P=(1,3) = 1*v_ind + 1*w_ind
    assert (v_ind[0] + w_ind[0], v_ind[1] + w_ind[1]) == (1, 3)
    v_col, w_col = (1, 1), (2, 2)
    det_col = v_col[0] * w_col[1] - v_col[1] * w_col[0]
    assert det_col == 0
    # Unreachable target (-1, 2) does not satisfy y = x
    assert -1 != 2
    summary["Fig 55"] = "Indep: det([2,-1;1,2])=5!=0, P=(1,3)=v+w; Collinear: det([1,2;1,2])=0, (-1,2) not on y=x"

    # Fig 56: Non-commutativity of R (90 deg CCW) and S (horizontal shear)
    R = [[0, -1], [1, 0]]
    S = [[1, 1], [0, 1]]
    RS = _mat2_mul(R, S)
    SR = _mat2_mul(S, R)
    assert RS == [[0, -1], [1, 1]]
    assert SR == [[1, -1], [1, 0]]
    assert RS != SR
    # Check angles between columns
    def col_angle_deg(m: list[list[float]]) -> float:
        c1 = (m[0][0], m[1][0])
        c2 = (m[0][1], m[1][1])
        cos_a = (c1[0] * c2[0] + c1[1] * c2[1]) / (math.hypot(*c1) * math.hypot(*c2))
        return math.degrees(math.acos(cos_a))
    assert abs(col_angle_deg(RS) - 45.0) < 1e-9
    assert abs(col_angle_deg(SR) - 135.0) < 1e-9
    summary["Fig 56"] = "RS=[[0,-1],[1,1]] (45 deg) != SR=[[1,-1],[1,0]] (135 deg)"

    # Fig 57: 3D rotation +90 deg CCW about +y axis
    Ry = [
        [0, 0, 1],
        [0, 1, 0],
        [-1, 0, 0],
    ]
    ei, ej, ek = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    ti, tj, tk = _mat3_vec(Ry, ei), _mat3_vec(Ry, ej), _mat3_vec(Ry, ek)
    assert ti == (0, 0, -1)
    assert tj == (0, 1, 0)
    assert tk == (1, 0, 0)
    # Right-hand rule & determinant +1
    assert cross3(ti, tj) == tk
    assert dot3(cross3(ti, tj), tk) == 1
    assert _mat3_vec(Ry, (2, 3, 5)) == (5, 3, -2)
    summary["Fig 57"] = "Ry(90 deg): i->(0,0,-1), j->(0,1,0) fixed, k->(1,0,0), det=+1, (x,y,z)->(z,y,-x)"

    return summary


# ---------------------------------------------------------------------------
# Independent numerical ground-truth assertions (Part B: Figs 58-61)
# ---------------------------------------------------------------------------

def verify_la_part_b_truth() -> dict[str, str]:
    summary: dict[str, str] = {}

    # Fig 58: Null space of A = [[1, 1], [2, 2]]
    A = [[1, 1], [2, 2]]
    assert A[0][0] * A[1][1] - A[0][1] * A[1][0] == 0  # singular, rank 1
    for x in ((1, 0), (0, 1), (2, -1)):
        assert _mat2_vec(A, x) == (1, 2)
    assert _mat2_vec(A, (1, -1)) == (0, 0)
    # Whole fiber x0 + t*d collapses to the same output for any t
    for t in (-3.0, -1.25, 0.0, 0.5, 2.0, 7.5):
        assert _mat2_vec(A, (1 + t, -t)) == (1, 2)
    summary["Fig 58"] = (
        "A=[[1,1],[2,2]] (det 0): (1,0),(0,1),(2,-1) -> (1,2); d=(1,-1) -> (0,0); "
        "fiber (1+t,-t) all -> (1,2)"
    )

    # Fig 59: Non-square shapes A (3x2) and B (2x3) = A^T
    A32 = [[1, 0], [0, 1], [1, 1]]
    B23 = [[1, 0, 1], [0, 1, 1]]
    assert [[B23[r][c] for r in range(2)] for c in range(3)] == A32  # B = A^T
    col1 = (A32[0][0], A32[1][0], A32[2][0])
    col2 = (A32[0][1], A32[1][1], A32[2][1])
    assert col1 == (1, 0, 1) and col2 == (0, 1, 1)
    # Columns of A are linearly independent (rank 2 = min(3,2))
    assert (col1[0] * col2[1] - col1[1] * col2[0], col1[1] * col2[2] - col1[2] * col2[1], col1[2] * col2[0] - col1[0] * col2[2]) != (0, 0, 0)
    assert cross3(col1, col2) == (-1, -1, 1)
    # Columns of B: col3 = col1 + col2 (rank 2 = min(2,3))
    b1, b2, b3 = (B23[0][0], B23[1][0]), (B23[0][1], B23[1][1]), (B23[0][2], B23[1][2])
    assert b1 == (1, 0) and b2 == (0, 1) and b3 == (1, 1)
    assert b3 == (b1[0] + b2[0], b1[1] + b2[1])
    assert (b1[0] * b2[1] - b1[1] * b2[0]) == 1  # nonzero 2x2 minor -> rank 2
    assert B23[0][0] * (-1) + B23[0][2] * 1 == 0 and B23[1][1] * (-1) + B23[1][2] * 1 == 0  # kernel (-1,-1,1)
    summary["Fig 59"] = (
        "A=[[1,0],[0,1],[1,1]] (3x2): cols (1,0,1),(0,1,1) independent, rank 2 = min(3,2); "
        "B=A^T (2x3): cols (1,0),(0,1),(1,1)=b1+b2, rank 2 = min(2,3)"
    )

    # Fig 60: 3D cross product v=(0,0,2), w=(0,2,0)
    v = (0, 0, 2)
    w = (0, 2, 0)
    vw = cross3(v, w)
    wv = cross3(w, v)
    assert vw == (-4, 0, 0)
    assert wv == (4, 0, 0)
    assert wv == (-vw[0], -vw[1], -vw[2])
    assert abs(norm3(vw) - 4.0) < 1e-12
    assert norm3(v) == 2.0 and norm3(w) == 2.0
    assert dot3(vw, v) == 0 and dot3(vw, w) == 0
    assert dot3(wv, v) == 0 and dot3(wv, w) == 0
    # Area = |v||w| sin 90° = 4
    assert abs(norm3(v) * norm3(w) * math.sin(math.pi / 2) - norm3(vw)) < 1e-12
    summary["Fig 60"] = (
        "v=(0,0,2), w=(0,2,0): v x w = (-4,0,0), w x v = (4,0,0), length 4 = area, perpendicular to both"
    )

    # Fig 61: Cramer / oriented areas for A = [[3, 1], [1, 2]], x = (2, 1)
    C1 = (3, 1)
    C2 = (1, 2)
    detA = C1[0] * C2[1] - C1[1] * C2[0]
    assert detA == 5 != 0
    xvec = (2, 1)
    vvec = (C1[0] * xvec[0] + C2[0] * xvec[1], C1[1] * xvec[0] + C2[1] * xvec[1])
    assert vvec == (7, 4)

    def area2(a: tuple[float, float], b: tuple[float, float]) -> float:
        return a[0] * b[1] - a[1] * b[0]

    assert area2((1, 0), xvec) == 1 == xvec[1]  # area(i, x) = y
    assert area2(xvec, (0, 1)) == 2 == xvec[0]  # area(x, j) = x
    assert area2(C1, vvec) == 5 == detA * xvec[1]  # = det A * y
    assert area2(vvec, C2) == 10 == detA * xvec[0]  # = det A * x
    assert area2((1, 0), (0, 1)) == 1
    assert area2(C1, C2) == detA
    # Cramer recovery
    y_rec = area2(C1, vvec) / detA
    x_rec = area2(vvec, C2) / detA
    assert (x_rec, y_rec) == (2.0, 1.0)
    assert (x_rec * C1[0] + y_rec * C2[0], x_rec * C1[1] + y_rec * C2[1]) == vvec
    summary["Fig 61"] = (
        "A=[[3,1],[1,2]] det=5: x=(2,1), v=Ax=(7,4); area(i,x)=1=y, area(x,j)=2=x; "
        "area(c1,v)=5=5y, area(v,c2)=10=5x; recover y=5/5=1, x=10/5=2"
    )
    return summary


# ---------------------------------------------------------------------------
# Fig 54: Vector addition — tip-to-tail vs coordinate walk
# ---------------------------------------------------------------------------

def build_fig54(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=812,
        lang=lang,
        aria_label=(
            "同一组向量 [1,2] 与 [3,-1] 分别用首尾相接与按坐标分步合并相加，两图均到达同一终点 (4,1)"
            if zh
            else "Adding vectors [1,2] and [3,-1] via tip-to-tail composition on the left and componentwise steps on the right, reaching the same endpoint (4,1)"
        ),
    )
    y0 = doc.header(
        "向量加法：首尾相接与按坐标相加到达同一终点"
        if zh
        else "Vector Addition: Tip-to-Tail vs. Componentwise Walk",
        "同一组向量 v = (1, 2) 与 w = (3, −1)，两种读法在相同网格上精确落于同一点 (4, 1)"
        if zh
        else "Using v = (1, 2) and w = (3, −1) on identical grids, both views land on the exact same tip (4, 1)",
    )

    # Panel 1: Tip-to-tail (left)
    p1x, p1y, p1w, p1h = 36, y0 + 18, 514, 518
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="几何视角：平移首尾相接" if zh else "Geometry: Slide Tail to Tip",
        title_color=TEAL,
    )

    # 1:1 grid: xlim=(-0.6, 4.8) width=5.4, ylim=(-1.6, 2.8) height=4.4 -> scale ~76 px/unit
    pl1 = Plot2D(doc, p1x + 56, p1y + 76, 410.4, 334.4, xlim=(-0.6, 4.8), ylim=(-1.6, 2.8))
    pl1.grid([0, 1, 2, 3, 4], [-1, 0, 1, 2])
    pl1.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=8, ylabel_dy=4)
    for xv in (1, 2, 3, 4):
        doc.text(pl1.px(xv), pl1.py(0.0) + 24, str(xv), size=18, fill=MUTED, anchor="middle")
    for yv in (-1, 1, 2):
        doc.text(pl1.px(0.0) - 10, pl1.py(yv) + 6, str(yv), size=18, fill=MUTED, anchor="end")

    o1 = pl1.pt(0, 0)
    v1 = pl1.pt(1, 2)
    w0_1 = pl1.pt(3, -1)
    s1 = pl1.pt(4, 1)

    # Ghost w rooted at origin (dashed)
    doc.arrow(o1[0], o1[1], w0_1[0], w0_1[1], color=RUST, marker="arr-rust", sw=2.0, dash="6 5")
    doc.text(pl1.px(1.75), pl1.py(-0.98), "原 w = (3, −1)" if zh else "w at origin", size=18, fill=RUST, anchor="middle", halo=PANEL)

    # Translation guide arrow from w at origin to tip-to-tail w
    doc.path(
        f"M {fmt(pl1.px(2.4))} {fmt(pl1.py(-0.55))} Q {fmt(pl1.px(2.9))} {fmt(pl1.py(0.35))} {fmt(pl1.px(2.7))} {fmt(pl1.py(1.15))}",
        stroke=AMBER, sw=1.8, dash="4 4", marker_end="arr-amber",
    )
    doc.text(pl1.px(3.22), pl1.py(0.28), "平移" if zh else "slide", size=18, fill=AMBER, weight="700", halo=PANEL)

    # Main vectors: v, shifted w, sum v+w
    doc.arrow(o1[0], o1[1], v1[0], v1[1], color=TEAL, marker="arr-teal", sw=3.2)
    doc.arrow(v1[0], v1[1], s1[0], s1[1], color=RUST, marker="arr-rust", sw=3.2)
    doc.arrow(o1[0], o1[1], s1[0], s1[1], color=OLIVE, marker="arr-olive", sw=3.6)

    doc.circle(s1[0], s1[1], 6.0, fill=OLIVE, stroke=PANEL, sw=2.0)
    doc.text(pl1.px(0.32), pl1.py(1.38), "v = (1, 2)", size=19, fill=TEAL, weight="700", anchor="start", halo=PANEL)
    doc.text(pl1.px(2.75), pl1.py(1.88), "w = (3, −1)", size=19, fill=RUST, weight="700", anchor="middle", halo=PANEL)
    doc.text(pl1.px(4.02), pl1.py(1.24), "终点 (4, 1)" if zh else "Tip (4, 1)", size=19, fill=OLIVE, weight="700", anchor="middle", halo=PANEL)
    doc.text(pl1.px(2.15), pl1.py(0.38), "v + w", size=20, fill=OLIVE, weight="700", anchor="middle", halo=PANEL)

    doc.callout(
        p1x + 18, p1y + 428, p1w - 36, 74,
        [
            ("先沿 v 走一步，再沿平移后的 w 走一步" if zh else "Step along v, then along shifted w", INK, "700"),
            ("两次位移合成为从原点直达 (4, 1) 的箭" if zh else "Two moves compose directly into (4, 1)", BODY, ""),
        ],
        fill=TEAL_BG, stroke=TEAL_BD, size=18, line_h=28, pad_top=28,
    )

    # Panel 2: Coordinate walk (right)
    p2x, p2y, p2w, p2h = 570, y0 + 18, 514, 518
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="坐标视角：同方向步长合并" if zh else "Coordinates: Merge Same-Axis Steps",
        title_color=RUST,
    )

    pl2 = Plot2D(doc, p2x + 56, p2y + 76, 410.4, 334.4, xlim=(-0.6, 4.8), ylim=(-1.6, 2.8))
    pl2.grid([0, 1, 2, 3, 4], [-1, 0, 1, 2])
    pl2.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=8, ylabel_dy=4)
    for xv in (1, 2, 3, 4):
        doc.text(pl2.px(xv), pl2.py(0.0) + 24, str(xv), size=18, fill=MUTED, anchor="middle")
    for yv in (-1, 1, 2):
        doc.text(pl2.px(0.0) - 10, pl2.py(yv) + 6, str(yv), size=18, fill=MUTED, anchor="end")

    # 4-leg staircase: (0,0)->(1,0)->(1,2)->(4,2)->(4,1)
    q0 = pl2.pt(0, 0)
    q1 = pl2.pt(1, 0)
    q2 = pl2.pt(1, 2)
    q3 = pl2.pt(4, 2)
    q4 = pl2.pt(4, 1)

    doc.arrow(q0[0], q0[1], q1[0], q1[1], color=TEAL, marker="arr-teal", sw=2.6)
    doc.arrow(q1[0], q1[1], q2[0], q2[1], color=TEAL, marker="arr-teal", sw=2.6)
    doc.arrow(q2[0], q2[1], q3[0], q3[1], color=RUST, marker="arr-rust", sw=2.6)
    doc.arrow(q3[0], q3[1], q4[0], q4[1], color=RUST, marker="arr-rust", sw=2.6)

    # Resulting sum vector
    doc.arrow(q0[0], q0[1], q4[0], q4[1], color=OLIVE, marker="arr-olive", sw=3.6)
    doc.circle(q4[0], q4[1], 6.0, fill=OLIVE, stroke=PANEL, sw=2.0)

    # Step labels
    doc.text(pl2.px(0.5), pl2.py(-0.28), "+1", size=18, fill=TEAL, weight="700", anchor="middle", halo=PANEL)
    doc.text(pl2.px(0.68), pl2.py(1.18), "+2", size=18, fill=TEAL, weight="700", anchor="end", halo=PANEL)
    doc.text(pl2.px(2.5), pl2.py(2.26), "+3", size=18, fill=RUST, weight="700", anchor="middle", halo=PANEL)
    doc.text(pl2.px(4.24), pl2.py(1.52), "−1", size=18, fill=RUST, weight="700", anchor="start", halo=PANEL)

    # Total horizontal bracket below x-axis
    by = pl2.py(-0.98)
    doc.line(pl2.px(0), by, pl2.px(4), by, stroke=OLIVE, sw=2.0)
    doc.line(pl2.px(0), by - 6, pl2.px(0), by + 6, stroke=OLIVE, sw=2.0)
    doc.line(pl2.px(4), by - 6, pl2.px(4), by + 6, stroke=OLIVE, sw=2.0)
    doc.text(pl2.px(2.0), by + 26, "横移合计：1 + 3 = 4" if zh else "Total x: 1 + 3 = 4", size=18, fill=OLIVE, weight="700", anchor="middle", halo=PANEL)

    # Total vertical callout on right
    doc.line(pl2.px(4.0), pl2.py(0.0), pl2.px(4.0), pl2.py(1.0), stroke=OLIVE, sw=2.2, dash="4 4")
    doc.text(pl2.px(4.02), pl2.py(0.45), "2−1=1", size=18, fill=OLIVE, weight="700", anchor="start", halo=PANEL)
    doc.text(pl2.px(3.38), pl2.py(0.88), "(4, 1)", size=19, fill=OLIVE, weight="700", anchor="end", halo=PANEL)

    doc.callout(
        p2x + 18, p2y + 428, p2w - 36, 74,
        [
            ("拆成四段折线，再把横、纵步长各自相加" if zh else "Split into 4 axis legs, then merge x and y", INK, "700"),
            ("(1, 2) + (3, −1) = (1 + 3, 2 − 1) = (4, 1)", OLIVE, "700"),
        ],
        fill=OLIVE_BG, stroke=OLIVE_BD, size=18, line_h=28, pad_top=28,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "两图共用同一坐标系并到达同一终点 (4, 1)：几何位移的先后合成，与坐标里先算横步再算纵步完全等价。"
            if zh
            else "Both grids share one scale and reach the same tip (4, 1): composing moves equals merging x and y.",
            "记忆锚点：逐项相加并非凭空规定，它就是把首尾相接分解到坐标轴上的必然结果。"
            if zh
            else "Bridge: componentwise addition is simply tip-to-tail motion read along the axes.",
        ],
        line_h=36,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 55: Span contrast — linearly independent vs collinear vectors in R^2
# ---------------------------------------------------------------------------

def build_fig55(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=816,
        lang=lang,
        aria_label=(
            "二维张成对照：左图线性无关向量 (2,1) 与 (-1,2) 通过线性组合铺满整个平面；右图共线向量 (1,1) 与 (2,2) 只张成直线 y=x，点 (-1,2) 不可达"
            if zh
            else "2D span contrast: left independent vectors (2,1) and (-1,2) tile the whole plane; right collinear vectors (1,1) and (2,2) stay trapped on line y=x, leaving (-1,2) unreachable"
        ),
    )
    y0 = doc.header(
        "张成对比：为什么有时铺满平面，有时只剩一条直线？"
        if zh
        else "Span Contrast: Whole Plane vs. Trapped on a Single Line",
        "对照线性无关与共线的两对二维向量，看清所有组合 a·v + b·w 能否离开同一方向"
        if zh
        else "Compare independent vs. collinear pairs to see when a·v + b·w covers all of R² or stays on one line",
    )

    # Panel 1: Independent -> covers entire plane
    p1x, p1y, p1w, p1h = 36, y0 + 18, 514, 522
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="不共线：两个独立方向铺满平面" if zh else "Independent: Two Directions Cover R²",
        title_color=TEAL,
    )

    pl1 = Plot2D(doc, p1x + 76, p1y + 72, 344, 344, xlim=(-3.5, 3.5), ylim=(-3.5, 3.5))
    # Shaded span fill (entire plane reachable!)
    doc.rect(pl1.x, pl1.y, pl1.w, pl1.h, fill=TEAL_BG, opacity=0.45)

    # Slanted linear-combination mesh a*(2,1) + b*(-1,2) clipped to plot box
    v_i = (2.0, 1.0)
    w_i = (-1.0, 2.0)

    def clip_line_to_box(p0: tuple[float, float], d: tuple[float, float], lim: float = 3.5):
        pts = []
        for s in (-4.0, 4.0):
            pts.append((p0[0] + s * d[0], p0[1] + s * d[1]))
        # Parametric Cohen-Sutherland-like clipping against [-lim, lim]^2
        t0, t1 = -10.0, 10.0
        for comp in (0, 1):
            dc = d[comp]
            pc = p0[comp]
            if abs(dc) < 1e-9:
                if abs(pc) > lim:
                    return None
            else:
                ta = (-lim - pc) / dc
                tb = (lim - pc) / dc
                if ta > tb:
                    ta, tb = tb, ta
                t0 = max(t0, ta)
                t1 = min(t1, tb)
        if t0 >= t1:
            return None
        return (
            (p0[0] + t0 * d[0], p0[1] + t0 * d[1]),
            (p0[0] + t1 * d[0], p0[1] + t1 * d[1]),
        )

    for k in (-2, -1, 0, 1, 2):
        seg1 = clip_line_to_box((k * w_i[0], k * w_i[1]), v_i)
        if seg1:
            doc.line(*pl1.pt(*seg1[0]), *pl1.pt(*seg1[1]), stroke=TEAL_BD, sw=1.3)
        seg2 = clip_line_to_box((k * v_i[0], k * v_i[1]), w_i)
        if seg2:
            doc.line(*pl1.pt(*seg2[0]), *pl1.pt(*seg2[1]), stroke=TEAL_BD, sw=1.3)

    pl1.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=8, ylabel_dy=4)

    # Reachable example P = (1, 3) = 1*v + 1*w
    p_reach = (1.0, 3.0)
    doc.line(*pl1.pt(*v_i), *pl1.pt(*p_reach), stroke=RUST, sw=2.0, dash="5 4")
    doc.line(*pl1.pt(*w_i), *pl1.pt(*p_reach), stroke=TEAL, sw=2.0, dash="5 4")
    doc.arrow(*pl1.pt(0, 0), *pl1.pt(*v_i), color=TEAL, marker="arr-teal", sw=3.2)
    doc.arrow(*pl1.pt(0, 0), *pl1.pt(*w_i), color=RUST, marker="arr-rust", sw=3.2)
    doc.circle(*pl1.pt(*p_reach), 6.0, fill=OLIVE, stroke=PANEL, sw=2.0)

    doc.text(pl1.px(2.15), pl1.py(0.65), "v = (2, 1)", size=18, fill=TEAL, weight="700", anchor="middle", halo=PANEL)
    doc.text(pl1.px(-1.25), pl1.py(2.25), "w = (−1, 2)", size=18, fill=RUST, weight="700", anchor="end", halo=PANEL)
    doc.text(pl1.px(1.22), pl1.py(2.96), "P(1, 3) = v + w", size=18, fill=OLIVE, weight="700", anchor="start", halo=PANEL)
    doc.text(pl1.px(-1.6), pl1.py(-2.7), "整张平面均可到达" if zh else "Every point reachable", size=18, fill=TEAL, weight="700", anchor="middle", halo=PANEL)

    doc.callout(
        p1x + 18, p1y + 432, p1w - 36, 74,
        [
            ("a、b 各自沿独立方向推移，斜网格铺满 R²" if zh else "Free a, b move along 2 directions → tiles R²", INK, "700"),
            ("无冗余向量 → (v, w) 构成平面的一组基" if zh else "No redundancy → (v, w) forms a basis of R²", TEAL, "700"),
        ],
        fill=TEAL_BG, stroke=TEAL_BD, size=18, line_h=28, pad_top=28,
    )

    # Panel 2: Collinear -> trapped on line y = x
    p2x, p2y, p2w, p2h = 570, y0 + 18, 514, 522
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="共线：退化为过原点的一条直线" if zh else "Collinear: Trapped on One Line",
        title_color=RUST,
    )

    pl2 = Plot2D(doc, p2x + 76, p2y + 72, 344, 344, xlim=(-3.5, 3.5), ylim=(-3.5, 3.5))
    pl2.grid([-3, -2, -1, 0, 1, 2, 3], [-3, -2, -1, 0, 1, 2, 3])
    pl2.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=8, ylabel_dy=4)

    # Entire 1D span line y = x highlighted with broad glow + solid line
    doc.line(*pl2.pt(-3.35, -3.35), *pl2.pt(3.35, 3.35), stroke=AMBER_BG, sw=16.0)
    doc.line(*pl2.pt(-3.35, -3.35), *pl2.pt(3.35, 3.35), stroke=AMBER, sw=3.0)

    # Vectors v=(1,1) and w=(2,2) on the same line (w drawn first, v overlaid cleanly)
    doc.arrow(*pl2.pt(0, 0), *pl2.pt(2.0, 2.0), color=RUST, marker="arr-rust", sw=3.4)
    doc.arrow(*pl2.pt(0, 0), *pl2.pt(1.0, 1.0), color=TEAL, marker="arr-teal", sw=3.4)

    doc.text(pl2.px(1.22), pl2.py(0.55), "v = (1, 1)", size=18, fill=TEAL, weight="700", anchor="start", halo=PANEL)
    doc.text(pl2.px(2.12), pl2.py(2.38), "w = (2, 2) = 2v", size=18, fill=RUST, weight="700", anchor="middle", halo=PANEL)
    doc.text(pl2.px(-1.75), pl2.py(-2.75), "张成 = 直线 y = x" if zh else "Span = line y = x", size=18, fill=AMBER, weight="700", anchor="middle", halo=PANEL)

    # Unreachable target point (-1, 2) marked with X; label sits top-left with a leader line
    ux, uy = pl2.pt(-1.0, 2.0)
    doc.line(ux - 7, uy - 7, ux + 7, uy + 7, stroke=RUST, sw=2.8)
    doc.line(ux - 7, uy + 7, ux + 7, uy - 7, stroke=RUST, sw=2.8)
    doc.text(ux, uy + 36, "Q(−1, 2) 不可达" if zh else "Q(−1, 2) unreachable", size=18, fill=RUST, weight="700", anchor="middle", halo=PANEL)

    doc.callout(
        p2x + 18, p2y + 432, p2w - 36, 74,
        [
            ("a·v + b·w = a·v + b(2v) = (a + 2b)·v", RUST, "700"),
            ("实际只有 1 个方向，拿掉 w 张成不变（线性相关）" if zh else "Only 1 direction; removing w leaves span unchanged", BODY, ""),
        ],
        fill=RUST_BG, stroke=RUST_BD, size=18, line_h=28, pad_top=28,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "张成的维数由独立方向的数量决定：左图两个独立方向铺满平面，右图共线只剩一条直线。"
            if zh
            else "Span dimension = number of independent directions: left spans R², right collapses to a line.",
            "检验准则：若某个向量已落在其余向量的张成内（如 w = 2v），它就是线性相关、多余的，无法构成基。"
            if zh
            else "Test: if one vector lies in the others' span (w = 2v), it is dependent and cannot join a basis.",
        ],
        line_h=36,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 56: Matrix multiplication order matters — RS vs SR on asymmetric L
# ---------------------------------------------------------------------------

def build_fig56(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=872,
        lang=lang,
        aria_label=(
            "对同一非对称 L 形分别按先剪切后旋转 RS 与先旋转后剪切 SR 变换，标明矩阵从右往左作用次序，两列夹角 45° 与 135° 明显不同且图形严格等比"
            if zh
            else "Applying shear S and 90-degree rotation R in opposite orders to an asymmetric L shape: RS (shear then rotate, 45 deg) vs SR (rotate then shear, 135 deg), all stages drawn at equal scale"
        ),
    )
    y0 = doc.header(
        "顺序不能换：先剪切后旋转 (RS) ≠ 先旋转后剪切 (SR)"
        if zh
        else "Order Matters: Shear-Rotate (RS) ≠ Rotate-Shear (SR)",
        "矩阵乘法从右往左作用：对同一非对称 L 形交换 S 与 R 的次序，结果形状与基夹角完全不同"
        if zh
        else "Matrices act right to left: swapping S and R on the same L gives different results",
    )

    R = [[0, -1], [1, 0]]
    S = [[1, 1], [0, 1]]
    RS = _mat2_mul(R, S)
    SR = _mat2_mul(S, R)

    # Asymmetric L-shape inside [0, 1]^2
    L_poly = [(0.0, 0.0), (1.0, 0.0), (1.0, 0.34), (0.36, 0.34), (0.36, 1.0), (0.0, 1.0)]
    marker_pt = (0.18, 0.82)  # dot near top of L stem to track orientation

    # Equal x/y scale (2.8 units over 168 px in both directions) so 45°/135° are true angles
    box_s = 168.0
    xlim = (-1.35, 1.45)
    ylim = (-1.25, 1.55)

    def draw_stage(
        cx: float,
        cy: float,
        mat: list[list[float]],
        label: str,
        sub: str,
        fill: str,
        stroke: str,
    ) -> None:
        pl = Plot2D(doc, cx, cy, box_s, box_s, xlim=xlim, ylim=ylim)
        pl.grid([-1, 0, 1], [0, 1])
        pl.axes(x_axis_y=0.0, y_axis_x=0.0)
        t_poly = [pl.pt(*_mat2_vec(mat, p)) for p in L_poly]
        doc.polygon(t_poly, fill=fill, stroke=stroke, sw=2.2, opacity=0.82)
        mp = pl.pt(*_mat2_vec(mat, marker_pt))
        doc.circle(mp[0], mp[1], 4.5, fill=INK)
        ti = _mat2_vec(mat, (1.0, 0.0))
        tj = _mat2_vec(mat, (0.0, 1.0))
        o = pl.pt(0, 0)
        doc.arrow(o[0], o[1], *pl.pt(*ti), color=TEAL, marker="arr-teal", sw=2.8)
        doc.arrow(o[0], o[1], *pl.pt(*tj), color=RUST, marker="arr-rust", sw=2.8)
        doc.text(cx + box_s / 2, cy - 12, label, size=18, fill=INK, weight="700", anchor="middle")
        doc.text(cx + box_s / 2, cy + box_s + 24, sub, size=18, fill=MUTED, weight="700", anchor="middle")

    I2 = [[1, 0], [0, 1]]

    # Row 1: RS (Shear S first, then Rotate R)
    r1y = y0 + 16
    doc.panel(
        36, r1y, 1048, 284,
        step="1",
        title="RS：先施加右边 S（剪切），再施加左边 R（逆时针转 90°）"
        if zh
        else "RS: Apply Right Matrix S (Shear) First, Then Left R (Rotate 90°)",
        title_color=TEAL,
    )
    xs = [64.0, 306.0, 548.0]
    sy1 = r1y + 78
    draw_stage(xs[0], sy1, I2, "原图 L" if zh else "Original L", "î=(1,0), ĵ=(0,1)", SAND, AMBER)
    doc.arrow(xs[0] + box_s + 14, sy1 + box_s / 2, xs[1] - 14, sy1 + box_s / 2, color=TEAL, marker="arr-teal", sw=2.6)
    doc.text((xs[0] + box_s + xs[1]) / 2, sy1 + box_s / 2 - 12, "先 S" if zh else "1st: S", size=18, fill=TEAL, weight="700", anchor="middle")

    draw_stage(xs[1], sy1, S, "剪切后 S(L)" if zh else "After Shear S", "î=(1,0), ĵ=(1,1)", TEAL_BG, TEAL)
    doc.arrow(xs[1] + box_s + 14, sy1 + box_s / 2, xs[2] - 14, sy1 + box_s / 2, color=TEAL, marker="arr-teal", sw=2.6)
    doc.text((xs[1] + box_s + xs[2]) / 2, sy1 + box_s / 2 - 12, "再 R" if zh else "2nd: R", size=18, fill=TEAL, weight="700", anchor="middle")

    draw_stage(xs[2], sy1, RS, "最终 R(S(L))" if zh else "Final R(S(L))", "夹角 45°" if zh else "Angle 45°", OLIVE_BG, OLIVE)

    # Matrix box for RS on the right
    mx = 774.0
    doc.rect(mx - 12, r1y + 78, 292, 188, rx=10, fill=TEAL_BG, stroke=TEAL_BD, sw=1.2)
    doc.text(mx + 134, r1y + 104, "复合矩阵 RS" if zh else "Product Matrix RS", size=19, fill=TEAL, weight="700", anchor="middle")
    doc.text(mx + 18, r1y + 154, "RS =", size=21, fill=INK, weight="700")
    _draw_matrix_box(doc, mx + 82, r1y + 116, [["0", "1"], ["−1", "1"]], [TEAL, RUST], col_w=46, row_h=28)
    doc.text(mx + 134, r1y + 212, "î → (0, 1)，ĵ → (−1, 1)" if zh else "î → (0, 1), ĵ → (−1, 1)", size=18, fill=INK, weight="700", anchor="middle")
    doc.text(mx + 134, r1y + 244, "两列夹角 45°（靠拢）" if zh else "Columns 45° apart (acute)", size=18, fill=OLIVE, weight="700", anchor="middle")

    # Row 2: SR (Rotate R first, then Shear S)
    r2y = r1y + 300
    doc.panel(
        36, r2y, 1048, 284,
        step="2",
        title="SR：先施加右边 R（逆时针转 90°），再施加左边 S（剪切）"
        if zh
        else "SR: Apply Right Matrix R (Rotate 90°) First, Then Left S (Shear)",
        title_color=RUST,
    )
    sy2 = r2y + 78
    draw_stage(xs[0], sy2, I2, "原图 L" if zh else "Original L", "î=(1,0), ĵ=(0,1)", SAND, AMBER)
    doc.arrow(xs[0] + box_s + 14, sy2 + box_s / 2, xs[1] - 14, sy2 + box_s / 2, color=RUST, marker="arr-rust", sw=2.6)
    doc.text((xs[0] + box_s + xs[1]) / 2, sy2 + box_s / 2 - 12, "先 R" if zh else "1st: R", size=18, fill=RUST, weight="700", anchor="middle")

    draw_stage(xs[1], sy2, R, "旋转后 R(L)" if zh else "After Rotate R", "î=(0,1), ĵ=(−1,0)", BLUE_BG, BLUE)
    doc.arrow(xs[1] + box_s + 14, sy2 + box_s / 2, xs[2] - 14, sy2 + box_s / 2, color=RUST, marker="arr-rust", sw=2.6)
    doc.text((xs[1] + box_s + xs[2]) / 2, sy2 + box_s / 2 - 12, "再 S" if zh else "2nd: S", size=18, fill=RUST, weight="700", anchor="middle")

    draw_stage(xs[2], sy2, SR, "最终 S(R(L))" if zh else "Final S(R(L))", "夹角 135°" if zh else "Angle 135°", RUST_BG, RUST)

    # Matrix box for SR on the right
    doc.rect(mx - 12, r2y + 78, 292, 188, rx=10, fill=RUST_BG, stroke=RUST_BD, sw=1.2)
    doc.text(mx + 134, r2y + 104, "复合矩阵 SR" if zh else "Product Matrix SR", size=19, fill=RUST, weight="700", anchor="middle")
    doc.text(mx + 18, r2y + 154, "SR =", size=21, fill=INK, weight="700")
    _draw_matrix_box(doc, mx + 82, r2y + 116, [["1", "1"], ["−1", "0"]], [TEAL, RUST], col_w=46, row_h=28)
    doc.text(mx + 134, r2y + 212, "î → (1, 1)，ĵ → (−1, 0)" if zh else "î → (1, 1), ĵ → (−1, 0)", size=18, fill=INK, weight="700", anchor="middle")
    doc.text(mx + 134, r2y + 244, "两列夹角 135°（张开）" if zh else "Columns 135° apart (obtuse)", size=18, fill=RUST, weight="700", anchor="middle")

    doc.footer(
        r2y + 296,
        [
            "矩阵乘法像函数复合 f(g(x))，从右往左作用：RS 先剪切再旋转，SR 先旋转再剪切，次序互换则结果不同。"
            if zh
            else "Matrix products read right to left like f(g(x)): RS shears then rotates; SR rotates then shears.",
            "只盯青色 î 与砖红 ĵ 的落点就能立刻区分：RS 得 45° 锐角，SR 得 135° 钝角，因此 RS ≠ SR。"
            if zh
            else "Track just teal î and rust ĵ: RS ends at 45° while SR ends at 135°, proving RS ≠ SR.",
        ],
        line_h=34,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 57: 3D rotation +90 deg about +y axis (before & after basis vectors)
# ---------------------------------------------------------------------------

def build_fig57(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=872,
        lang=lang,
        aria_label=(
            "三维绕 y 轴逆时针旋转 90° 前后三根基向量对照：ĵ=(0,1,0) 位于固定转轴上保持不动，î 落到 (0,0,-1)，k̂ 落到 (1,0,0)，三列构成 3×3 旋转矩阵"
            if zh
            else "3D 90-degree counterclockwise rotation about the +y axis: ĵ=(0,1,0) stays fixed on the axis, î lands at (0,0,-1), and k̂ lands at (1,0,0), forming the three columns of the 3x3 rotation matrix"
        ),
    )
    y0 = doc.header(
        "三维绕 y 轴逆时针转 90°：基向量落点排成三列"
        if zh
        else "3D Rotation About +y by 90°: Basis Tips Form the Matrix",
        "右手定则确定绕 +y 轴正向：沿轴的 ĵ 保持不动，î 与 k̂ 在 xz 平面内逆时针互换"
        if zh
        else "Right-hand rule fixes +90° about +y: ĵ stays fixed while î and k̂ rotate in the xz-plane",
    )

    s = 104.0

    def proj(x: float, y: float, z: float, ox: float, oy: float) -> tuple[float, float]:
        return iso_project(x, y, z, ox=ox, oy=oy, scale=s, ex=(-0.78, 0.34), ey=(0.84, 0.28), ez=(0.0, -0.96))

    def xz_arc(ox: float, oy: float, radius: float, a0_deg: float, a1_deg: float, steps: int = 24) -> list[tuple[float, float]]:
        pts = []
        for i in range(steps + 1):
            a = math.radians(a0_deg + (a1_deg - a0_deg) * i / steps)
            pts.append(proj(radius * math.sin(a), 0.0, radius * math.cos(a), ox, oy))
        return pts

    def draw_3d_axes(ox: float, oy: float) -> None:
        # Faint xz reference sheet in [-1.15, 1.15]^2
        plane_pts = [
            proj(1.15, 0, 1.15, ox, oy),
            proj(-1.15, 0, 1.15, ox, oy),
            proj(-1.15, 0, -1.15, ox, oy),
            proj(1.15, 0, -1.15, ox, oy),
        ]
        doc.polygon(plane_pts, fill=SAND_LIGHT, stroke=BORDER, sw=1.1, opacity=0.55)
        # Negative extensions (dashed)
        doc.line(*proj(0, 0, 0, ox, oy), *proj(-1.2, 0, 0, ox, oy), stroke=BORDER, sw=1.4, dash="4 4")
        doc.line(*proj(0, 0, 0, ox, oy), *proj(0, -0.8, 0, ox, oy), stroke=BORDER, sw=1.4, dash="4 4")
        doc.line(*proj(0, 0, 0, ox, oy), *proj(0, 0, -1.35, ox, oy), stroke=AXIS, sw=1.5, dash="5 4")
        # Positive axes
        doc.arrow(*proj(0, 0, 0, ox, oy), *proj(1.42, 0, 0, ox, oy), color=AXIS, marker="arr-axis", sw=1.7)
        doc.arrow(*proj(0, 0, 0, ox, oy), *proj(0, 1.48, 0, ox, oy), color=OLIVE, marker="arr-olive", sw=2.0)
        doc.arrow(*proj(0, 0, 0, ox, oy), *proj(0, 0, 1.38, ox, oy), color=AXIS, marker="arr-axis", sw=1.7)
        # Axis labels placed clear of the arrows
        px_end = proj(1.42, 0, 0, ox, oy)
        py_end = proj(0, 1.48, 0, ox, oy)
        pz_end = proj(0, 0, 1.38, ox, oy)
        pzn_end = proj(0, 0, -1.35, ox, oy)
        doc.text(px_end[0] - 8, px_end[1] + 8, "+x", size=18, fill=MUTED, weight="700", anchor="end")
        doc.text(py_end[0] + 8, py_end[1] + 8, "+y", size=18, fill=OLIVE, weight="700")
        doc.text(pz_end[0], pz_end[1] - 6, "+z", size=18, fill=MUTED, weight="700", anchor="middle")
        doc.text(pzn_end[0], pzn_end[1] + 20, "−z", size=18, fill=MUTED, weight="700", anchor="middle")

    # Panel 1: Before rotation
    p1x, p1y, p1w, p1h = 36, y0 + 18, 492, 530
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="变换前：标准基与绕 +y 轴正向" if zh else "Before: Standard Basis & +y Axis",
        title_color=TEAL,
    )
    ox1, oy1 = p1x + 244, p1y + 245
    draw_3d_axes(ox1, oy1)
    o1 = proj(0, 0, 0, ox1, oy1)
    pi1 = proj(1, 0, 0, ox1, oy1)
    pj1 = proj(0, 1, 0, ox1, oy1)
    pk1 = proj(0, 0, 1, ox1, oy1)
    doc.arrow(o1[0], o1[1], pi1[0], pi1[1], color=TEAL, marker="arr-teal", sw=3.6)
    doc.arrow(o1[0], o1[1], pj1[0], pj1[1], color=OLIVE, marker="arr-olive", sw=3.8)
    doc.arrow(o1[0], o1[1], pk1[0], pk1[1], color=RUST, marker="arr-rust", sw=3.6)
    # Positive rotation sweep in the xz-plane: +z -> +x (right-hand rule about +y)
    doc.polyline(xz_arc(ox1, oy1, 0.62, 14, 76), stroke=AMBER, sw=2.4, marker_end="arr-amber")
    doc.text(ox1 - 54, oy1 - 34, "+90° 正向" if zh else "+90° CCW", size=18, fill=AMBER, weight="700", anchor="end", halo=PANEL)
    doc.circle(o1[0], o1[1], 4.5, fill=INK)
    # Basis labels
    doc.text(pi1[0] - 10, pi1[1] - 10, "î = (1, 0, 0)", size=18, fill=TEAL, weight="700", anchor="end", halo=PANEL)
    doc.text(ox1 + 12, pj1[1] + 34, "ĵ = (0, 1, 0)", size=18, fill=OLIVE, weight="700", anchor="start", halo=PANEL)
    doc.text(pk1[0] + 12, pk1[1] + 8, "k̂ = (0, 0, 1)", size=18, fill=RUST, weight="700", halo=PANEL)
    doc.callout(
        p1x + 18, p1y + 430, p1w - 36, 84,
        [
            ("右手拇指指向 +y 轴（固定转轴）" if zh else "Right-hand thumb points along the fixed +y axis", OLIVE, "700"),
            ("四指从 +z 弯向 +x，再从 +x 弯向 −z" if zh else "Fingers curl +z → +x, then +x → −z", BODY, ""),
        ],
        fill=OLIVE_BG, stroke=OLIVE_BD, size=18, line_h=30, pad_top=30,
    )

    # Panel 2: After +90 deg about +y + 3x3 matrix columns
    p2x, p2y, p2w, p2h = 548, y0 + 18, 536, 530
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="变换后：三个落点排成 3×3 矩阵" if zh else "After +90°: Three Tips = 3×3 Matrix",
        title_color=RUST,
    )
    ox2, oy2 = p2x + 168, p2y + 245
    draw_3d_axes(ox2, oy2)
    o2 = proj(0, 0, 0, ox2, oy2)
    # Rotation sweeps: k̂ (+z -> +x) rust; î (+x -> -z) teal
    doc.polyline(xz_arc(ox2, oy2, 0.62, 14, 76), stroke=RUST, sw=2.2, dash="4 3", marker_end="arr-rust")
    doc.polyline(xz_arc(ox2, oy2, 0.62, 102, 166), stroke=TEAL, sw=2.2, dash="4 3", marker_end="arr-teal")
    # Transformed basis arrows: î'=(0,0,-1) teal, ĵ'=(0,1,0) olive, k̂'=(1,0,0) rust
    pi2 = proj(0, 0, -1, ox2, oy2)
    pj2 = proj(0, 1, 0, ox2, oy2)
    pk2 = proj(1, 0, 0, ox2, oy2)
    doc.arrow(o2[0], o2[1], pi2[0], pi2[1], color=TEAL, marker="arr-teal", sw=3.8)
    doc.arrow(o2[0], o2[1], pj2[0], pj2[1], color=OLIVE, marker="arr-olive", sw=3.8)
    doc.arrow(o2[0], o2[1], pk2[0], pk2[1], color=RUST, marker="arr-rust", sw=3.8)
    doc.circle(o2[0], o2[1], 4.5, fill=INK)
    doc.text(pk2[0] - 4, pk2[1] - 10, "k̂′", size=19, fill=RUST, weight="700", anchor="end", halo=PANEL)
    doc.text(pi2[0] + 18, pi2[1] + 24, "î′", size=19, fill=TEAL, weight="700", halo=PANEL)
    doc.text(pj2[0] - 6, pj2[1] + 30, "ĵ′ 不动" if zh else "ĵ′ fixed", size=18, fill=OLIVE, weight="700", anchor="end", halo=PANEL)

    # Color-coded 3x3 matrix card on the right inside Panel 2
    mx2 = p2x + 348
    doc.rect(mx2, p2y + 70, 172, 214, rx=10, fill=SAND_LIGHT, stroke=AMBER_BD, sw=1.2)
    doc.text(mx2 + 86, p2y + 98, "三列即落点" if zh else "Columns = Tips", size=18, fill=INK, weight="700", anchor="middle")
    doc.text(mx2 + 44, p2y + 126, "î′", size=18, fill=TEAL, weight="700", anchor="middle")
    doc.text(mx2 + 86, p2y + 126, "ĵ′", size=18, fill=OLIVE, weight="700", anchor="middle")
    doc.text(mx2 + 128, p2y + 126, "k̂′", size=18, fill=RUST, weight="700", anchor="middle")
    _draw_matrix_box(
        doc, mx2 + 11, p2y + 134,
        [["0", "0", "−1"], ["0", "1", "0"], ["1", "0", "0"]],
        [TEAL, OLIVE, RUST],
        col_w=42, row_h=27, size=19,
    )
    doc.text(mx2 + 86, p2y + 254, "det = +1", size=18, fill=OLIVE, weight="700", anchor="middle")
    doc.text(mx2 + 86, p2y + 276, "(x,y,z)→(z,y,−x)", size=18, fill=MUTED, anchor="middle")

    doc.callout(
        p2x + 18, p2y + 430, p2w - 36, 84,
        [
            ("固定轴检查：绕 y 轴旋转，第 2 列必为单位向量 (0, 1, 0)" if zh else "Axis check: rotation around y keeps column 2 = (0, 1, 0)", INK, "700"),
            ("若把 î′ 与 k̂′ 写反，旋转方向立刻反转为 −90°" if zh else "Swapping signs of î′ and k̂′ flips the turn to −90°", RUST, "700"),
        ],
        fill=RUST_BG, stroke=RUST_BD, size=18, line_h=30, pad_top=30,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "三维线性变换仍只需盯住 3 根基向量：î → (0,0,−1)、ĵ → (0,1,0)、k̂ → (1,0,0)，按列排开就是 3×3 矩阵。"
            if zh
            else "Tracking 3 basis vectors fixes all of 3D: î→(0,0,−1), ĵ→(0,1,0), k̂→(1,0,0) form the 3 columns.",
            "任意向量 (x, y, z) 落到 x·î′ + y·ĵ′ + z·k̂′ = (z, y, −x)，其中 y 分量位于转轴上始终不变。"
            if zh
            else "Any (x, y, z) lands at x·î′ + y·ĵ′ + z·k̂′ = (z, y, −x); its y-component stays fixed.",
        ],
        line_h=36,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 58: Null space — different inputs collapse to one output point
# ---------------------------------------------------------------------------

def build_fig58(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=840,
        lang=lang,
        aria_label=(
            "矩阵 A=[[1,1],[2,2]] 把整个平面压到直线 y=2x 上：输入平面里的 (1,0)、(0,1)、(2,-1) 落在同一条纤维 x+y=1 上，差值 (-1,1) 落在零空间 x+y=0 上并被送到原点"
            if zh
            else "Matrix A=[[1,1],[2,2]] flattens the plane onto line y=2x: inputs (1,0), (0,1), (2,-1) lie on one fiber x+y=1, their difference (-1,1) lies in the null space x+y=0 and maps to the origin"
        ),
    )
    y0 = doc.header(
        "零空间：不同输入被压到同一点，差值落进零空间"
        if zh
        else "Null Space: Different Inputs Land on the Same Point",
        "矩阵把整个平面压到直线 y = 2x 上：(1, 0) 与 (0, 1) 都落到同一点 (1, 2)，它们的差 (1, −1) 被送到原点"
        if zh
        else "Flatten the plane onto y = 2x: (1, 0) and (0, 1) both land on (1, 2), and (1, −1) maps to (0, 0)",
    )

    # Panel 1: input plane with null-space line, fiber, and difference vector
    p1x, p1y, p1w, p1h = 36, y0 + 18, 514, 530
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="输入平面：一整条纤维都落到同一点" if zh else "Input: a whole fiber of solutions",
        title_color=TEAL,
    )
    pl1 = Plot2D(doc, p1x + 92, p1y + 72, 330, 330, xlim=(-2.25, 2.25), ylim=(-2.25, 2.25))
    pl1.grid([-2, -1, 1, 2], [-2, -1, 1, 2])
    pl1.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=8, ylabel_dy=4)

    # Null-space line x + y = 0 (through the origin)
    doc.line(*pl1.pt(-2.25, 2.25), *pl1.pt(2.25, -2.25), stroke=AMBER_BG, sw=11.0)
    doc.line(*pl1.pt(-2.22, 2.22), *pl1.pt(2.22, -2.22), stroke=AMBER, sw=2.8)
    doc.text(pl1.px(-0.95), pl1.py(-1.35), "零空间 x + y = 0" if zh else "Null space x + y = 0", size=18, fill=AMBER, weight="700", anchor="middle", halo=PANEL)

    # Fiber x + y = 1 containing every preimage of (1, 2)
    doc.line(*pl1.pt(-1.2, 2.2), *pl1.pt(2.2, -1.2), stroke=TEAL, sw=2.4, dash="7 5")
    doc.text(pl1.px(0.45), pl1.py(1.75), "纤维 x + y = 1" if zh else "Fiber x + y = 1", size=18, fill=TEAL, weight="700", anchor="middle", halo=PANEL)

    # Inputs x0 = (1, 0), x1 = (0, 1) and x2 = (2, -1)
    o = pl1.pt(0, 0)
    p0 = pl1.pt(1, 0)
    p1 = pl1.pt(0, 1)
    p2 = pl1.pt(2, -1)
    doc.arrow(o[0], o[1], p0[0], p0[1], color=TEAL, marker="arr-teal", sw=3.2)
    doc.arrow(o[0], o[1], p1[0], p1[1], color=RUST, marker="arr-rust", sw=3.2)
    doc.circle(p0[0], p0[1], 5.0, fill=TEAL, stroke=PANEL, sw=1.8)
    doc.circle(p1[0], p1[1], 5.0, fill=RUST, stroke=PANEL, sw=1.8)
    doc.circle(p2[0], p2[1], 5.5, fill=BLUE, stroke=PANEL, sw=1.8)
    # Difference x1 - x0 = (-1, 1) lives in the null space direction
    dxs, dys = p1[0] - p0[0], p1[1] - p0[1]
    dl = math.hypot(dxs, dys)
    doc.arrow(p0[0] + dxs / dl * 9, p0[1] + dys / dl * 9, p1[0] - dxs / dl * 10, p1[1] - dys / dl * 10,
              color=AMBER, marker="arr-amber", sw=3.0)
    doc.math_text("x_0 = (1, 0)", x=pl1.px(1.08), y=pl1.py(-0.3), size=18, fill=TEAL, weight="700", halo=PANEL)
    doc.math_text("x_1 = (0, 1)", x=pl1.px(0.14), y=pl1.py(1.25), size=18, fill=RUST, weight="700", halo=PANEL)
    doc.math_text("x_2 = (2, −1)", x=pl1.px(2.1), y=pl1.py(-0.72), size=18, fill=BLUE, weight="700", anchor="end", halo=PANEL)
    doc.text(pl1.px(0.68), pl1.py(0.62), "d = (−1, 1)", size=18, fill=AMBER, weight="700", halo=PANEL)

    doc.callout(
        p1x + 18, p1y + 424, p1w - 36, 90,
        [
            ("A x_0 = A x_1 = (1, 2)；差 d = x_1 − x_0 = (−1, 1)" if zh else "A x_0 = A x_1 = (1, 2);  d = x_1 − x_0 = (−1, 1)", INK, "700"),
            ("A d = (0, 0)：这个差被压到原点，正是零空间里的向量" if zh else "A d = (0, 0): the difference is crushed to the origin", RUST, ""),
        ],
        fill=SAND_LIGHT, stroke=AMBER_BD, size=18, line_h=32, pad_top=32,
    )

    # Panel 2: output plane — the whole fiber lands on one point
    p2x, p2y, p2w, p2h = 570, y0 + 18, 514, 530
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="输出平面：三个输入只剩一个落点" if zh else "Output: three inputs, one point",
        title_color=RUST,
    )
    pl2 = Plot2D(doc, p2x + 92, p2y + 72, 330, 330, xlim=(-2.25, 2.25), ylim=(-2.25, 2.25))
    pl2.grid([-2, -1, 1, 2], [-2, -1, 1, 2])
    pl2.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=8, ylabel_dy=4)

    # Column space = line y = 2x (the only outputs available)
    doc.line(*pl2.pt(-1.1, -2.2), *pl2.pt(1.1, 2.2), stroke=TEAL_BG, sw=12.0)
    doc.line(*pl2.pt(-1.12, -2.24), *pl2.pt(1.12, 2.24), stroke=TEAL, sw=2.8)
    doc.text(pl2.px(-0.2), pl2.py(-1.75), "列空间（输出线）y = 2x" if zh else "Column space: the line y = 2x", size=18, fill=TEAL, weight="700", halo=PANEL)

    o2 = pl2.pt(0, 0)
    pv = pl2.pt(1, 2)
    doc.arrow(o2[0], o2[1], pv[0], pv[1], color=OLIVE, marker="arr-olive", sw=3.6)
    doc.circle(pv[0], pv[1], 6.0, fill=OLIVE, stroke=PANEL, sw=2.0)
    doc.math_text("A x_0 = A x_1 = (1, 2)", x=pl2.px(0.72), y=pl2.py(1.72), size=18, fill=OLIVE, weight="700", anchor="end", halo=PANEL)
    # Origin: the entire null-space line collapses here
    doc.circle(o2[0], o2[1], 11.0, fill="none", stroke=AMBER, sw=2.4, dash="4 3")
    doc.circle(o2[0], o2[1], 3.0, fill=AMBER)
    doc.text(pl2.px(0.2), pl2.py(-0.34), "整条零空间 → (0, 0)" if zh else "whole null space → (0, 0)", size=18, fill=AMBER, weight="700", halo=PANEL)

    doc.callout(
        p2x + 18, p2y + 424, p2w - 36, 90,
        [
            ("A(x_0 + t·d) = A x_0 + t·A d = (1, 2)，对任意 t 成立" if zh else "A(x_0 + t·d) = A x_0 + t·A d = (1, 2) for every t", INK, "700"),
            ("全部解 = 特解 x_0 + 零空间（过 x_0 的平行线）" if zh else "All solutions = x_0 + null space (a line through x_0)", RUST, ""),
        ],
        fill=SAND_LIGHT, stroke=AMBER_BD, size=18, line_h=32, pad_top=32,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "零空间 = 所有满足 A x = 0 的输入 x；本例是直线 x + y = 0，方向 (1, −1)。"
            if zh
            else "Null space = every input x with Ax = 0; here the line x + y = 0, direction (1, −1).",
            "若 x_0 是一个特解，全部解 = x_0 + 零空间：把零空间整体平移，就得到过 x_0 的平行线。"
            if zh
            else "Given one solution x_0, all solutions are x_0 + null space: the line through x_0 parallel to it.",
        ],
        line_h=36,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 59: Non-square matrices — columns = inputs, rows = outputs
# ---------------------------------------------------------------------------

def build_fig59(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=848,
        lang=lang,
        aria_label=(
            "非方阵读尺寸：3×2 矩阵有两列三个数，把平面送入三维空间，两列 (1,0,1) 与 (0,1,1) 张成空间里的一张平面；2×3 矩阵有三列两个数，把三维空间压到平面，第三列等于前两列之和"
            if zh
            else "Non-square matrix shapes: a 3x2 matrix has two columns of three numbers, lifting the plane into 3D where columns (1,0,1) and (0,1,1) span a plane; a 2x3 matrix has three columns of two numbers, flattening 3D onto the plane with column 3 = column 1 + column 2"
        ),
    )
    y0 = doc.header(
        "读矩阵的尺寸：3×2 把平面送入空间，2×3 把空间压到平面"
        if zh
        else "Matrix Shape: 3×2 Lifts the Plane, 2×3 Flattens Space",
        "列数 = 输入维数（几个基向量），行数 = 输出维数（每个落点几个坐标）"
        if zh
        else "Columns = input dimension (basis vectors), rows = output dimension (coordinates per tip)",
    )

    # Panel 1: 3x2 matrix (plane -> space)
    p1x, p1y, p1w, p1h = 36, y0 + 18, 514, 540
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="3×2：平面 → 空间（2 列，3 行）" if zh else "3×2: Plane → Space (2 cols, 3 rows)",
        title_color=TEAL,
    )
    # Input plane (2D)
    in1 = Plot2D(doc, p1x + 26, p1y + 96, 150, 150, xlim=(-0.5, 1.9), ylim=(-0.5, 1.9))
    doc.polygon([in1.pt(0, 0), in1.pt(1, 0), in1.pt(1, 1), in1.pt(0, 1)], fill=SAND_LIGHT, stroke=BORDER, sw=1.2)
    o_in1 = in1.pt(0, 0)
    doc.arrow(o_in1[0], o_in1[1], *in1.pt(1, 0), color=TEAL, marker="arr-teal", sw=2.6)
    doc.arrow(o_in1[0], o_in1[1], *in1.pt(0, 1), color=OLIVE, marker="arr-olive", sw=2.6)
    doc.text(in1.px(0.52), in1.py(-0.2), "î", size=18, fill=TEAL, weight="700", anchor="middle")
    doc.text(in1.px(-0.12), in1.py(0.55), "ĵ", size=18, fill=OLIVE, weight="700", anchor="end")
    doc.text(p1x + 101, p1y + 282, "输入：平面（2 维）" if zh else "Input: plane (2D)", size=18, fill=MUTED, weight="700", anchor="middle")

    # Arrow A
    doc.arrow(p1x + 186, p1y + 171, p1x + 240, p1y + 171, color=INK, marker="arr-ink", sw=2.6)
    doc.text(p1x + 213, p1y + 158, "A", size=21, fill=INK, weight="700", anchor="middle", font_family=FONT_SERIF, italic=True)

    # Output space (3D)
    s1 = 62.0
    ox1, oy1 = p1x + 382, p1y + 236

    def proj1(x: float, y: float, z: float) -> tuple[float, float]:
        return iso_project(x, y, z, ox=ox1, oy=oy1, scale=s1, ex=(-0.78, 0.34), ey=(0.84, 0.28), ez=(0.0, -0.96))

    # Axes
    o1 = proj1(0, 0, 0)
    doc.line(*o1, *proj1(-1.0, 0, 0), stroke=BORDER, sw=1.3, dash="4 4")
    doc.line(*o1, *proj1(0, -0.8, 0), stroke=BORDER, sw=1.3, dash="4 4")
    doc.line(*o1, *proj1(0, 0, -1.0), stroke=BORDER, sw=1.3, dash="4 4")
    doc.arrow(*o1, *proj1(1.35, 0, 0), color=AXIS, marker="arr-axis", sw=1.6)
    doc.arrow(*o1, *proj1(0, 1.35, 0), color=AXIS, marker="arr-axis", sw=1.6)
    doc.arrow(*o1, *proj1(0, 0, 1.62), color=AXIS, marker="arr-axis", sw=1.6)
    doc.text(proj1(-1.0, 0, 0)[0] - 2, proj1(-1.0, 0, 0)[1] + 18, "−x", size=18, fill=MUTED, anchor="middle")
    doc.text(proj1(0, 1.35, 0)[0] + 8, proj1(0, 1.35, 0)[1] + 8, "+y", size=18, fill=MUTED, weight="700")
    doc.text(proj1(1.35, 0, 0)[0] - 8, proj1(1.35, 0, 0)[1] + 8, "+x", size=18, fill=MUTED, weight="700", anchor="end")
    doc.text(proj1(0, 0, 1.62)[0], proj1(0, 0, 1.62)[1] - 6, "+z", size=18, fill=MUTED, weight="700", anchor="middle")

    # Column space parallelogram (spanned by the two columns)
    c1p = proj1(1, 0, 1)
    c2p = proj1(0, 1, 1)
    sump = proj1(1, 1, 2)
    doc.polygon([o1, c1p, sump, c2p], fill=TEAL_BG, stroke=TEAL, sw=2.0, opacity=0.72)
    doc.arrow(o1[0], o1[1], c1p[0], c1p[1], color=TEAL, marker="arr-teal", sw=3.2)
    doc.arrow(o1[0], o1[1], c2p[0], c2p[1], color=RUST, marker="arr-rust", sw=3.2)
    doc.math_text("c_1", x=c1p[0] - 8, y=c1p[1] - 6, size=18, fill=TEAL, weight="700", anchor="end", halo=PANEL)
    doc.math_text("c_2", x=c2p[0] + 8, y=c2p[1] - 6, size=18, fill=RUST, weight="700", anchor="start", halo=PANEL)
    doc.text(p1x + 382, p1y + 300, "输出：空间（3 维）" if zh else "Output: space (3D)", size=18, fill=MUTED, weight="700", anchor="middle")

    # Matrix A (3x2) + column readings
    doc.text(p1x + 36, p1y + 374, "A =", size=21, fill=INK, weight="700")
    _draw_matrix_box(
        doc, p1x + 90, p1y + 320,
        [["1", "0", "1"], ["0", "1", "1"]],
        [TEAL, RUST],
        col_w=46, row_h=28, size=20,
    )
    doc.text(p1x + 222, p1y + 346, "列 1 → (1, 0, 1)：î 的落点" if zh else "col 1 → (1, 0, 1): tip of î", size=18, fill=TEAL, weight="700")
    doc.text(p1x + 222, p1y + 378, "列 2 → (0, 1, 1)：ĵ 的落点" if zh else "col 2 → (0, 1, 1): tip of ĵ", size=18, fill=RUST, weight="700")
    doc.text(p1x + 222, p1y + 410, "3 行 → 每个落点 3 个坐标" if zh else "3 rows → 3 coordinates per tip", size=18, fill=BODY)

    doc.callout(
        p1x + 18, p1y + 436, p1w - 36, 88,
        [
            ("3×2：2 列 = 2 个输入基向量，3 行 = 落点 3 个坐标" if zh else "3×2: 2 cols = 2 inputs; 3 rows = 3 outputs", INK, "700"),
            ("列空间 = 两列张成的平面，两列不共线 → 秩 2 满列秩" if zh else "The two columns span a plane; rank 2 = min(3, 2)", TEAL, "700"),
        ],
        fill=TEAL_BG, stroke=TEAL_BD, size=18, line_h=32, pad_top=32,
    )

    # Panel 2: 2x3 matrix (space -> plane)
    p2x, p2y, p2w, p2h = 570, y0 + 18, 514, 540
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="2×3：空间 → 平面（3 列，2 行）" if zh else "2×3: Space → Plane (3 cols, 2 rows)",
        title_color=RUST,
    )
    s2 = 46.0
    ox2, oy2 = p2x + 128, p2y + 208

    def proj2(x: float, y: float, z: float) -> tuple[float, float]:
        return iso_project(x, y, z, ox=ox2, oy=oy2, scale=s2, ex=(-0.78, 0.34), ey=(0.84, 0.28), ez=(0.0, -0.96))

    o2 = proj2(0, 0, 0)
    doc.line(*o2, *proj2(-1.0, 0, 0), stroke=BORDER, sw=1.3, dash="4 4")
    doc.line(*o2, *proj2(0, -0.8, 0), stroke=BORDER, sw=1.3, dash="4 4")
    doc.line(*o2, *proj2(0, 0, -1.25), stroke=AXIS, sw=1.4, dash="5 4")
    doc.arrow(*o2, *proj2(1.3, 0, 0), color=AXIS, marker="arr-axis", sw=1.6)
    doc.arrow(*o2, *proj2(0, 1.3, 0), color=AXIS, marker="arr-axis", sw=1.6)
    doc.arrow(*o2, *proj2(0, 0, 1.3), color=AXIS, marker="arr-axis", sw=1.6)
    doc.text(proj2(1.3, 0, 0)[0] - 8, proj2(1.3, 0, 0)[1] + 8, "+x", size=18, fill=MUTED, weight="700", anchor="end")
    doc.text(proj2(0, 1.3, 0)[0] + 8, proj2(0, 1.3, 0)[1] + 8, "+y", size=18, fill=MUTED, weight="700")
    doc.text(proj2(0, 0, 1.3)[0], proj2(0, 0, 1.3)[1] - 6, "+z", size=18, fill=MUTED, weight="700", anchor="middle")
    doc.text(proj2(0, 0, -1.25)[0], proj2(0, 0, -1.25)[1] + 20, "−z", size=18, fill=MUTED, weight="700", anchor="middle")
    # Input basis vectors of 3D
    i2p, j2p, k2p = proj2(1, 0, 0), proj2(0, 1, 0), proj2(0, 0, 1)
    doc.arrow(o2[0], o2[1], i2p[0], i2p[1], color=TEAL, marker="arr-teal", sw=2.8)
    doc.arrow(o2[0], o2[1], j2p[0], j2p[1], color=OLIVE, marker="arr-olive", sw=2.8)
    doc.arrow(o2[0], o2[1], k2p[0], k2p[1], color=RUST, marker="arr-rust", sw=2.8)
    doc.text(i2p[0] - 3, i2p[1] + 2, "î", size=18, fill=TEAL, weight="700", anchor="end", halo=PANEL)
    doc.text(j2p[0] + 4, j2p[1] + 2, "ĵ", size=18, fill=OLIVE, weight="700", halo=PANEL)
    doc.text(k2p[0] + 10, k2p[1] + 8, "k̂", size=18, fill=RUST, weight="700", halo=PANEL)
    doc.text(p2x + 128, p2y + 318, "输入：空间（3 维）" if zh else "Input: space (3D)", size=18, fill=MUTED, weight="700", anchor="middle")

    # Arrow B
    doc.arrow(p2x + 232, p2y + 190, p2x + 284, p2y + 190, color=INK, marker="arr-ink", sw=2.6)
    doc.text(p2x + 258, p2y + 177, "B", size=21, fill=INK, weight="700", anchor="middle", font_family=FONT_SERIF, italic=True)

    # Output plane (2D) with three columns
    out2 = Plot2D(doc, p2x + 304, p2y + 96, 190, 190, xlim=(-0.5, 2.0), ylim=(-0.5, 2.0))
    doc.polygon([out2.pt(0, 0), out2.pt(1, 0), out2.pt(1, 1), out2.pt(0, 1)], fill=SAND_LIGHT, stroke=BORDER, sw=1.2)
    doc.line(*out2.pt(1, 0), *out2.pt(1, 1), stroke=OLIVE, sw=1.6, dash="4 3")
    doc.line(*out2.pt(0, 1), *out2.pt(1, 1), stroke=OLIVE, sw=1.6, dash="4 3")
    o_out2 = out2.pt(0, 0)
    doc.arrow(o_out2[0], o_out2[1], *out2.pt(1, 0), color=TEAL, marker="arr-teal", sw=2.8)
    doc.arrow(o_out2[0], o_out2[1], *out2.pt(0, 1), color=OLIVE, marker="arr-olive", sw=2.8)
    doc.arrow(o_out2[0], o_out2[1], *out2.pt(1, 1), color=RUST, marker="arr-rust", sw=3.2)
    doc.math_text("b_1", x=out2.px(1.06), y=out2.py(-0.16), size=18, fill=TEAL, weight="700", halo=PANEL)
    doc.math_text("b_2", x=out2.px(-0.12), y=out2.py(1.04), size=18, fill=OLIVE, weight="700", anchor="end", halo=PANEL)
    doc.math_text("b_3", x=out2.px(1.08), y=out2.py(0.86), size=18, fill=RUST, weight="700", halo=PANEL)
    doc.text(p2x + 399, p2y + 318, "输出：平面（2 维）" if zh else "Output: plane (2D)", size=18, fill=MUTED, weight="700", anchor="middle")

    # Matrix B (2x3) + column readings
    doc.text(p2x + 32, p2y + 374, "B =", size=21, fill=INK, weight="700")
    _draw_matrix_box(
        doc, p2x + 84, p2y + 334,
        [["1", "0"], ["0", "1"], ["1", "1"]],
        [TEAL, OLIVE, RUST],
        col_w=40, row_h=28, size=20,
    )
    doc.text(p2x + 246, p2y + 352, "3 列 → 3 个输入基向量" if zh else "3 cols → 3 basis vectors", size=18, fill=INK, weight="700")
    doc.text(p2x + 246, p2y + 382, "2 行 → 每个落点 2 个坐标" if zh else "2 rows → 2 coords per tip", size=18, fill=INK, weight="700")
    doc.text(p2x + 246, p2y + 412, "列 3 = 列 1 + 列 2（共面）" if zh else "col 3 = col 1 + col 2 (flat)", size=18, fill=RUST, weight="700")

    doc.callout(
        p2x + 18, p2y + 436, p2w - 36, 88,
        [
            ("2×3：3 列 = 3 个输入基向量，2 行 = 落点 2 个坐标" if zh else "2×3: 3 cols = 3 inputs; 2 rows = 2 outputs", INK, "700"),
            ("三维被压进平面：列 3 = 列 1 + 列 2，秩 2 = min(2, 3)" if zh else "3D flattens to a plane: col 3 = col 1 + col 2, rank 2", RUST, "700"),
        ],
        fill=RUST_BG, stroke=RUST_BD, size=18, line_h=32, pad_top=32,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "列数 = 输入维数，行数 = 输出维数：3×2 从平面到空间，2×3 从空间到平面。"
            if zh
            else "Columns = inputs, rows = outputs: 3×2 maps plane→space, 2×3 maps space→plane.",
            "A 与 B 互为转置：转置交换输入与输出维数；两者的秩都是 2 = min(行, 列)。"
            if zh
            else "A and B are transposes: transposing swaps input and output; both have rank 2.",
        ],
        line_h=36,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 60: The real cross product — area as length, right-hand rule as direction
# ---------------------------------------------------------------------------

def build_fig60(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=840,
        lang=lang,
        aria_label=(
            "三维叉积：v=(0,0,2) 与 w=(0,2,0) 张成边长 2 的正方形，面积 4；v×w=-4î 垂直于此平面指向 -x，交换输入顺序后 w×v=+4î 方向翻转为 +x"
            if zh
            else "3D cross product: v=(0,0,2) and w=(0,2,0) span a square of area 4; v×w=-4î is perpendicular to the plane pointing along -x, and swapping the inputs gives w×v=+4î pointing along +x"
        ),
    )
    y0 = doc.header(
        "真正的叉积：长度是平行四边形面积，方向由右手定则决定"
        if zh
        else "The Cross Product: Length = Area, Direction = Right Hand",
        "以 v = (0, 0, 2) 与 w = (0, 2, 0) 为例：张成面积 4，v × w = −4î；交换顺序得 w × v = +4î"
        if zh
        else "With v = (0, 0, 2) and w = (0, 2, 0): area 4, v × w = −4î; swapping gives w × v = +4î",
    )

    s = 64.0

    def proj(x: float, y: float, z: float, ox: float, oy: float) -> tuple[float, float]:
        return iso_project(x, y, z, ox=ox, oy=oy, scale=s, ex=(-0.80, 0.30), ey=(0.80, 0.30), ez=(0.0, -0.94))

    def draw_scene(ox: float, oy: float, *, show_normal: str) -> None:
        o = proj(0, 0, 0, ox, oy)
        # Light dashed negative axes
        doc.line(*o, *proj(-0.7, 0, 0, ox, oy), stroke=BORDER, sw=1.3, dash="4 4")
        doc.line(*o, *proj(0, -0.7, 0, ox, oy), stroke=BORDER, sw=1.3, dash="4 4")
        doc.line(*o, *proj(0, 0, -0.7, ox, oy), stroke=BORDER, sw=1.3, dash="4 4")
        # Positive axes (z and y extend slightly past the vectors, x to 1.5)
        doc.arrow(*o, *proj(1.5, 0, 0, ox, oy), color=AXIS, marker="arr-axis", sw=1.6)
        doc.arrow(*o, *proj(0, 2.45, 0, ox, oy), color=AXIS, marker="arr-axis", sw=1.6)
        doc.arrow(*o, *proj(0, 0, 2.45, ox, oy), color=AXIS, marker="arr-axis", sw=1.6)
        px_end = proj(1.5, 0, 0, ox, oy)
        py_end = proj(0, 2.45, 0, ox, oy)
        pz_end = proj(0, 0, 2.45, ox, oy)
        if show_normal == "first":
            doc.text(px_end[0] - 8, px_end[1] + 8, "+x", size=18, fill=MUTED, weight="700", anchor="end")
        doc.text(py_end[0] + 8, py_end[1] + 8, "+y", size=18, fill=MUTED, weight="700")
        doc.text(pz_end[0], pz_end[1] - 6, "+z", size=18, fill=MUTED, weight="700", anchor="middle")

        # Parallelogram (square of side 2) spanned by v and w
        vp = proj(0, 0, 2, ox, oy)
        wp = proj(0, 2, 0, ox, oy)
        vwp = proj(0, 2, 2, ox, oy)
        doc.polygon([o, vp, vwp, wp], fill=TEAL_BG, stroke=TEAL, sw=1.9, opacity=0.80)
        # Vectors v (teal) and w (rust)
        doc.arrow(o[0], o[1], vp[0], vp[1], color=TEAL, marker="arr-teal", sw=3.4)
        doc.arrow(o[0], o[1], wp[0], wp[1], color=RUST, marker="arr-rust", sw=3.4)
        doc.text(vp[0] - 12, vp[1] + 12, "v = (0, 0, 2)", size=18, fill=TEAL, weight="700", anchor="end", halo=PANEL)
        doc.text(wp[0] - 6, wp[1] + 17, "w = (0, 2, 0)", size=18, fill=RUST, weight="700", anchor="end", halo=PANEL)
        # Area label at the parallelogram center
        cx, cy = (o[0] + vwp[0]) / 2.0, (o[1] + vwp[1]) / 2.0
        doc.text(cx, cy + 6, "面积 4" if zh else "area 4", size=19, fill=INK, weight="700", anchor="middle", halo=TEAL_BG)

        if show_normal == "first":
            np_ = proj(-4, 0, 0, ox, oy)
            doc.arrow(o[0], o[1], np_[0], np_[1], color=OLIVE, marker="arr-olive", sw=3.8)
            doc.text(np_[0] + 10, np_[1] + 6, "v × w = −4î", size=19, fill=OLIVE, weight="700", halo=PANEL)
            doc.text(np_[0] + 10, np_[1] + 32, "长度 4 = 面积" if zh else "length 4 = area", size=18, fill=OLIVE, halo=PANEL)
        else:
            ghost = proj(-4, 0, 0, ox, oy)
            doc.arrow(o[0], o[1], ghost[0], ghost[1], color=OLIVE, marker="arr-olive", sw=2.0, dash="6 5")
            doc.text(ghost[0] + 3, ghost[1] - 8, "v × w = −4î", size=18, fill=OLIVE, weight="700", anchor="end", halo=PANEL)
            np2 = proj(4, 0, 0, ox, oy)
            doc.arrow(o[0], o[1], np2[0], np2[1], color=BLUE, marker="arr-blue", sw=3.8)
            doc.text(np2[0] - 18, np2[1] + 24, "w × v = +4î", size=19, fill=BLUE, weight="700", halo=PANEL)

    # Panel 1: v x w
    p1x, p1y, p1w, p1h = 36, y0 + 18, 514, 534
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="v × w：面积 4，法向沿 −x" if zh else "v × w: area 4, normal along −x",
        title_color=TEAL,
    )
    draw_scene(p1x + 150, p1y + 285, show_normal="first")
    doc.callout(
        p1x + 18, p1y + 430, p1w - 36, 88,
        [
            ("v × w = (0·0−2·2, 2·0−0·0, 0·2−0·0) = (−4, 0, 0)", INK, "700"),
            ("长度 |v × w| = 4 = 面积，方向同时垂直于 v 与 w"
             if zh
             else "Length 4 = area; perpendicular to both v and w", OLIVE, "700"),
        ],
        fill=OLIVE_BG, stroke=OLIVE_BD, size=18, line_h=32, pad_top=32,
    )

    # Panel 2: w x v
    p2x, p2y, p2w, p2h = 570, y0 + 18, 514, 534
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="交换顺序：w × v 方向翻转为 +x" if zh else "Swap order: w × v flips the normal",
        title_color=RUST,
    )
    draw_scene(p2x + 250, p2y + 285, show_normal="swap")
    doc.callout(
        p2x + 18, p2y + 430, p2w - 36, 88,
        [
            ("w × v = (2·2, 0, 0) = +4î = −(v × w)", INK, "700"),
            ("交换输入顺序：面积不变，法向翻转 180°" if zh else "Swapped inputs: same area, normal flipped 180°", RUST, "700"),
        ],
        fill=RUST_BG, stroke=RUST_BD, size=18, line_h=32, pad_top=32,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "叉积长度 = 张成平行四边形面积（2 × 2 = 4），方向同时垂直于 v 与 w。"
            if zh
            else "Length = area of the parallelogram (2 × 2 = 4); the result is perpendicular to both v and w.",
            "交换顺序使右手定则反向：w × v = −(v × w)，长度不变、方向翻转。"
            if zh
            else "Swapping the order reverses the right hand: w × v = −(v × w), same length, opposite direction.",
        ],
        line_h=36,
    )
    return doc


# ---------------------------------------------------------------------------
# Fig 61: Coordinates as oriented areas (Cramer's rule)
# ---------------------------------------------------------------------------

def build_fig61(lang: str) -> SvgDoc:
    zh = lang == "zh"
    doc = SvgDoc(
        width=1120,
        height=840,
        lang=lang,
        aria_label=(
            "克拉默法则的面积解释：输入平面里 (î, x) 的有向面积为 y=1、(x, ĵ) 的有向面积为 x=2；经 A=[[3,1],[1,2]]（det A=5）变换后，面积统一放大 5 倍，得到 5 与 10，除以 det A = 5 还原坐标 y=1、x=2"
            if zh
            else "Area view of Cramer's rule: in the input plane, oriented area (î, x) = y = 1 and (x, ĵ) = x = 2; under A=[[3,1],[1,2]] (det A = 5) every area scales by 5 to 5 and 10, and dividing by det A recovers y = 1, x = 2"
        ),
    )
    y0 = doc.header(
        "坐标可以看成面积：用有向面积比恢复坐标，分母 det A ≠ 0"
        if zh
        else "Coordinates as Areas: Recover a Coordinate by Area Ratio",
        "取 A 的列为 c₁ = (3, 1)、c₂ = (1, 2)，det A = 5 ≠ 0；设 x = (2, 1)，则 v = A x = (7, 4)，面积统一放大 5 倍"
        if zh
        else "Columns c₁ = (3, 1), c₂ = (1, 2): det A = 5 ≠ 0; with x = (2, 1), v = A x = (7, 4) and every area is ×5",
    )

    # Panel 1: input plane — coordinates are oriented areas
    p1x, p1y, p1w, p1h = 36, y0 + 18, 514, 534
    doc.panel(
        p1x, p1y, p1w, p1h,
        step="1",
        title="变换前：坐标就是有向面积" if zh else "Input plane: coordinates as areas",
        title_color=TEAL,
    )
    pl1 = Plot2D(doc, p1x + 90, p1y + 68, 340, 340, xlim=(-0.5, 3.5), ylim=(-0.5, 3.5))
    pl1.grid([1, 2, 3], [1, 2, 3])
    pl1.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=8, ylabel_dx=8, ylabel_dy=4)
    for v in (1, 2, 3):
        doc.text(pl1.px(v), pl1.py(0.0) + 24, str(v), size=18, fill=MUTED, anchor="middle")
        doc.text(pl1.px(0.0) - 10, pl1.py(v) + 6, str(v), size=18, fill=MUTED, anchor="end")
    doc.text(pl1.px(-0.12), pl1.py(-0.16), "O", size=18, fill=MUTED, anchor="end")

    # Oriented area (i, x) = y = 1
    doc.polygon([pl1.pt(0, 0), pl1.pt(1, 0), pl1.pt(3, 1), pl1.pt(2, 1)], fill=TEAL_BG, stroke=TEAL, sw=1.9, opacity=0.82)
    # Oriented area (x, j) = x = 2
    doc.polygon([pl1.pt(0, 0), pl1.pt(2, 1), pl1.pt(2, 2), pl1.pt(0, 1)], fill=RUST_BG, stroke=RUST, sw=1.9, opacity=0.82)
    doc.text(pl1.px(1.5), pl1.py(0.50) + 6, "面积 1" if zh else "area 1", size=18, fill=TEAL, weight="700", anchor="middle", halo=TEAL_BG)
    doc.text(pl1.px(1.0), pl1.py(1.02) + 6, "面积 2" if zh else "area 2", size=18, fill=RUST, weight="700", anchor="middle", halo=RUST_BG)

    o1 = pl1.pt(0, 0)
    doc.arrow(o1[0], o1[1], *pl1.pt(1, 0), color=TEAL, marker="arr-teal", sw=2.6)
    doc.arrow(o1[0], o1[1], *pl1.pt(0, 1), color=RUST, marker="arr-rust", sw=2.6)
    doc.arrow(o1[0], o1[1], *pl1.pt(2, 1), color=OLIVE, marker="arr-olive", sw=3.4)
    doc.text(pl1.px(0.50), pl1.py(0.15), "î", size=18, fill=TEAL, weight="700", anchor="middle", halo=TEAL_BG)
    doc.text(pl1.px(-0.12), pl1.py(0.55), "ĵ", size=18, fill=RUST, weight="700", anchor="end", halo=PANEL)
    doc.math_text("x = (2, 1)", x=pl1.px(2.12), y=pl1.py(1.12), size=18, fill=OLIVE, weight="700", halo=PANEL)

    doc.callout(
        p1x + 18, p1y + 424, p1w - 36, 90,
        [
            ("有向面积(î, x) = 1 = y；有向面积(x, ĵ) = 2 = x" if zh else "Area(î, x) = 1 = y;  area(x, ĵ) = 2 = x", INK, "700"),
            ("以单位正方形为基准，两块面积正好读出坐标 (2, 1)"
             if zh
             else "The two areas read off the coordinates (2, 1)", TEAL, "700"),
        ],
        fill=TEAL_BG, stroke=TEAL_BD, size=18, line_h=32, pad_top=32,
    )

    # Panel 2: after A — every area scales by det A = 5
    p2x, p2y, p2w, p2h = 570, y0 + 18, 514, 534
    doc.panel(
        p2x, p2y, p2w, p2h,
        step="2",
        title="变换后：面积统一乘 det A = 5" if zh else "After: all areas scale by det A = 5",
        title_color=RUST,
    )
    pl2 = Plot2D(doc, p2x + 59, p2y + 66, 396, 324, xlim=(-1.0, 10.0), ylim=(-1.0, 8.0))
    pl2.grid([2, 4, 6, 8, 10], [2, 4, 6, 8])
    pl2.axes(xlabel="x", ylabel="y", x_axis_y=0.0, y_axis_x=0.0, xlabel_dx=10, ylabel_dx=8, ylabel_dy=4)
    for v in (2, 4, 6, 8, 10):
        doc.text(pl2.px(v), pl2.py(0.0) + 24, str(v), size=18, fill=MUTED, anchor="middle")
    for v in (2, 4, 6, 8):
        doc.text(pl2.px(0.0) - 10, pl2.py(v) + 6, str(v), size=18, fill=MUTED, anchor="end")

    # Oriented area (c1, v) = det A * y = 5
    doc.polygon([pl2.pt(0, 0), pl2.pt(3, 1), pl2.pt(10, 5), pl2.pt(7, 4)], fill=TEAL_BG, stroke=TEAL, sw=1.9, opacity=0.82)
    # Oriented area (v, c2) = det A * x = 10
    doc.polygon([pl2.pt(0, 0), pl2.pt(7, 4), pl2.pt(8, 6), pl2.pt(1, 2)], fill=RUST_BG, stroke=RUST, sw=1.9, opacity=0.82)
    doc.text(pl2.px(5.0), pl2.py(2.30) + 6, "面积 5" if zh else "area 5", size=18, fill=TEAL, weight="700", anchor="middle", halo=TEAL_BG)
    doc.text(pl2.px(4.6), pl2.py(3.15) + 6, "面积 10" if zh else "area 10", size=18, fill=RUST, weight="700", anchor="middle", halo=RUST_BG)

    o2 = pl2.pt(0, 0)
    doc.arrow(o2[0], o2[1], *pl2.pt(3, 1), color=TEAL, marker="arr-teal", sw=2.8)
    doc.arrow(o2[0], o2[1], *pl2.pt(1, 2), color=RUST, marker="arr-rust", sw=2.8)
    doc.arrow(o2[0], o2[1], *pl2.pt(7, 4), color=OLIVE, marker="arr-olive", sw=3.4)
    doc.math_text("c_1 = (3, 1)", x=pl2.px(3.15), y=pl2.py(0.60), size=18, fill=TEAL, weight="700", halo=PANEL)
    doc.math_text("c_2 = (1, 2)", x=pl2.px(0.90), y=pl2.py(2.52), size=18, fill=RUST, weight="700", anchor="end", halo=PANEL)
    doc.math_text("v = (7, 4)", x=pl2.px(9.92), y=pl2.py(3.15), size=18, fill=OLIVE, weight="700", anchor="end", halo=PANEL)

    doc.callout(
        p2x + 18, p2y + 402, p2w - 36, 108,
        [
            (r"y = \frac{面积(c₁, v)}{\det A} = \frac{5}{5} = 1，x = \frac{面积(v, c₂)}{\det A} = \frac{10}{5} = 2"
             if zh
             else r"y = \frac{area(c₁, v)}{\det A} = \frac{5}{5} = 1,  x = \frac{area(v, c₂)}{\det A} = \frac{10}{5} = 2", INK, "700"),
            ("分母 det A = 5 ≠ 0：同一倍率缩放，相除即还原"
             if zh
             else "Det A = 5 ≠ 0: one shared scale; divide to recover", RUST, "700"),
        ],
        fill=RUST_BG, stroke=RUST_BD, size=18, line_h=40, pad_top=34,
    )

    doc.footer(
        p1y + p1h + 18,
        [
            "有向面积按同一个倍率 det A 缩放；det A ≠ 0 才能做分母、唯一恢复坐标。"
            if zh
            else "Every oriented area scales by the same det A; det A ≠ 0 lets us divide and recover the coordinate.",
            (r"y = \frac{面积(c₁, v)}{\det A} = \frac{5}{5} = 1；x = \frac{面积(v, c₂)}{\det A} = \frac{10}{5} = 2。"
             if zh
             else r"y = \frac{area(c₁, v)}{\det A} = \frac{5}{5} = 1;  x = \frac{area(v, c₂)}{\det A} = \frac{10}{5} = 2."),
        ],
        line_h=36,
    )
    return doc


LA_BUILDERS = [
    ("la-01-vector-addition", build_fig54),
    ("la-02-span-contrast", build_fig55),
    ("la-04-noncommute-order", build_fig56),
    ("la-05-3d-rotation-y", build_fig57),
    ("la-07-nullspace-fiber", build_fig58),
    ("la-08-nonsquare-dims", build_fig59),
    ("la-10-cross-product", build_fig60),
    ("la-12-cramer-area", build_fig61),
]


def generate_la() -> list[Path]:
    truth_a = verify_la_part_a_truth()
    truth_b = verify_la_part_b_truth()
    generated: list[Path] = []
    for stem, builder in LA_BUILDERS:
        for lang in ("zh", "en"):
            out_path = OUT_DIR / f"{stem}-{lang}.svg"
            builder(lang).save(out_path)
            generated.append(out_path)
    print("Linear Algebra truth assertions PASSED:")
    for k, v in {**truth_a, **truth_b}.items():
        print(f"  {k}: {v}")
    print(f"Generated {len(generated)} Linear Algebra SVGs in {OUT_DIR}")
    return generated


if __name__ == "__main__":
    generate_la()
