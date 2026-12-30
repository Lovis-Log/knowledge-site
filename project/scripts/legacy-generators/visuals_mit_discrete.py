#!/usr/bin/env python3
"""Generate bilingual static teaching SVGs (Figures 62–66) for MIT Discrete Applied Mathematics.

Outputs 10 SVGs (5 designs x zh/en) into:
  project/public/images/visuals-mit/

Includes independent ground-truth mathematical assertions for every figure.
"""

from __future__ import annotations

from fractions import Fraction
import math
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from visuals_mit_common import C, MitCanvas, fmt  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parents[1]
OUT_DIR = REPO_ROOT / "project" / "public" / "images" / "visuals-mit"


# =============================================================================
# Independent ground-truth verifications (Figures 62–66)
# =============================================================================

def verify_fig62_party_handshake() -> dict:
    """Verify two 5-vertex simple graphs: Case 1 (has deg 4) and Case 2 (max deg <= 3)."""
    n = 5
    edges_c1 = [(1, 2), (1, 3), (1, 4), (1, 5), (2, 3), (3, 4)]
    edges_c2 = [(1, 2), (1, 3), (2, 3), (2, 4)]  # v5 isolated

    def degs(edges: list[tuple[int, int]]) -> dict[int, int]:
        d = {v: 0 for v in range(1, n + 1)}
        seen = set()
        for u, v in edges:
            assert u != v, "simple graph cannot have loops"
            key = (min(u, v), max(u, v))
            assert key not in seen, "simple graph cannot have parallel edges"
            seen.add(key)
            d[u] += 1
            d[v] += 1
        assert sum(d.values()) == 2 * len(edges)
        return d

    d1 = degs(edges_c1)
    d2 = degs(edges_c2)
    assert d1 == {1: 4, 2: 2, 3: 3, 4: 2, 5: 1}
    assert (n - 1) in d1.values() and 0 not in d1.values()
    assert len(set(d1.values())) <= n - 1
    assert [v for v, deg in d1.items() if deg == 2] == [2, 4]

    assert d2 == {1: 2, 2: 3, 3: 2, 4: 1, 5: 0}
    assert 0 in d2.values() and (n - 1) not in d2.values()
    assert len(set(d2.values())) <= n - 1
    assert [v for v, deg in d2.items() if deg == 2] == [1, 3]

    return {"n": n, "edges_c1": edges_c1, "d1": d1, "edges_c2": edges_c2, "d2": d2}


def verify_fig63_conditional_space() -> dict:
    """Verify 4x5 uniform dartboard (20 outcomes) with A, B, and A∩B."""
    rows, cols = 4, 5
    omega = {(r, c) for r in range(rows) for c in range(cols)}
    A = {(r, c) for r in range(0, 2) for c in range(0, 3)}
    B = {(r, c) for r in range(0, 4) for c in range(1, 3)}
    AB = A & B

    assert len(omega) == 20
    assert len(A) == 6
    assert len(B) == 8
    assert len(AB) == 4
    pA = Fraction(len(A), len(omega))
    pB = Fraction(len(B), len(omega))
    pAB = Fraction(len(AB), len(omega))
    pA_given_B = pAB / pB
    assert pA == Fraction(3, 10)
    assert pB == Fraction(2, 5)
    assert pAB == Fraction(1, 5)
    assert pA_given_B == Fraction(1, 2)
    assert pA_given_B == Fraction(len(AB), len(B))
    assert pA_given_B != pA

    return {"rows": rows, "cols": cols, "A": A, "B": B, "AB": AB}


def verify_fig64_inclusion_exclusion() -> dict:
    """Verify 3-set inclusion-exclusion multiplicity on all 7 nonempty Venn regions + n=3 derangements."""
    # For each nonempty subset S of {1,2,3}, compute multiplicity at stages 1, 2, 3
    stages = {}
    for k in (1, 2, 3):
        # k = number of sets containing the element
        s1 = math.comb(k, 1)
        s2 = s1 - math.comb(k, 2)
        s3 = s2 + math.comb(k, 3)
        stages[k] = (s1, s2, s3)
        assert s3 == 1
    assert stages[1] == (1, 1, 1)
    assert stages[2] == (2, 1, 1)
    assert stages[3] == (3, 0, 1)

    # Lecture 3 n=3 hand-back check
    p_single = Fraction(1, 3)
    p_pair = Fraction(1, 6)
    p_triple = Fraction(1, 6)
    p_union = 3 * p_single - 3 * p_pair + p_triple
    assert p_union == Fraction(2, 3)
    assert 1 - p_union == Fraction(1, 3)
    return {"stages": stages}


def verify_fig65_gf_product() -> dict:
    """Verify product of A(x)=1+2x+3x^2 and B(x)=2+x+4x^2 by diagonals and evaluation."""
    a = [1, 2, 3]
    b = [2, 1, 4]
    deg_c = len(a) + len(b) - 2
    c = [0] * (deg_c + 1)
    grid = [[a[i] * b[j] for j in range(len(b))] for i in range(len(a))]
    for i in range(len(a)):
        for j in range(len(b)):
            c[i + j] += grid[i][j]

    assert c == [2, 5, 12, 11, 12]
    assert grid[0][2] + grid[1][1] + grid[2][0] == 4 + 2 + 6 == 12
    # Independent polynomial evaluation checks at x=1, 2, -1
    for xv in (1, 2, -1, 3):
        val_a = sum(coef * (xv ** i) for i, coef in enumerate(a))
        val_b = sum(coef * (xv ** j) for j, coef in enumerate(b))
        val_c = sum(coef * (xv ** n) for n, coef in enumerate(c))
        assert val_a * val_b == val_c
    return {"a": a, "b": b, "c": c, "grid": grid}


def verify_fig66_tiling() -> dict:
    """Verify Lecture 6 L-triomino + Z-tetromino 2xn tiling counts by 3 independent methods."""
    N = 12
    # Method 1: Composition into indecomposable odd blocks >= 3, weight 2 per block
    # b_comp[n] = sum over (k1,...,km) with ki odd >= 3, sum ki = n of 2^m
    b_comp = [0] * (N + 1)
    b_comp[0] = 1
    for n in range(1, N + 1):
        total = 0
        for first in range(3, n + 1, 2):
            total += 2 * b_comp[n - first]
        b_comp[n] = total

    # Method 2: Recurrence b_n = b_{n-2} + 2*b_{n-3} for n >= 3, with b0=1, b1=0, b2=0
    b_rec = [1, 0, 0]
    for n in range(3, N + 1):
        b_rec.append(b_rec[n - 2] + 2 * b_rec[n - 3])

    # Method 3: Exact split of n=8 by first block length (=3 vs >=5)
    assert b_comp == b_rec
    assert b_comp[:9] == [1, 0, 0, 2, 0, 2, 4, 2, 8]
    # n=8: first block=3 gives 2*b_5 = 4; first block>=5 gives b_6 = 4; total 8
    first_3_n8 = 2 * b_comp[5]
    first_ge5_n8 = sum(2 * b_comp[8 - k] for k in range(5, 9, 2))
    assert first_3_n8 == 4
    assert first_ge5_n8 == b_comp[6] == 4
    assert first_3_n8 + first_ge5_n8 == b_comp[8] == 8

    # Verify exact tile cell coordinates for length-3 (2x3) and length-5 (2x5) indecomposable blocks
    # Length 3: 2 L-triominoes covering 2x3
    l3_tiles = [
        [(0, 0), (0, 1), (1, 0)],  # L1
        [(0, 2), (1, 1), (1, 2)],  # L2
    ]
    cells3 = [cell for tile in l3_tiles for cell in tile]
    assert sorted(cells3) == [(r, c) for r in range(2) for c in range(3)]
    # Check no internal vertical cut splits l3
    for cut in range(1, 3):
        crossed = any(any(c < cut for _, c in t) and any(c >= cut for _, c in t) for t in l3_tiles)
        assert crossed

    # Length 5: L1 + Z + L2 covering 2x5
    l5_tiles = [
        [(0, 0), (0, 1), (1, 0)],              # L1
        [(1, 1), (1, 2), (0, 2), (0, 3)],      # Z
        [(1, 3), (1, 4), (0, 4)],              # L2
    ]
    cells5 = [cell for tile in l5_tiles for cell in tile]
    assert sorted(cells5) == [(r, c) for r in range(2) for c in range(5)]
    for cut in range(1, 5):
        crossed = any(any(c < cut for _, c in t) and any(c >= cut for _, c in t) for t in l5_tiles)
        assert crossed

    return {"b": b_comp, "l3": l3_tiles, "l5": l5_tiles}


# =============================================================================
# Figure 62: Party Handshake — Degree Bins & Mutual Exclusion of 0 and n-1
# =============================================================================

def draw_fig62(lang: str) -> str:
    data = verify_fig62_party_handshake()
    zh = lang == "zh"
    svg = MitCanvas(1120, 770, lang=lang)

    svg.header(
        "MIT 18.200 · 第 1 讲" if zh else "MIT 18.200 · Lecture 1",
        "聚会握手：为何度数 0 与 n − 1 不能同时出现" if zh else "Party Handshakes: Why Degrees 0 and n − 1 Cannot Coexist",
        "以 n = 5 为例：简单无向图中可用度数箱至多 n − 1 = 4 个，5 人必撞箱" if zh else "Example n = 5: at most n − 1 = 4 degree bins stay open, forcing a collision among 5 people",
        tag_color="teal",
    )

    # Two side-by-side panels
    p1 = svg.card(
        36, 174, 514, 420,
        "情形一：有人度数为 4 (n − 1)" if zh else "Case 1: Someone has deg 4 (n − 1)",
        title_color=C["teal"],
        num="1",
    )
    p2 = svg.card(
        570, 174, 514, 420,
        "情形二：无人认识所有人 (deg ≤ 3)" if zh else "Case 2: Max degree ≤ 3 (no deg 4)",
        title_color=C["slate"],
        num="2",
    )

    def draw_graph_and_bins(
        box: tuple[float, float, float, float],
        edges: list[tuple[int, int]],
        degs: dict[int, int],
        forbidden_bin: int,
        collide_verts: set[int],
        special_vert: int,
        special_color: str,
        bridge_text: str,
    ) -> None:
        bx, by, bw, _ = box
        # Pentagon vertex coordinates centered in upper half of card
        gcx, gcy = bx + bw / 2, by + 114
        rx, ry = 148, 76
        # v1 top, v2 right-top, v3 right-bot, v4 left-bot, v5 left-top
        angles = [-90, -18, 54, 126, 198]
        pos: dict[int, tuple[float, float]] = {}
        for idx, ang in enumerate(angles, start=1):
            rad = math.radians(ang)
            pos[idx] = (gcx + rx * math.cos(rad), gcy + ry * math.sin(rad))

        # Draw edges
        for u, v in edges:
            ux, uy = pos[u]
            vx, vy = pos[v]
            is_star = (u == special_vert or v == special_vert) and forbidden_bin == 0
            svg.line(
                ux, uy, vx, vy,
                stroke=C["teal"] if is_star else C["muted"],
                stroke_width=2.8 if is_star else 2.2,
                opacity=0.88,
            )

        # Draw vertices + degree labels outside pentagon
        label_offsets = {
            1: (0, -34, "middle"),
            2: (36, 6, "start"),
            3: (34, 10, "start"),
            4: (-34, 10, "end"),
            5: (-36, 6, "end"),
        }
        for v in range(1, 6):
            vx, vy = pos[v]
            if v in collide_verts:
                fill, stroke = C["gold_bg"], C["gold"]
            elif v == special_vert:
                fill, stroke = (C["teal_bg"], C["teal"]) if forbidden_bin == 0 else (C["rust_bg"], C["rust"])
            else:
                fill, stroke = C["card"], C["ink"]
            svg.circle(vx, vy, 21, fill=fill, stroke=stroke, stroke_width=2.6)
            svg.text(vx, vy + 7, f"v_{v}", size=20, fill=C["ink"], weight="700", anchor="middle", math_font=True)
            dx, dy, anc = label_offsets[v]
            d_col = C["gold"] if v in collide_verts else (special_color if v == special_vert else C["muted"])
            svg.text(vx + dx, vy + dy, f"d={degs[v]}", size=18, fill=d_col, weight="700", anchor=anc, math_font=True)

        # Bridge explanation strip
        svg.callout(
            bx + 8, by + 212, bw - 16, 40,
            [bridge_text],
            bg=C["rust_bg"] if forbidden_bin == 0 else C["slate_bg"],
            bd=C["rust_bd"] if forbidden_bin == 0 else C["slate_bd"],
            fg=C["rust"] if forbidden_bin == 0 else C["slate"],
            size=19,
            weight="700",
        )

        # Five degree bins {0, 1, 2, 3, 4}
        bin_y = by + 266
        bin_w = 82
        gap = 12
        start_x = bx + (bw - (5 * bin_w + 4 * gap)) / 2
        bins_map: dict[int, list[int]] = {k: [] for k in range(5)}
        for v, d in degs.items():
            bins_map[d].append(v)

        for k in range(5):
            x0 = start_x + k * (bin_w + gap)
            is_forb = k == forbidden_bin
            is_col = len(bins_map[k]) >= 2
            if is_forb:
                bg, bd, dash = C["rust_bg"], C["rust"], "5,4"
            elif is_col:
                bg, bd, dash = C["gold_bg"], C["gold"], None
            else:
                bg, bd, dash = C["sand"], C["border"], None

            svg.rect(x0, bin_y, bin_w, 72, rx=10, fill=bg, stroke=bd, stroke_width=2.0 if (is_forb or is_col) else 1.4, dash=dash)
            svg.text(x0 + bin_w / 2, bin_y + 24, f"d = {k}", size=18, fill=C["rust"] if is_forb else C["muted"], weight="700", anchor="middle", math_font=True)
            if is_forb:
                svg.text(x0 + bin_w / 2, bin_y + 56, "× 禁用" if zh else "× none", size=18, fill=C["rust"], weight="700", anchor="middle")
            elif bins_map[k]:
                txt = ",".join(f"v_{v}" for v in bins_map[k])
                svg.text(x0 + bin_w / 2, bin_y + 56, txt, size=19, fill=C["gold"] if is_col else C["ink"], weight="700", anchor="middle", math_font=True)
            else:
                svg.text(x0 + bin_w / 2, bin_y + 56, "—", size=19, fill=C["muted"], anchor="middle")

    draw_graph_and_bins(
        p1,
        data["edges_c1"],
        data["d1"],
        forbidden_bin=0,
        collide_verts={2, 4},
        special_vert=1,
        special_color=C["teal"],
        bridge_text="v_1 连其余 4 人 ⇒ 度 0 禁用，仅剩 4 箱" if zh else "v_1 links all 4 ⇒ bin 0 locked; 4 bins left",
    )
    draw_graph_and_bins(
        p2,
        data["edges_c2"],
        data["d2"],
        forbidden_bin=4,
        collide_verts={1, 3},
        special_vert=5,
        special_color=C["rust"],
        bridge_text="无人达最大度 4 ⇒ 箱 4 必空，仅剩 4 箱" if zh else "No deg 4 vertex ⇒ bin 4 empty; 4 bins left",
    )

    svg.footer_notes(
        612,
        [
            "直接用 {0, 1, …, n − 1} 有 n 个箱子、n 个人，不满足「鸽子严格多于笼子」。"
            if zh else
            "Naively using {0, 1, …, n − 1} gives n bins for n people, missing the strict inequality n > m.",
            "但 0 与 n − 1 互斥：只要有人认识全部其余 n − 1 人，每个人就至少认识他（度数 ≥ 1）。"
            if zh else
            "Degrees 0 and n − 1 are mutually exclusive: anyone knowing all n − 1 others forces every degree ≥ 1.",
            "两种情形下有效度数箱都不超过 n − 1 个（本例 5 人入 4 箱，均在 d = 2 处碰撞）。"
            if zh else
            "In both cases at most n − 1 bins stay active (here 5 vertices into 4 bins collide at d = 2).",
        ],
        accent=C["teal"],
    )
    return svg.render()


# =============================================================================
# Figure 63: Conditional Probability — Shrinking Sample Space to B
# =============================================================================

def draw_fig63(lang: str) -> str:
    data = verify_fig63_conditional_space()
    zh = lang == "zh"
    svg = MitCanvas(1120, 770, lang=lang)

    svg.header(
        "MIT 18.200 · 第 2 讲" if zh else "MIT 18.200 · Lecture 2",
        "条件概率：样本空间缩到 B，交集不变分母缩小" if zh else "Conditional Probability: World Shrinks to B",
        "20 格飞镖盘：已知落入 B 后，A ∩ B 的 4 格未变，分母从 20 缩到 8" if zh else "20-cell dartboard: given B, A ∩ B stays at 4 cells while the denominator shrinks 20 → 8",
        tag_color="teal",
    )

    p1 = svg.card(
        36, 174, 480, 420,
        "无条件：全体样本空间 Ω（20 格）" if zh else "Unconditional: Full Ω (20 cells)",
        title_color=C["teal"],
        num="1",
    )
    p2 = svg.card(
        604, 174, 480, 420,
        "已知 B：样本空间缩到 B（8 格）" if zh else "Given B: Shrunk to B (8 cells)",
        title_color=C["olive"],
        num="2",
    )

    # Middle bridge arrow
    svg.arrow(524, 344, 594, 344, color=C["rust"], stroke_width=3.4, head_len=13, head_w=6)
    svg.text(559, 314, "已知 B" if zh else "Given B", size=20, fill=C["rust"], weight="700", anchor="middle")
    svg.text(559, 376, "20 → 8", size=20, fill=C["rust"], weight="700", anchor="middle", math_font=True)

    rows, cols = data["rows"], data["cols"]
    A, B, AB = data["A"], data["B"], data["AB"]

    def draw_grid(box: tuple[float, float, float, float], conditioned: bool) -> None:
        bx, by, bw, _ = box
        cell = 56
        gap = 6
        gw = cols * cell + (cols - 1) * gap
        gx = bx + (bw - gw) / 2
        gy = by + 30

        for r in range(rows):
            for c in range(cols):
                x0 = gx + c * (cell + gap)
                y0 = gy + r * (cell + gap)
                in_a = (r, c) in A
                in_b = (r, c) in B
                if not conditioned:
                    if in_a and in_b:
                        fill, stroke, sw = C["olive_bg"], C["olive"], 2.2
                    elif in_a:
                        fill, stroke, sw = C["teal_bg"], C["teal"], 1.8
                    elif in_b:
                        fill, stroke, sw = C["gold_bg"], C["gold"], 1.8
                    else:
                        fill, stroke, sw = C["card"], C["border"], 1.2
                    svg.rect(x0, y0, cell, cell, rx=6, fill=fill, stroke=stroke, stroke_width=sw)
                    if in_a and in_b:
                        svg.text(x0 + cell / 2, y0 + 35, "A∩B", size=18, fill=C["olive"], weight="700", anchor="middle")
                    elif in_a:
                        svg.text(x0 + cell / 2, y0 + 35, "A", size=19, fill=C["teal"], weight="700", anchor="middle", italic=True)
                    elif in_b:
                        svg.text(x0 + cell / 2, y0 + 35, "B", size=19, fill=C["gold"], weight="700", anchor="middle", italic=True)
                else:
                    if in_a and in_b:
                        svg.rect(x0, y0, cell, cell, rx=6, fill=C["olive_bg"], stroke=C["olive"], stroke_width=2.6)
                        svg.text(x0 + cell / 2, y0 + 35, "A∩B", size=18, fill=C["olive"], weight="700", anchor="middle")
                    elif in_b:
                        svg.rect(x0, y0, cell, cell, rx=6, fill=C["gold_bg"], stroke=C["gold"], stroke_width=2.2)
                        svg.text(x0 + cell / 2, y0 + 35, "B", size=19, fill=C["gold"], weight="700", anchor="middle", italic=True)
                    else:
                        svg.rect(x0, y0, cell, cell, rx=6, fill="#f2eee6", stroke="#dcd5c8", stroke_width=1.1, dash="4,4")
                        svg.line(x0 + 12, y0 + 12, x0 + cell - 12, y0 + cell - 12, stroke="#c8c0b2", stroke_width=1.4)
                        svg.line(x0 + cell - 12, y0 + 12, x0 + 12, y0 + cell - 12, stroke="#c8c0b2", stroke_width=1.4)

        # Outline event A and B regions
        ax0, ay0 = gx - 4, gy - 4
        aw, ah = 3 * cell + 2 * gap + 8, 2 * cell + gap + 8
        bx0, by0 = gx + (cell + gap) - 4, gy - 4
        bw_r, bh_r = 2 * cell + gap + 8, 4 * cell + 3 * gap + 8
        if not conditioned:
            svg.rect(ax0, ay0, aw, ah, rx=9, fill="none", stroke=C["teal"], stroke_width=2.6)
            svg.rect(bx0, by0, bw_r, bh_r, rx=9, fill="none", stroke=C["gold"], stroke_width=2.6, dash="7,4")
            svg.text(ax0 + 6, ay0 - 8, "A (6 格)" if zh else "A (6 cells)", size=19, fill=C["teal"], weight="700")
            svg.text(bx0 + bw_r, ay0 - 8, "B (8 格)" if zh else "B (8 cells)", size=19, fill=C["gold"], weight="700", anchor="end")
        else:
            svg.rect(bx0, by0, bw_r, bh_r, rx=9, fill="none", stroke=C["olive"], stroke_width=3.0)
            svg.text(bx0 + bw_r / 2, ay0 - 8, "新样本空间 B (8 格)" if zh else "New space B (8 cells)", size=19, fill=C["olive"], weight="700", anchor="middle")

        # Bottom formula callout
        if not conditioned:
            svg.callout(
                bx + 8, by + 286, bw - 16, 56,
                ["P(A) = 6/20 = 3/10，  P(A ∩ B) = 4/20 = 1/5" if zh else "P(A) = 6/20 = 3/10,   P(A ∩ B) = 4/20 = 1/5"],
                bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=20, weight="700",
            )
        else:
            svg.callout(
                bx + 8, by + 286, bw - 16, 56,
                ["P(A | B) = P(A ∩ B)/P(B) = 4/8 = 1/2" if zh else "P(A | B) = P(A ∩ B)/P(B) = 4/8 = 1/2"],
                bg=C["olive_bg"], bd=C["olive_bd"], fg=C["ink"], size=20, weight="700",
            )

    draw_grid(p1, conditioned=False)
    draw_grid(p2, conditioned=True)

    svg.footer_notes(
        612,
        [
            "交集 A ∩ B 的格数始终为 4；B 外 12 格被排除，分母从 20 缩到 8。"
            if zh else
            "The overlap A ∩ B stays at 4 cells; the 12 cells outside B drop out, shrinking 20 → 8.",
            "除以 P(B) = \\frac{8}{20} 把 B 内每格权重从 \\frac{1}{20} 放大为 \\frac{1}{8}，总概率回到 1。"
            if zh else
            "Dividing by P(B) = \\frac{8}{20} rescales each cell in B from \\frac{1}{20} to \\frac{1}{8}, restoring total mass 1.",
            "决定 P(A | B) 的不是 A 占 Ω 的比例（\\frac{3}{10}），而是 A ∩ B 占 B 的比例（\\frac{4}{8} = \\frac{1}{2}）。"
            if zh else
            "P(A | B) depends not on A's share of Ω (\\frac{3}{10}), but on A ∩ B's share of B (\\frac{4}{8} = \\frac{1}{2}).",
        ],
        accent=C["olive"],
    )
    return svg.render()


# =============================================================================
# Figure 64: Inclusion–Exclusion (n = 3) — Tracking the Triple Overlap Point
# =============================================================================

def draw_fig64(lang: str) -> str:
    verify_fig64_inclusion_exclusion()
    zh = lang == "zh"
    svg = MitCanvas(1120, 810, lang=lang)

    svg.header(
        "MIT 18.200 · 第 3 讲" if zh else "MIT 18.200 · Lecture 3",
        "三集合容斥：追踪三重交点 x 的 +3 → −3 → +1" if zh else "Inclusion–Exclusion (n = 3): Tracking Center x",
        "标出每区累计次数：加单集过计，减两两交把中心清零，最后补回一次三重交" if zh else "Running counts: singles over-count, pairs erase center x (3 − 3 = 0), triple restores 1",
        tag_color="teal",
    )

    stages = [
        (
            "加三个单集 (+)" if zh else "Add 3 singles (+)",
            C["teal"],
            ("1", "2", "3"),
            "中心 x：+1+1+1 = 3（过计）" if zh else "Center x: +1+1+1 = 3 (over)",
            C["rust_bg"], C["rust_bd"], C["rust"],
            "+P(A_1) + P(A_2) + P(A_3)",
        ),
        (
            "减三个两两交 (−)" if zh else "Subtract 3 pairs (−)",
            C["rust"],
            ("1", "1", "0"),
            "中心 x：3 − 3 = 0（漏计）" if zh else "Center x: 3 − 3 = 0 (missed)",
            C["gold_bg"], C["gold_bd"], C["gold"],
            "−P(A_1∩A_2) − P(A_1∩A_3) − P(A_2∩A_3)",
        ),
        (
            "补回三重交 (+)" if zh else "Add back triple (+)",
            C["olive"],
            ("1", "1", "1"),
            "中心 x：0 + 1 = 1（恰好一次）" if zh else "Center x: 0 + 1 = 1 (exact)",
            C["olive_bg"], C["olive_bd"], C["olive"],
            "+P(A_1 ∩ A_2 ∩ A_3)",
        ),
    ]

    card_w = 336
    gap = 20
    for idx, (ctitle, tcol, (c_single, c_pair, c_triple), badge_txt, bbg, bbd, bfg, step_formula) in enumerate(stages):
        cx0 = 36 + idx * (card_w + gap)
        bx, by, bw, _ = svg.card(cx0, 172, card_w, 386, ctitle, title_color=tcol, num=str(idx + 1))

        # 3-circle Venn centered at (vcx, vcy)
        vcx = bx + bw / 2
        vcy = by + 132
        r = 68
        d = 40
        c1 = (vcx - d * 0.88, vcy - d * 0.45)
        c2 = (vcx + d * 0.88, vcy - d * 0.45)
        c3 = (vcx, vcy + d * 0.92)

        # Fill circles lightly
        svg.circle(c1[0], c1[1], r, fill=C["teal_bg"], stroke=C["teal"], stroke_width=2.2, opacity=0.62)
        svg.circle(c2[0], c2[1], r, fill=C["slate_bg"], stroke=C["slate"], stroke_width=2.2, opacity=0.62)
        svg.circle(c3[0], c3[1], r, fill=C["gold_bg"], stroke=C["gold"], stroke_width=2.2, opacity=0.62)
        # Re-stroke crisp outlines on top
        svg.circle(c1[0], c1[1], r, fill="none", stroke=C["teal"], stroke_width=2.2)
        svg.circle(c2[0], c2[1], r, fill="none", stroke=C["slate"], stroke_width=2.2)
        svg.circle(c3[0], c3[1], r, fill="none", stroke=C["gold"], stroke_width=2.2)

        # Set labels outside circles
        svg.text(c1[0] - 72, c1[1] - 48, "A_1", size=20, fill=C["teal"], weight="700", anchor="middle", math_font=True)
        svg.text(c2[0] + 72, c2[1] - 48, "A_2", size=20, fill=C["slate"], weight="700", anchor="middle", math_font=True)
        svg.text(c3[0] + 76, c3[1] + 54, "A_3", size=20, fill=C["gold"], weight="700", anchor="middle", math_font=True)

        # Single-only region counts
        svg.text(c1[0] - 28, c1[1] - 6, c_single, size=20, fill=C["muted"], weight="700", anchor="middle")
        svg.text(c2[0] + 28, c2[1] - 6, c_single, size=20, fill=C["muted"], weight="700", anchor="middle")
        svg.text(c3[0], c3[1] + 38, c_single, size=20, fill=C["muted"], weight="700", anchor="middle")

        # Pair-only region counts
        pair_col = C["rust"] if c_pair == "2" else C["olive"]
        svg.text(vcx, vcy - 34, c_pair, size=20, fill=pair_col, weight="700", anchor="middle")
        svg.text(vcx - 31, vcy + 26, c_pair, size=20, fill=pair_col, weight="700", anchor="middle")
        svg.text(vcx + 31, vcy + 26, c_pair, size=20, fill=pair_col, weight="700", anchor="middle")

        # Highlighted triple-overlap point x at center
        center_y = vcy + 3
        svg.circle(vcx, center_y, 19, fill=bbg, stroke=bfg, stroke_width=2.6)
        svg.text(vcx, center_y + 7, c_triple, size=22, fill=bfg, weight="700", anchor="middle")

        # Step formula and center-point tally badge
        svg.text(bx + bw / 2, by + 262, step_formula, size=18, fill=C["ink"], weight="700", anchor="middle", math_font=True)
        svg.callout(
            bx + 4, by + 276, bw - 8, 42,
            [badge_txt],
            bg=bbg, bd=bbd, fg=bfg, size=19, weight="700",
        )

    # Full-width bridge bar with Lecture 3 n=3 derangement check
    svg.callout(
        36, 574, 1048, 56,
        [
            r"本讲 n = 3 作业发还验算：P(A_1 ∪ A_2 ∪ A_3) = 3·\frac{1}{3} − 3·\frac{1}{6} + \frac{1}{6} = \frac{2}{3}  ⇒  P(无人拿对) = 1 − \frac{2}{3} = \frac{1}{3}"
            if zh else
            r"Lecture 3 check (n = 3): P(A_1 ∪ A_2 ∪ A_3) = 3·\frac{1}{3} − 3·\frac{1}{6} + \frac{1}{6} = \frac{2}{3}  ⇒  P(nobody correct) = 1 − \frac{2}{3} = \frac{1}{3}"
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=20, weight="700",
    )

    svg.footer_notes(
        646,
        [
            "只属 1 集的区域始终为 1；属 2 集的区域经 +2 − 1 = 1 在第 ② 步已修准。"
            if zh else
            "Single-only regions stay at 1; pairwise regions reach 2 − 1 = 1 already in Step 2.",
            "中心三重交点 x 同时落入 3 个两两交，第 ② 步后净计数为 3 − 3 = 0，须补加 +1。"
            if zh else
            "Center x lies in all 3 pairwise overlaps, so Step 2 leaves 3 − 3 = 0 and Step 3 adds +1.",
            "一般地，属 r 集的元素被计 C(r,1) − C(r,2) + … + (−1)^{r+1}C(r,r) = 1 − (1 − 1)^r = 1 次。"
            if zh else
            "In general, an outcome in r sets is counted C(r,1) − C(r,2) + … + (−1)^{r+1}C(r,r) = 1 time.",
        ],
        accent=C["teal"],
    )
    return svg.render()


# =============================================================================
# Figure 65: Multiplying Generating Functions — Anti-Diagonal Coefficient Collection
# =============================================================================

def draw_fig65(lang: str) -> str:
    data = verify_fig65_gf_product()
    zh = lang == "zh"
    svg = MitCanvas(1120, 790, lang=lang)

    svg.header(
        "MIT 18.200 · 第 5 讲" if zh else "MIT 18.200 · Lecture 5",
        "生成函数相乘：沿斜对角线 i + j = n 收集系数" if zh else "Generating Function Product: Diagonal Collection",
        "以 A(x) = 1 + 2x + 3x^2 与 B(x) = 2 + x + 4x^2 为例，追踪 x^2 项的卷积和" if zh else "Multiply A(x) = 1 + 2x + 3x^2 and B(x) = 2 + x + 4x^2; trace the i + j = 2 diagonal",
        tag_color="teal",
    )

    p1 = svg.card(
        36, 174, 540, 444,
        "逐项乘积网格（每斜线 i + j = n）" if zh else "Product Grid (Diagonals i + j = n)",
        title_color=C["teal"],
        num="1",
    )
    p2 = svg.card(
        596, 174, 488, 444,
        "按总次数收集得到 C(x) = A(x)B(x)" if zh else "Collect Terms into C(x) = A(x)B(x)",
        title_color=C["olive"],
        num="2",
    )

    # Panel 1: 3x3 product grid with highlighted anti-diagonal i+j=2
    bx1, by1, bw1, _ = p1
    col_labels = ["2", "x", "4x^2"]
    row_labels = ["1", "2x", "3x^2"]
    cell_texts = [
        ["2", "x", "4x^2"],
        ["4x", "2x^2", "8x^3"],
        ["6x^2", "3x^3", "12x^4"],
    ]
    gx = bx1 + 116
    gy = by1 + 64
    cw, ch = 114, 76
    cg = 10

    # Headers
    svg.text(gx - 56, gy - 20, "A(x) \\ B(x)", size=18, fill=C["muted"], weight="700", anchor="middle", math_font=True)
    for j, lbl in enumerate(col_labels):
        cx = gx + j * (cw + cg) + cw / 2
        svg.rect(gx + j * (cw + cg), gy - 44, cw, 34, rx=8, fill=C["slate_bg"], stroke=C["slate_bd"], stroke_width=1.2)
        svg.text(cx, gy - 20, lbl, size=20, fill=C["slate"], weight="700", anchor="middle", math_font=True)

    for i, lbl in enumerate(row_labels):
        cy = gy + i * (ch + cg) + ch / 2
        svg.rect(gx - 102, gy + i * (ch + cg) + 16, 88, 44, rx=8, fill=C["teal_bg"], stroke=C["teal_bd"], stroke_width=1.2)
        svg.text(gx - 58, cy + 7, lbl, size=20, fill=C["teal"], weight="700", anchor="middle", math_font=True)

    # Highlight band behind anti-diagonal i+j=2
    p_top = (gx + 2 * (cw + cg) + cw / 2, gy + ch / 2)
    p_bot = (gx + cw / 2, gy + 2 * (ch + cg) + ch / 2)
    svg.line(p_top[0], p_top[1], p_bot[0], p_bot[1], stroke=C["gold_bd"], stroke_width=44, opacity=0.65)
    # Subtle dashed lines for other diagonals i+j=1 and i+j=3
    svg.line(gx + (cw + cg) + cw / 2, gy + ch / 2, gx + cw / 2, gy + (ch + cg) + ch / 2, stroke=C["teal_bd"], stroke_width=2.2, dash="5,4")
    svg.line(gx + 2 * (cw + cg) + cw / 2, gy + (ch + cg) + ch / 2, gx + (cw + cg) + cw / 2, gy + 2 * (ch + cg) + ch / 2, stroke=C["slate_bd"], stroke_width=2.2, dash="5,4")

    # Cells
    for i in range(3):
        for j in range(3):
            x0 = gx + j * (cw + cg)
            y0 = gy + i * (ch + cg)
            is_diag2 = (i + j == 2)
            fill = C["gold_bg"] if is_diag2 else C["card"]
            stroke = C["gold"] if is_diag2 else C["border"]
            sw = 2.6 if is_diag2 else 1.4
            svg.rect(x0, y0, cw, ch, rx=10, fill=fill, stroke=stroke, stroke_width=sw)
            svg.text(
                x0 + cw / 2,
                y0 + 34,
                cell_texts[i][j],
                size=21,
                fill=C["gold"] if is_diag2 else C["ink"],
                weight="700" if is_diag2 else None,
                anchor="middle",
                math_font=True,
            )
            sub_txt = f"a_{i}b_{j} (n={i+j})"
            svg.text(
                x0 + cw / 2,
                y0 + 62,
                sub_txt,
                size=18,
                fill=C["gold"] if is_diag2 else C["muted"],
                anchor="middle",
                math_font=True,
            )

    svg.callout(
        bx1 + 8, by1 + 324, bw1 - 16, 46,
        [
            "斜线 i + j = 2：4x^2 + 2x^2 + 6x^2 = 12x^2"
            if zh else
            "Diagonal i + j = 2: 4x^2 + 2x^2 + 6x^2 = 12x^2"
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["gold"], size=19, weight="700",
    )

    # Panel 2: Collected coefficients by degree
    bx2, by2, bw2, _ = p2
    rows_info = [
        ("n = 0", "1·2", "c_0 = 2", False),
        ("n = 1", "1·1 + 2·2", "c_1 = 5", False),
        ("n = 2", "1·4 + 2·1 + 3·2", "c_2 = 12", True),
        ("n = 3", "2·4 + 3·1", "c_3 = 11", False),
        ("n = 4", "3·4", "c_4 = 12", False),
    ]
    ry0 = by2 + 12
    for idx, (deg_lbl, expr_lbl, res_lbl, hl) in enumerate(rows_info):
        yy = ry0 + idx * 46
        bg = C["gold_bg"] if hl else C["sand"]
        bd = C["gold"] if hl else C["divider"]
        svg.rect(bx2 + 6, yy, bw2 - 12, 38, rx=8, fill=bg, stroke=bd, stroke_width=2.0 if hl else 1.2)
        svg.text(bx2 + 20, yy + 26, deg_lbl, size=19, fill=C["gold"] if hl else C["teal"], weight="700", math_font=True)
        svg.text(bx2 + 96, yy + 26, expr_lbl, size=19, fill=C["ink"], weight="700" if hl else None, math_font=True)
        svg.text(bx2 + bw2 - 20, yy + 26, res_lbl, size=19, fill=C["gold"] if hl else C["olive"], weight="700", anchor="end", math_font=True)

    # Result polynomial & general convolution rule
    svg.callout(
        bx2 + 6, by2 + 250, bw2 - 12, 54,
        ["C(x) = 2 + 5x + 12x^2 + 11x^3 + 12x^4"],
        bg=C["olive_bg"], bd=C["olive_bd"], fg=C["olive"], size=20, weight="700", math_font=True,
    )
    svg.callout(
        bx2 + 6, by2 + 314, bw2 - 12, 56,
        [
            "卷积：c_n = Σ a_k b_{n−k}  (x=1: 6×7 = 42)"
            if zh else
            "Rule: c_n = Σ a_k b_{n−k}  (x=1: 6×7 = 42)"
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=19, weight="700",
    )

    svg.footer_notes(
        636,
        [
            "幂次法则 x^i · x^j = x^{i+j} 把总大小等于 n 的所有配对 (i, j) 聚到同一条斜对角线上。"
            if zh else
            "The rule x^i · x^j = x^{i+j} groups every pair (i, j) of fixed total size n on one diagonal.",
            "斜线上每格对应「A 取大小 k、B 取大小 n − k」，故乘积系数正是笛卡尔积计数。"
            if zh else
            "Each cell on diagonal n pairs size k from A with size n − k from B (Cartesian product).",
            "代入 x = 1 核对系数和：A(1)·B(1) = (1+2+3)(2+1+4) = 42 = 2+5+12+11+12。"
            if zh else
            "Check at x = 1: A(1)·B(1) = (1+2+3)(2+1+4) = 42 = 2+5+12+11+12.",
        ],
        accent=C["teal"],
    )
    return svg.render()


# =============================================================================
# Figure 66: Tiling 2×n Strip with L & Z Pieces — Split by First Block Length
# =============================================================================

def draw_fig66(lang: str) -> str:
    data = verify_fig66_tiling()
    zh = lang == "zh"
    svg = MitCanvas(1120, 810, lang=lang)

    svg.header(
        "MIT 18.200 · 第 6 讲" if zh else "MIT 18.200 · Lecture 6",
        "2 × n 铺砖：按首块长度拆成两组 (b_n = b_{n−2} + 2b_{n−3})"
        if zh else
        "2 × n Tiling: Split by First Block (b_n = b_{n−2} + 2b_{n−3})",
        "L 形三格块与 Z 形四格块铺 2 × n 条带：不可再分基本块只出现在奇数长 3, 5, 7, …"
        if zh else
        "L-triominoes & Z-tetrominoes on 2 × n: indecomposable blocks occur at odd lengths 3, 5, 7, …",
        tag_color="teal",
    )

    p1 = svg.card(
        36, 174, 412, 464,
        "不可再分基本块（无竖切线）" if zh else "Indecomposable Blocks",
        title_color=C["teal"],
        num="1",
    )
    p2 = svg.card(
        468, 174, 616, 464,
        "按首块长度拆两组（n = 8, b_8 = 8）" if zh else "Split by First Block (n = 8, b_8 = 8)",
        title_color=C["olive"],
        num="2",
    )

    def draw_polyomino_strip(
        ox: float,
        oy: float,
        ncols: int,
        tiles: list[tuple[list[tuple[int, int]], str, str]],
        cell: float = 42,
    ) -> None:
        # Outer strip background
        svg.rect(ox, oy, ncols * cell, 2 * cell, rx=4, fill=C["sand"], stroke=C["ink"], stroke_width=2.0)
        # Fill each tile's cells
        for cells, fill, stroke in tiles:
            cell_set = set(cells)
            for r, c in cells:
                x0 = ox + c * cell
                y0 = oy + r * cell
                svg.rect(x0 + 1, y0 + 1, cell - 2, cell - 2, fill=fill, stroke="none")
                # Draw outer border edges of this tile only where neighbor isn't in same tile
                if (r - 1, c) not in cell_set:
                    svg.line(x0, y0, x0 + cell, y0, stroke=stroke, stroke_width=2.4)
                if (r + 1, c) not in cell_set:
                    svg.line(x0, y0 + cell, x0 + cell, y0 + cell, stroke=stroke, stroke_width=2.4)
                if (r, c - 1) not in cell_set:
                    svg.line(x0, y0, x0, y0 + cell, stroke=stroke, stroke_width=2.4)
                if (r, c + 1) not in cell_set:
                    svg.line(x0 + cell, y0, x0 + cell, y0 + cell, stroke=stroke, stroke_width=2.4)
                # Subtle internal grid line inside tile
                if (r, c + 1) in cell_set:
                    svg.line(x0 + cell, y0 + 4, x0 + cell, y0 + cell - 4, stroke=stroke, stroke_width=1.0, dash="3,3", opacity=0.45)
                if (r + 1, c) in cell_set:
                    svg.line(x0 + 4, y0 + cell, x0 + cell - 4, y0 + cell, stroke=stroke, stroke_width=1.0, dash="3,3", opacity=0.45)

    # Panel 1: Length 3 block (L+L) and Length 5 block (L+Z+L)
    bx1, by1, bw1, _ = p1
    svg.text(bx1 + 12, by1 + 22, "长 3 块：L + L（上下翻转共 a_3 = 2 种）" if zh else "Length 3: L + L (2 mirror copies, a_3 = 2)", size=19, fill=C["teal"], weight="700")
    l3_colored = [
        (data["l3"][0], C["teal_bg"], C["teal"]),
        (data["l3"][1], C["slate_bg"], C["slate"]),
    ]
    draw_polyomino_strip(bx1 + 114, by1 + 36, 3, l3_colored, cell=48)
    svg.text(bx1 + 114 + 24, by1 + 36 + 32, "L", size=20, fill=C["teal"], weight="700", anchor="middle")
    svg.text(bx1 + 114 + 120, by1 + 36 + 78, "L", size=20, fill=C["slate"], weight="700", anchor="middle")

    svg.text(bx1 + 12, by1 + 168, "长 5 块：L + Z + L（插入 1 块 Z，a_5 = 2）" if zh else "Length 5: L + Z + L (insert 1 Z-tile, a_5 = 2)", size=19, fill=C["gold"], weight="700")
    l5_colored = [
        (data["l5"][0], C["teal_bg"], C["teal"]),
        (data["l5"][1], C["gold_bg"], C["gold"]),
        (data["l5"][2], C["slate_bg"], C["slate"]),
    ]
    draw_polyomino_strip(bx1 + 66, by1 + 184, 5, l5_colored, cell=48)
    svg.text(bx1 + 66 + 24, by1 + 184 + 32, "L", size=20, fill=C["teal"], weight="700", anchor="middle")
    svg.text(bx1 + 66 + 120, by1 + 184 + 32, "Z", size=20, fill=C["gold"], weight="700", anchor="middle")
    svg.text(bx1 + 66 + 216, by1 + 184 + 78, "L", size=20, fill=C["slate"], weight="700", anchor="middle")

    svg.callout(
        bx1 + 6, by1 + 298, bw1 - 12, 92,
        [
            "每多嵌 1 块 Z，块长 +2（3 → 5 → 7）" if zh else "Each extra Z adds +2 cols (3 → 5 → 7)",
            r"A(x) = \frac{2x³}{1 − x²},  B(x) = \frac{1 − x²}{1 − x² − 2x³}",
        ],
        bg=C["sand"], bd=C["border"], fg=C["ink"], size=19, weight="700", line_gap=44,
    )

    # Panel 2: Split 2xn into Group A (first block length = 3) and Group B (first block length >= 5)
    bx2, by2, bw2, _ = p2

    # Group A box
    svg.rect(bx2 + 4, by2 + 4, bw2 - 8, 146, rx=12, fill="#f7fbfc", stroke=C["teal_bd"], stroke_width=1.6)
    svg.text(bx2 + 18, by2 + 30, "组 A：首块长度 = 3  ⇒  贡献 2 b_{n−3}" if zh else "Group A: First block length = 3  ⇒  2 b_{n−3} ways", size=20, fill=C["teal"], weight="700")
    # Draw 2x3 first block + vertical cut + remaining 2x5 box
    draw_polyomino_strip(bx2 + 22, by2 + 46, 3, l3_colored, cell=38)
    cut_x = bx2 + 22 + 3 * 38 + 10
    svg.line(cut_x, by2 + 40, cut_x, by2 + 128, stroke=C["rust"], stroke_width=2.4, dash="5,4")
    rem_x = cut_x + 12
    svg.rect(rem_x, by2 + 46, 206, 76, rx=8, fill=C["card"], stroke=C["teal"], stroke_width=2.0, dash="6,4")
    svg.text(rem_x + 103, by2 + 80, "余下 2 × (n − 3)" if zh else "Rest 2 × (n − 3)", size=19, fill=C["ink"], weight="700", anchor="middle")
    svg.text(rem_x + 103, by2 + 108, "共 b_{n−3} 种铺法" if zh else "b_{n−3} tilings", size=18, fill=C["teal"], weight="700", anchor="middle")
    # Concrete n=8 badge on right
    svg.callout(
        rem_x + 220, by2 + 48, 170, 72,
        ["n = 8 (3 + 5):", "2 × b_5 = 2×2 = 4"],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["teal"], size=18, weight="700", line_gap=28,
    )

    # Group B box
    svg.rect(bx2 + 4, by2 + 164, bw2 - 8, 154, rx=12, fill="#faf6ee", stroke=C["gold_bd"], stroke_width=1.6)
    svg.text(bx2 + 18, by2 + 190, "组 B：首块长度 ≥ 5（抽掉 1 块 Z 缩 2 列）⇒  贡献 b_{n−2}" if zh else "Group B: First block ≥ 5 (drop 1 Z, −2 cols) ⇒  b_{n−2} ways", size=20, fill=C["gold"], weight="700")
    # Draw 2x5 first block (with Z highlighted) + arrow -> 2x3 + remaining
    draw_polyomino_strip(bx2 + 22, by2 + 208, 5, l5_colored, cell=34)
    svg.text(bx2 + 22 + 85, by2 + 208 + 23, "−Z", size=18, fill=C["rust"], weight="700", anchor="middle")
    svg.arrow(bx2 + 200, by2 + 242, bx2 + 242, by2 + 242, color=C["rust"], stroke_width=2.8)
    draw_polyomino_strip(bx2 + 252, by2 + 208, 3, l3_colored, cell=34)
    svg.rect(bx2 + 360, by2 + 208, 72, 68, rx=6, fill=C["card"], stroke=C["gold"], stroke_width=1.8, dash="5,4")
    svg.text(bx2 + 396, by2 + 248, "余段" if zh else "rest", size=18, fill=C["gold"], weight="700", anchor="middle")
    svg.callout(
        bx2 + 444, by2 + 208, 128, 68,
        ["n = 8 (5+3):", "b_6 = 4"],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["gold"], size=18, weight="700", line_gap=28,
    )
    svg.text(
        bx2 + 22, by2 + 304,
        "去掉首块中 1 块 Z，一一映成全部非空长 n − 2 铺法"
        if zh else
        "Drop 1 Z from first block ↔ all nonempty length-(n − 2) tilings",
        size=18, fill=C["muted"],
    )

    # Combined recurrence + boundary check bar
    svg.callout(
        bx2 + 4, by2 + 332, bw2 - 8, 56,
        [
            "n ≥ 3：b_n = b_{n−2} + 2b_{n−3}  |  b_8 = 4 + 2×2 = 8"
            if zh else
            "n ≥ 3: b_n = b_{n−2} + 2b_{n−3}  |  b_8 = 4 + 2×2 = 8"
        ],
        bg=C["olive_bg"], bd=C["olive_bd"], fg=C["ink"], size=19, weight="700",
    )

    svg.footer_notes(
        654,
        [
            "两组不交且穷尽非空铺法：首块长 3（2 种接余段 n − 3）或长 ≥ 5（去 1 块 Z 得长 n − 2）。"
            if zh else
            "Two disjoint cases: first block len 3 (2 choices + len n − 3) or len ≥ 5 (drop 1 Z → len n − 2).",
            "边界反例：b_2 = 0 ≠ b_0 = 1，空条带无首块可插 Z，对应分子中的 −x^2 修正项。"
            if zh else
            "Boundary: b_2 = 0 ≠ b_0 = 1 since empty strip has no first block for a Z (matches −x^2).",
            "前 9 项：b_0…b_8 = 1, 0, 0, 2, 0, 2, 4, 2, 8，与 B(x) 展开完全一致。"
            if zh else
            "First 9 terms: b_0…b_8 = 1, 0, 0, 2, 0, 2, 4, 2, 8, matching the expansion of B(x).",
        ],
        accent=C["olive"],
    )
    return svg.render()


GENERATORS = {
    "mit-dm-01-party-handshake": draw_fig62,
    "mit-dm-02-conditional-space": draw_fig63,
    "mit-dm-03-inclusion-exclusion-triple": draw_fig64,
    "mit-dm-05-gf-product-diagonals": draw_fig65,
    "mit-dm-06-tiling-first-block": draw_fig66,
}


def run_all_assertions() -> None:
    verify_fig62_party_handshake()
    verify_fig63_conditional_space()
    verify_fig64_inclusion_exclusion()
    verify_fig65_gf_product()
    verify_fig66_tiling()
    print("All 5 MIT Discrete Applied Mathematics ground-truth assertions PASSED.")


def main() -> int:
    run_all_assertions()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for base, fn in GENERATORS.items():
        for lang in ("zh", "en"):
            out_path = OUT_DIR / f"{base}-{lang}.svg"
            out_path.write_text(fn(lang), encoding="utf-8", newline="\n")
            written.append(out_path)
    print(f"Wrote {len(written)} SVGs into {OUT_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
