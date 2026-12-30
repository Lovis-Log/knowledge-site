#!/usr/bin/env python3
"""Generate bilingual static teaching SVGs (Figures 67–72) for MIT 18.06 Linear Algebra.

Outputs 12 SVGs (6 designs x zh/en) into:
  project/public/images/visuals-mit/

Includes independent exact ground-truth assertions (Fraction arithmetic) for every figure.
"""

from __future__ import annotations

from fractions import Fraction
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from visuals_mit_common import C, MitCanvas, Plot2D, fmt  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parents[1]
OUT_DIR = REPO_ROOT / "project" / "public" / "images" / "visuals-mit"


# =============================================================================
# Exact linear algebra helpers (independent ground truth)
# =============================================================================

def _frac_mat(M) -> list[list[Fraction]]:
    return [[Fraction(x) for x in row] for row in M]


def mat_mul(A, B):
    A = _frac_mat(A)
    B = _frac_mat(B)
    m, k, n = len(A), len(B), len(B[0])
    assert len(A[0]) == k
    out = [[Fraction(0) for _ in range(n)] for _ in range(m)]
    for i in range(m):
        for j in range(n):
            out[i][j] = sum(A[i][t] * B[t][j] for t in range(k))
    return out


def mat_vec(A, v):
    A = _frac_mat(A)
    v = [Fraction(x) for x in v]
    assert len(A[0]) == len(v)
    return [sum(A[i][j] * v[j] for j in range(len(v))) for i in range(len(A))]


def det_exact(M):
    M = _frac_mat(M)
    n = len(M)
    assert all(len(row) == n for row in M)
    if n == 1:
        return M[0][0]
    if n == 2:
        return M[0][0] * M[1][1] - M[0][1] * M[1][0]
    total = Fraction(0)
    for j in range(n):
        minor = [[M[i][k] for k in range(n) if k != j] for i in range(1, n)]
        coef = M[0][j] if j % 2 == 0 else -M[0][j]
        total += coef * det_exact(minor)
    return total


def rref_aug(A, b=None):
    """Exact RREF. Returns (matrix, pivot_cols, consistent)."""
    A = _frac_mat(A)
    m, n = len(A), len(A[0])
    cols = n + (1 if b is not None else 0)
    M = [A[i][:] + ([Fraction(b[i])] if b is not None else []) for i in range(m)]
    pivot_cols: list[int] = []
    r = 0
    for c in range(n):
        piv = next((i for i in range(r, m) if M[i][c] != 0), None)
        if piv is None:
            continue
        M[r], M[piv] = M[piv], M[r]
        pv = M[r][c]
        M[r] = [x / pv for x in M[r]]
        for i in range(m):
            if i != r and M[i][c] != 0:
                fac = M[i][c]
                M[i] = [M[i][j] - fac * M[r][j] for j in range(cols)]
        pivot_cols.append(c)
        r += 1
        if r == m:
            break
    consistent = True
    if b is not None:
        for i in range(m):
            if all(M[i][j] == 0 for j in range(n)) and M[i][n] != 0:
                consistent = False
    return M, pivot_cols, consistent


def rank_exact(A) -> int:
    _, piv, _ = rref_aug(A)
    return len(piv)


def nullspace_basis(A):
    M, piv, _ = rref_aug(A)
    n = len(A[0])
    free = [c for c in range(n) if c not in piv]
    basis = []
    for fc in free:
        vec = [Fraction(0)] * n
        vec[fc] = Fraction(1)
        for row, pc in enumerate(piv):
            vec[pc] = -M[row][fc]
        basis.append(vec)
    return basis


def solve_unique(A, b):
    M, piv, consistent = rref_aug(A, b)
    n = len(A[0])
    if not consistent or len(piv) != n:
        return None
    x = [Fraction(0)] * n
    for row, pc in enumerate(piv):
        x[pc] = M[row][n]
    return x


def dot(u, v):
    return sum(Fraction(a) * Fraction(b) for a, b in zip(u, v))


def cross(u, v):
    return [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
    ]


# =============================================================================
# Independent ground-truth verifications (Figures 67–72)
# =============================================================================

def verify_fig67_row_column() -> dict:
    """2x - y = 0, -x + 2y = 3: row intersection and column combination share (1, 2)."""
    A = [[2, -1], [-1, 2]]
    b = [0, 3]
    c1 = [2, -1]
    c2 = [-1, 2]

    assert det_exact(A) == 3
    x = solve_unique(A, b)
    assert x == [Fraction(1), Fraction(2)]
    # Check both row equations at (1, 2)
    assert 2 * x[0] - x[1] == 0
    assert -x[0] + 2 * x[1] == 3
    # Column combination 1*c1 + 2*c2 = b
    combo = [x[0] * c1[i] + x[1] * c2[i] for i in range(2)]
    assert combo == [Fraction(0), Fraction(3)]
    assert mat_vec(A, x) == [Fraction(0), Fraction(3)]

    # Row-line sample points from the chapter
    assert 2 * 0 - 0 == 0 and 2 * 1 - 2 == 0
    assert -( -3) + 2 * 0 == 3 and -(-1) + 2 * 1 == 3
    return {"A": A, "b": b, "x": x, "c1": c1, "c2": c2, "det": det_exact(A)}


def verify_fig68_pa_lu() -> dict:
    """Row exchange before triangular factorization: PA = LU for a 3x3 zero-pivot example."""
    A = [[0, 1, 2], [2, 3, 1], [4, 5, 7]]
    P = [[0, 1, 0], [1, 0, 0], [0, 0, 1]]
    L = [[1, 0, 0], [0, 1, 0], [2, -1, 1]]
    U = [[2, 3, 1], [0, 1, 2], [0, 0, 7]]

    PA = mat_mul(P, A)
    assert PA == [[2, 3, 1], [0, 1, 2], [4, 5, 7]]
    assert mat_mul(L, U) == PA
    assert mat_mul(P, P) == [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    P_T = [[P[j][i] for j in range(3)] for i in range(3)]
    assert P_T == P
    assert mat_mul(P_T, mat_mul(L, U)) == A
    assert mat_mul(P, mat_mul(L, U)) == A  # P = P^T here

    # Lower unit triangular and upper triangular structure
    for i in range(3):
        assert L[i][i] == 1
        for j in range(i + 1, 3):
            assert L[i][j] == 0
            assert U[j][i] == 0

    # Explicit elimination on PA
    R1, R2, R3 = PA[0], PA[1], PA[2]
    assert R2[0] == 0  # multiplier 0
    assert R3[0] / R1[0] == 2
    R3_step1 = [R3[j] - 2 * R1[j] for j in range(3)]
    assert R3_step1 == [0, -1, 5]
    assert Fraction(R3_step1[1], R2[1]) == -1  # multiplier -1
    R3_step2 = [R3_step1[j] - (-1) * R2[j] for j in range(3)]
    assert R3_step2 == [0, 0, 7] == U[2]

    # Determinants: det A = -14 != 0, det P = -1, det U = 14
    assert det_exact(A) == -14
    assert det_exact(P) == -1
    assert det_exact(U) == 14
    assert det_exact(PA) == 14
    assert det_exact(P) * det_exact(A) == det_exact(PA)

    # No LU without P: U11 = a11 = 0 would make det U = 0 while det A != 0
    assert A[0][0] == 0 and det_exact(A) != 0
    return {"A": A, "P": P, "PA": PA, "L": L, "U": U, "detA": -14}


def verify_fig69_column_nullspace() -> dict:
    """4x3 example: column space plane in R^4 and nullspace line in R^3."""
    A = [[1, 1, 2], [2, 1, 3], [3, 1, 4], [4, 1, 5]]
    c1 = [1, 2, 3, 4]
    c2 = [1, 1, 1, 1]
    c3 = [2, 3, 4, 5]
    n = [1, 1, -1]
    xp = [1, 0, 0]
    x2 = [0, -1, 1]
    b = c1

    assert [c1[i] + c2[i] for i in range(4)] == c3
    assert rank_exact(A) == 2
    null_basis = nullspace_basis(A)
    assert len(null_basis) == 1
    assert null_basis[0] == [Fraction(-1), Fraction(-1), Fraction(1)]
    assert mat_vec(A, n) == [0, 0, 0, 0]
    assert mat_vec(A, xp) == [Fraction(v) for v in b]
    assert mat_vec(A, x2) == [Fraction(v) for v in b]
    assert [xp[i] - n[i] for i in range(3)] == x2
    assert [xp[i] + n[i] for i in range(3)] == [2, 1, -1]
    assert mat_vec(A, [2, 1, -1]) == [Fraction(v) for v in b]

    for c in (-2, -1, 0, 1, 2):
        x = [xp[i] + c * n[i] for i in range(3)]
        assert mat_vec(A, x) == [Fraction(v) for v in b]

    # Column space membership: b = a*c1 + b2*c2 has exact coefficients
    # Choose b_out = (0, 0, 1, 0)^T and prove it is not in C(A).
    b_out = [0, 0, 1, 0]
    M, piv, consistent = rref_aug(A, b_out)
    assert not consistent
    # Left-nullspace witnesses y with y^T A = 0 and y^T b_out != 0
    left_basis = nullspace_basis([[A[i][j] for i in range(4)] for j in range(3)])
    assert len(left_basis) == 2
    witnesses = [y for y in left_basis if dot(y, b_out) != 0]
    assert witnesses, "b_out must violate a left-nullspace orthogonality condition"
    # Explicit witness y = (1, -2, 1, 0): sum y_i * row_i(A) = 0
    assert [sum([1, -2, 1, 0][i] * A[i][j] for i in range(4)) for j in range(3)] == [0, 0, 0]
    assert dot([1, -2, 1, 0], b_out) == 1

    # c3 = c1 + c2 lies in the plane
    assert [c1[i] + c2[i] for i in range(4)] == c3
    return {"A": A, "c1": c1, "c2": c2, "c3": c3, "n": n, "xp": xp, "x2": x2, "b_out": b_out}


def verify_fig70_independence_basis() -> dict:
    """Delete a redundant column from a spanning set; check span and independence."""
    v1 = [1, 1, 2]
    v2 = [2, 2, 5]
    v3 = [3, 3, 7]
    v3b = [3, 3, 8]

    assert [v1[i] + v2[i] for i in range(3)] == v3
    assert [2 * v2[i] - v1[i] for i in range(3)] == v3b

    # {v1, v2} independent: rank 2 and 2x2 minor from rows 1,3 non-zero
    A12 = [[v1[i], v2[i]] for i in range(3)]
    assert rank_exact(A12) == 2
    assert det_exact([[1, 2], [2, 5]]) == 1
    # Not multiples
    assert v1[0] * v2[1] - v1[1] * v2[0] == 0 and v1[0] * v2[2] - v1[2] * v2[0] != 0
    assert v1[1] * v2[2] - v1[2] * v2[1] != 0

    # Redundant spanning set {v1, v2, v3} has rank 2 and nullity 1
    A = [[v1[i], v2[i], v3[i]] for i in range(3)]
    assert rank_exact(A) == 2
    nb = nullspace_basis(A)
    assert len(nb) == 1
    assert nb[0] == [Fraction(-1), Fraction(-1), Fraction(1)]
    assert mat_vec(A, [1, 1, -1]) == [0, 0, 0]
    assert det_exact([[1, 2, 3], [1, 2, 3], [2, 5, 7]]) == 0

    # v3' also lies in span(v1, v2): v1 - 2v2 + v3' = 0, nullity 1, rank 2
    A2 = [[v1[i], v2[i], v3b[i]] for i in range(3)]
    assert rank_exact(A2) == 2
    nb2 = nullspace_basis(A2)
    assert nb2 == [[Fraction(1), Fraction(-2), Fraction(1)]]
    assert mat_vec(A2, [1, -2, 1]) == [0, 0, 0]
    assert [2 * v2[i] - v1[i] for i in range(3)] == v3b

    # Pivot columns of both matrices are columns 1 and 2 (0-indexed 0, 1)
    _, piv, _ = rref_aug(A)
    _, piv2, _ = rref_aug(A2)
    assert piv == [0, 1] and piv2 == [0, 1]
    return {"v1": v1, "v2": v2, "v3": v3, "v3b": v3b, "A": A}


def verify_fig71_four_subspaces() -> dict:
    """A = [1 2 5] (rank 1): orthogonal complements in input R^3 and output R^1."""
    A = [[1, 2, 5]]
    AT = [[1], [2], [5]]
    n = [1, 2, 5]
    u = [2, -1, 0]
    w = [1, 2, -1]

    assert rank_exact(A) == 1
    # Input R^3: row space is span{(1,2,5)}, nullspace is x1+2x2+5x3=0
    assert mat_vec(A, u) == [0]
    assert mat_vec(A, w) == [0]
    assert dot(u, w) == 0
    assert dot(n, u) == 0 and dot(n, w) == 0
    assert cross(u, w) == n
    # u, w independent and span the nullspace (dimension 2)
    assert rank_exact([[u[i], w[i]] for i in range(3)]) == 2
    nb = nullspace_basis(A)
    assert len(nb) == 2
    # Any vector orthogonal to n lies in the nullspace: verify with cross product basis
    assert rank_exact([n, u, w]) == 3
    # Output R^1: C(A) = R^1 (dim 1), N(A^T) = {0} (dim 0)
    assert nullspace_basis(AT) == []
    assert rank_exact(AT) == 1
    # Dimensions
    assert 1 + 2 == 3  # n = 3
    assert 1 + 0 == 1  # m = 1
    # Counterexample: two perpendicular lines in R^3 are not complements
    assert dot(n, u) == 0 and 1 + 1 != 3
    return {"A": A, "n": n, "u": u, "w": w}


def verify_fig72_diagonalization() -> dict:
    """A = [[2,1],[1,2]], eigenvalues 3 and 1; trace two applications of A = S Lambda S^-1."""
    A = [[2, 1], [1, 2]]
    S = [[1, 1], [1, -1]]
    Lam = [[3, 0], [0, 1]]
    Sinv = [[Fraction(1, 2), Fraction(1, 2)], [Fraction(1, 2), Fraction(-1, 2)]]
    x = [2, 0]

    assert det_exact(S) == -2
    assert mat_mul(S, Sinv) == [[1, 0], [0, 1]]
    assert mat_mul(Sinv, S) == [[1, 0], [0, 1]]
    assert mat_mul(mat_mul(S, Lam), Sinv) == [[Fraction(2), Fraction(1)], [Fraction(1), Fraction(2)]] == A
    # Eigenpairs: columns of S
    v1 = [1, 1]
    v2 = [1, -1]
    assert mat_vec(A, v1) == [3, 3]
    assert mat_vec(A, v2) == [1, -1]
    # Diagonalization identity S^-1 A S = Lambda
    assert mat_mul(mat_mul(Sinv, A), S) == [[Fraction(3), Fraction(0)], [Fraction(0), Fraction(1)]]

    # Trace x -> c = S^-1 x -> Lambda c -> S(Lambda c)
    c = mat_vec(Sinv, x)
    assert c == [Fraction(1), Fraction(1)]
    lam_c = mat_vec(Lam, c)
    assert lam_c == [Fraction(3), Fraction(1)]
    Ax = mat_vec(S, lam_c)
    assert Ax == [Fraction(4), Fraction(2)]
    assert mat_vec(A, x) == [Fraction(4), Fraction(2)]

    # Second application: Lambda^2 c = (9, 1); S Lambda^2 S^-1 = A^2
    Lam2 = mat_mul(Lam, Lam)
    assert Lam2 == [[9, 0], [0, 1]]
    lam2_c = mat_vec(Lam2, c)
    assert lam2_c == [Fraction(9), Fraction(1)]
    A2x = mat_vec(S, lam2_c)
    assert A2x == [Fraction(10), Fraction(8)]
    A2 = mat_mul(A, A)
    assert A2 == [[5, 4], [4, 5]]
    assert mat_vec(A2, x) == [Fraction(10), Fraction(8)]
    assert mat_mul(mat_mul(S, Lam2), Sinv) == [[Fraction(5), Fraction(4)], [Fraction(4), Fraction(5)]]
    assert mat_vec(A, Ax) == [Fraction(10), Fraction(8)]
    # Eigenvalues of A^2: 9 and 1
    assert 3 ** 2 == 9 and 1 ** 2 == 1
    return {"A": A, "S": S, "Lam": Lam, "Sinv": Sinv, "x": x, "c": c, "Ax": Ax, "A2x": A2x}


# =============================================================================
# Figure 67: Geometry of Equations — Row Picture Meets Column Picture
# =============================================================================

def draw_fig67(lang: str) -> str:
    data = verify_fig67_row_column()
    zh = lang == "zh"
    svg = MitCanvas(1120, 852, lang=lang)

    svg.header(
        "MIT 18.06 · 第 1 讲" if zh else "MIT 18.06 · Lecture 1",
        "同一个方程组的行图像与列图像" if zh else "Row Picture and Column Picture Agree",
        "2x − y = 0 与 −x + 2y = 3：行图像交于 (1, 2)，列图像用 1·c₁ + 2·c₂ 到达 b = (0, 3)"
        if zh else
        "2x − y = 0, −x + 2y = 3: lines meet at (1, 2); 1·c₁ + 2·c₂ = b = (0, 3)",
        tag_color="teal",
    )

    p1 = svg.card(
        36, 174, 512, 410,
        "① 行图像：两条直线的交点" if zh else "① Row picture: two lines meet",
        title_color=C["teal"],
        num=None,
    )
    p2 = svg.card(
        572, 174, 512, 410,
        "② 列图像：列向量的线性组合" if zh else "② Column picture: combine columns",
        title_color=C["slate"],
        num=None,
    )

    # ---------------- Left panel: row picture ----------------
    plot1 = Plot2D(
        svg, 56, 240, 306, 252, -1.6, 2.4, -1.2, 3.4,
        xlabel="x", ylabel="y",
        xticks=[(-1, "−1"), (1, "1"), (2, "2")],
        yticks=[(-1, "−1"), (1, "1"), (2, "2"), (3, "3")],
    )
    # Line 1: y = 2x (teal)
    a = plot1.pt(-0.62, -1.24)
    b = plot1.pt(1.72, 3.44)
    svg.line(a[0], a[1], b[0], b[1], stroke=C["teal"], stroke_width=3.0, clip=plot1.clip)
    # Line 2: y = (x + 3)/2 (rust)
    a = plot1.pt(-1.6, 0.7)
    b = plot1.pt(2.4, 2.7)
    svg.line(a[0], a[1], b[0], b[1], stroke=C["rust"], stroke_width=3.0, clip=plot1.clip)
    # Dashed guides to the axes
    g0 = plot1.pt(1, 0)
    g1 = plot1.pt(0, 2)
    ix, iy = plot1.pt(1, 2)
    svg.line(g0[0], g0[1], ix, iy, stroke=C["gold"], stroke_width=1.8, dash="5,4", clip=plot1.clip)
    svg.line(g1[0], g1[1], ix, iy, stroke=C["gold"], stroke_width=1.8, dash="5,4", clip=plot1.clip)
    svg.circle(ix, iy, 7, fill=C["gold"], stroke=C["card"], stroke_width=2.2)
    svg.text(ix + 12, iy + 12, "(1, 2)", size=20, fill=C["gold"], weight="700", halo=C["card"])

    # Legend column
    lx = 378
    svg.line(lx, 272, lx + 26, 272, stroke=C["teal"], stroke_width=3.2)
    svg.text(lx + 34, 278, "L₁: 2x − y = 0", size=18, fill=C["teal"], weight="700")
    svg.line(lx, 308, lx + 26, 308, stroke=C["rust"], stroke_width=3.2)
    svg.text(lx + 34, 314, "L₂: −x + 2y = 3", size=18, fill=C["rust"], weight="700")
    svg.circle(lx + 13, 346, 6.5, fill=C["gold"], stroke=C["card"], stroke_width=1.6)
    svg.text(lx + 34, 352, "交点 (1, 2)" if zh else "Meet at (1, 2)", size=18, fill=C["gold"], weight="700")
    svg.text(lx, 394, "代回检验：" if zh else "Check:", size=18, fill=C["muted"], weight="700")
    svg.text(lx, 422, "2(1) − 2 = 0 ✓", size=18, fill=C["ink"])
    svg.text(lx, 450, "−(1) + 2(2) = 3 ✓" if zh else "−1 + 4 = 3 ✓", size=18, fill=C["ink"])

    svg.callout(
        52, 502, 480, 62,
        [
            "行图像：两条直线交于 (1, 2)" if zh else "Row picture: the two lines meet at (1, 2)",
            "代回：2(1) − 2 = 0，−(1) + 2(2) = 3" if zh else "Check: 2(1) − 2 = 0 and −(1) + 2(2) = 3",
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=18, weight="700", line_gap=26,
    )

    # ---------------- Right panel: column picture ----------------
    plot2 = Plot2D(
        svg, 592, 240, 306, 252, -2.6, 2.8, -1.6, 4.3,
        xlabel="b₁", ylabel="b₂",
        xticks=[(-2, "−2"), (-1, "−1"), (1, "1"), (2, "2")],
        yticks=[(-1, "−1"), (1, "1"), (2, "2"), (3, "3"), (4, "4")],
    )
    o2 = plot2.pt(0, 0)
    c1p = plot2.pt(2, -1)
    c2p = plot2.pt(-2, 4)
    bp = plot2.pt(0, 3)
    # Parallelogram completion (dashed)
    svg.line(o2[0], o2[1], c2p[0], c2p[1], stroke=C["slate"], stroke_width=1.9, dash="6,4", clip=plot2.clip)
    svg.line(c2p[0], c2p[1], bp[0], bp[1], stroke=C["teal"], stroke_width=1.9, dash="6,4", clip=plot2.clip)
    # Path: 1*c1 then 2*c2 (from the tip of c1), then b = c1 + 2c2
    plot2.vector(0, 0, 2, -1, color=C["teal"], stroke_width=3.4)
    plot2.vector(2, -1, 0, 3, color=C["slate"], stroke_width=3.4)
    plot2.vector(0, 0, 0, 3, color=C["gold"], stroke_width=3.2)
    svg.circle(c1p[0], c1p[1], 5.5, fill=C["teal"], stroke=C["card"], stroke_width=1.8, clip=plot2.clip)
    svg.circle(bp[0], bp[1], 6.5, fill=C["gold"], stroke=C["card"], stroke_width=2.0, clip=plot2.clip)
    # Labels
    l1 = plot2.pt(1.12, -0.95)
    svg.text(l1[0], l1[1], "c₁", size=19, fill=C["teal"], weight="700", halo=C["card"])
    l2 = plot2.pt(1.06, 1.22)
    svg.text(l2[0], l2[1], "2c₂", size=19, fill=C["slate"], weight="700", halo=C["card"])
    lb = plot2.pt(0.14, 2.72)
    svg.text(lb[0], lb[1], "b", size=20, fill=C["gold"], weight="700", halo=C["card"])

    # Legend column
    rx = 914
    svg.line(rx, 270, rx + 26, 270, stroke=C["teal"], stroke_width=3.2)
    svg.text(rx + 34, 276, "c₁ = (2, −1)", size=18, fill=C["teal"], weight="700")
    svg.line(rx, 306, rx + 26, 306, stroke=C["slate"], stroke_width=3.2)
    svg.text(rx + 34, 312, "c₂ = (−1, 2)", size=18, fill=C["slate"], weight="700")
    svg.line(rx, 342, rx + 26, 342, stroke=C["gold"], stroke_width=3.2)
    svg.text(rx + 34, 348, "b = (0, 3)", size=18, fill=C["gold"], weight="700")
    svg.text(rx, 390, "b = c₁ + 2c₂", size=19, fill=C["gold"], weight="700")
    svg.text(rx, 430, "系数：" if zh else "Coefficients:", size=18, fill=C["muted"], weight="700")
    svg.text(rx, 460, "x = 1, y = 2", size=20, fill=C["ink"], weight="700")

    svg.callout(
        588, 502, 480, 62,
        [
            "列图像：1·c₁ + 2·c₂ = (2, −1) + (−2, 4) = (0, 3)"
            if zh else
            "Column picture: 1·c₁ + 2·c₂ = (2, −1) + (−2, 4) = (0, 3)",
            "同一个 (x, y) = (1, 2)，两种图像共用一组解"
            if zh else
            "The same (x, y) = (1, 2) is shared by both pictures",
        ],
        bg=C["slate_bg"], bd=C["slate_bd"], fg=C["ink"], size=18, weight="700", line_gap=26,
    )

    svg.callout(
        36, 598, 1048, 48,
        [
            "共用的解 (x, y) = (1, 2)：行图像中它是两条直线的交点，列图像中它是 1 份 c₁ 与 2 份 c₂ 的组合系数。"
            if zh else
            "Same solution (x, y) = (1, 2): where two lines meet = coefficients 1 on c₁, 2 on c₂."
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["ink"], size=19, weight="700",
    )

    svg.footer_notes(
        656,
        [
            "行图像把每个方程画成一条直线，交点 (1, 2) 同时满足 2x − y = 0 与 −x + 2y = 3。"
            if zh else
            "The row picture draws each equation as a line; their intersection (1, 2) satisfies both.",
            "列图像把解读成系数：1·c₁ + 2·c₂ = (2, −1) + (−2, 4) = (0, 3) = b。"
            if zh else
            "The column picture reads the solution as coefficients: 1·c₁ + 2·c₂ = (0, 3) = b.",
            "两种图像共用同一组 (x, y) = (1, 2)；系数行列式 det A = 3 ≠ 0，所以交点是唯一的。"
            if zh else
            "Both pictures share (x, y) = (1, 2); det A = 3 ≠ 0 makes this solution unique.",
        ],
        accent=C["teal"],
    )
    return svg.render()


# =============================================================================
# Figure 68: LU Factorization — When Rows Must Be Exchanged (PA = LU)
# =============================================================================

def draw_fig68(lang: str) -> str:
    data = verify_fig68_pa_lu()
    zh = lang == "zh"
    svg = MitCanvas(1120, 856, lang=lang)

    svg.header(
        "MIT 18.06 · 第 4 讲" if zh else "MIT 18.06 · Lecture 4",
        "需要交换行时：先置换，再分解 PA = LU" if zh else "When Pivots Are Zero: PA = LU",
        "3×3 例子 A 的 a₁₁ = 0：先交换第 1、2 行得 PA，再消元得 L、U，最后乘回验证"
        if zh else
        "3×3 example with a₁₁ = 0: swap rows 1 and 2 to form PA, eliminate to L and U, multiply back",
        tag_color="teal",
    )

    svg.card(
        36, 174, 512, 420,
        "① 零主元：必须先交换第 1、2 行" if zh else "① Zero pivot: swap rows 1 and 2 first",
        title_color=C["rust"],
        num=None,
    )
    svg.card(
        572, 174, 512, 420,
        "② 对 PA 消元：PA = LU" if zh else "② Eliminate PA: PA = LU",
        title_color=C["olive"],
        num=None,
    )

    # ---------------- Left panel ----------------
    svg.text(128, 252, "A", size=21, fill=C["ink"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.matrix_block(
        128, 312,
        [["0", "1", "2"], ["2", "3", "1"], ["4", "5", "7"]],
        col_w=38, row_h=30, size=20,
        cell_bgs={(0, 0): C["rust_bg"]},
        cell_colors={(0, 0): C["rust"]},
    )
    svg.text(128, 392, "a₁₁ = 0", size=18, fill=C["rust"], weight="700", anchor="middle", math_font=True)

    svg.arrow(202, 312, 296, 312, color=C["teal"], stroke_width=2.8)
    svg.text(249, 296, "左乘 P" if zh else "left × P", size=18, fill=C["teal"], weight="700", anchor="middle")
    svg.text(249, 338, "换 r₁ ↔ r₂" if zh else "swap r₁, r₂", size=18, fill=C["muted"], anchor="middle")

    svg.text(376, 252, "PA", size=21, fill=C["ink"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.matrix_block(
        376, 312,
        [["2", "3", "1"], ["0", "1", "2"], ["4", "5", "7"]],
        col_w=38, row_h=30, size=20,
        cell_bgs={(0, 0): C["teal_bg"]},
        cell_colors={(0, 0): C["teal"]},
    )

    svg.matrix_block(
        128, 450,
        [["0", "1", "0"], ["1", "0", "0"], ["0", "0", "1"]],
        col_w=34, row_h=28, size=18,
        cell_bgs={(0, 1): C["teal_bg"], (1, 0): C["teal_bg"]},
    )
    svg.text(200, 432, "P 交换第 1、2 行" if zh else "P swaps rows 1 and 2", size=18, fill=C["ink"], weight="700")
    svg.text(200, 462, "P⁻¹ = Pᵀ = P", size=19, fill=C["teal"], weight="700", math_font=True)
    svg.text(200, 490, "再做一次就换回原样" if zh else "applying twice restores A", size=18, fill=C["muted"])

    svg.callout(
        52, 504, 480, 66,
        [
            "只写 A = LU 不行：U₁₁ = a₁₁ = 0 ⇒ det U = 0"
            if zh else
            "No LU without P: U₁₁ = a₁₁ = 0 ⇒ det U = 0,",
            "但 det A = −14 ≠ 0，矛盾 ⇒ 必须先换行"
            if zh else
            "yet det A = −14 ≠ 0 — so a row swap is required",
        ],
        bg=C["rust_bg"], bd=C["rust_bd"], fg=C["rust"], size=18, weight="700", line_gap=25,
    )

    # ---------------- Right panel ----------------
    svg.text(692, 252, "L", size=21, fill=C["teal"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.text(952, 252, "U", size=21, fill=C["olive"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.text(822, 314, "×", size=26, fill=C["muted"], anchor="middle")
    svg.matrix_block(
        692, 310,
        [["1", "0", "0"], ["0", "1", "0"], ["2", "−1", "1"]],
        col_w=38, row_h=30, size=20,
        cell_bgs={(2, 0): C["teal_bg"], (2, 1): C["teal_bg"]},
    )
    svg.matrix_block(
        952, 310,
        [["2", "3", "1"], ["0", "1", "2"], ["0", "0", "7"]],
        col_w=38, row_h=30, size=20,
        cell_bgs={(0, 0): C["slate_bg"], (1, 1): C["slate_bg"], (2, 2): C["slate_bg"]},
    )
    svg.text(692, 382, "对角线 1，下方是乘数" if zh else "unit diagonal, multipliers", size=18, fill=C["muted"], anchor="middle")
    svg.text(952, 382, "对角线是主元 2, 1, 7" if zh else "pivots 2, 1, 7 on diagonal", size=18, fill=C["muted"], anchor="middle")

    svg.callout(
        588, 388, 480, 60,
        [
            "L 第 3 行 [2, −1, 1] 组合 U 的三行："
            if zh else
            "Row 3 of L combines the rows of U:",
            "2[2, 3, 1] − [0, 1, 2] + [0, 0, 7] = [4, 5, 7]",
        ],
        bg=C["olive_bg"], bd=C["olive_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )
    svg.callout(
        588, 456, 480, 60,
        [
            "乘回：L·U = PA（第 3 行还原为 [4, 5, 7]）"
            if zh else
            "Back: L·U = PA (row 3 is [4, 5, 7])",
            "左乘 Pᵀ = P 还回行序：A = Pᵀ L U"
            if zh else
            "Left-multiply by Pᵀ = P: A = Pᵀ L U",
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )
    svg.callout(
        588, 524, 480, 42,
        [
            "核对：det(PA) = 14，det P = −1 ⇒ det A = −14"
            if zh else
            "Check: det(PA) = 14, det P = −1 ⇒ det A = −14"
        ],
        bg=C["sand"], bd=C["border"], fg=C["ink"], size=18, weight="700",
    )

    svg.callout(
        36, 604, 1048, 46,
        [
            "顺序对照：先换行后消元 PA = LU；无 P 时 A 的 LU 分解不存在；还原用 A = Pᵀ L U（本例 P = Pᵀ）。"
            if zh else
            "Order matters: swap first, then eliminate (PA = LU); without P no LU exists; recover A = Pᵀ L U (here P = Pᵀ)."
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["ink"], size=19, weight="700",
    )

    svg.footer_notes(
        660,
        [
            "A 的 a₁₁ = 0；不用 P 时 U₁₁ = a₁₁ = 0 ⇒ det U = 0，与 det A = −14 ≠ 0 矛盾。"
            if zh else
            "A has a₁₁ = 0; without P, U₁₁ = a₁₁ = 0 forces det U = 0, contradicting det A = −14 ≠ 0.",
            "左乘 P 交换第 1、2 行得 PA，三行为 (2, 3, 1)、(0, 1, 2)、(4, 5, 7)。"
            if zh else
            "Left-multiplying by P swaps rows 1 and 2: PA has rows (2, 3, 1), (0, 1, 2), (4, 5, 7).",
            "对 PA 消元得 L、U 且 L·U = PA；再左乘 Pᵀ = P 换回行序，得到 A = Pᵀ L U。"
            if zh else
            "Eliminating PA gives L·U = PA; left-multiplying by Pᵀ = P restores A = Pᵀ L U.",
        ],
        accent=C["olive"],
    )
    return svg.render()


# =============================================================================
# Figure 69: Column Space and Null Space — Input R^3 vs Output R^4
# =============================================================================

def draw_fig69(lang: str) -> str:
    data = verify_fig69_column_nullspace()
    zh = lang == "zh"
    svg = MitCanvas(1120, 852, lang=lang)

    svg.header(
        "MIT 18.06 · 第 6 讲" if zh else "MIT 18.06 · Lecture 6",
        "列空间与零空间：输入域 ℝ³ → 输出域 ℝ⁴" if zh else "Column Space and Null Space: ℝ³ → ℝ⁴",
        "4×3 矩阵 A 把输入 ℝ³ 映到输出 ℝ⁴：零空间 N(A) 被送到 0，列空间 C(A) 是所有可达的 b"
        if zh else
        "A 4×3 matrix A maps ℝ³ to ℝ⁴: N(A) is sent to 0; C(A) is the set of reachable b",
        tag_color="teal",
    )

    svg.card(
        36, 174, 480, 470,
        "输入域 ℝ³：x 被送到哪里" if zh else "Input ℝ³: where x goes",
        title_color=C["slate"],
        num=None,
    )
    svg.card(
        604, 174, 480, 470,
        "输出域 ℝ⁴：哪些 b 可达" if zh else "Output ℝ⁴: which b are reachable",
        title_color=C["teal"],
        num=None,
    )

    # ---------------- Left panel: input R^3 ----------------
    O = (165.0, 385.0)
    e1 = (76.0, 13.0)
    e2 = (-40.0, 16.0)
    e3 = (0.0, -68.0)

    def proj(x1: float, x2: float, x3: float) -> tuple[float, float]:
        return (
            O[0] + x1 * e1[0] + x2 * e2[0] + x3 * e3[0],
            O[1] + x1 * e1[1] + x2 * e2[1] + x3 * e3[1],
        )

    nvec = (e1[0] + e2[0] - e3[0], e1[1] + e2[1] - e3[1])  # image of (1, 1, -1)

    # Coordinate axes
    for tip in (proj(2.1, 0, 0), proj(0, 2.0, 0), proj(0, 0, 1.9)):
        svg.arrow(O[0], O[1], tip[0], tip[1], color=C["muted"], stroke_width=1.7, head_len=8.5, head_w=3.4)
    svg.text(333, 420, "x_1", size=19, fill=C["ink"], math_font=True, italic=True)
    svg.text(70, 441, "x_2", size=19, fill=C["ink"], math_font=True, italic=True)
    svg.text(154, 262, "x_3", size=19, fill=C["ink"], anchor="end", math_font=True, italic=True)

    # Nullspace line through the origin: direction n = (1, 1, -1)
    n_start = (O[0] - 1.25 * nvec[0], O[1] - 1.25 * nvec[1])
    n_end = (O[0] + 1.15 * nvec[0], O[1] + 1.15 * nvec[1])
    svg.line(n_start[0], n_start[1], n_end[0], n_end[1], stroke=C["olive"], stroke_width=2.4, dash="6,4")
    svg.arrow(O[0], O[1], O[0] + 0.9 * nvec[0], O[1] + 0.9 * nvec[1], color=C["olive"], stroke_width=3.2)
    svg.text(62, 300, "N(A)", size=20, fill=C["olive"], weight="700")
    svg.text(62, 326, "A n = 0", size=18, fill=C["olive"], weight="700")

    # Affine coset line x_p + c n, parallel to N(A)
    xp = proj(1, 0, 0)
    xpm = (xp[0] - nvec[0], xp[1] - nvec[1])
    xpp = (xp[0] + nvec[0], xp[1] + nvec[1])
    a_start = (xp[0] - 1.35 * nvec[0], xp[1] - 1.35 * nvec[1])
    a_end = (xp[0] + 1.35 * nvec[0], xp[1] + 1.35 * nvec[1])
    svg.line(a_start[0], a_start[1], a_end[0], a_end[1], stroke=C["teal"], stroke_width=2.8)
    svg.text(200, 262, "平移线 x_p + c n" if zh else "line x_p + c n", size=18, fill=C["teal"], weight="700")
    svg.circle(xp[0], xp[1], 6.5, fill=C["teal"], stroke=C["card"], stroke_width=2.0)
    svg.circle(xpm[0], xpm[1], 6.0, fill=C["teal"], stroke=C["card"], stroke_width=2.0)
    svg.circle(xpp[0], xpp[1], 5.5, fill=C["card"], stroke=C["teal"], stroke_width=2.2)
    svg.text(255, 392, "x_p = (1, 0, 0)", size=18, fill=C["teal"], weight="700", halo=C["card"])
    svg.text(218, 294, "(0, −1, 1) = x_p − n", size=18, fill=C["teal"], weight="700", halo=C["card"])
    svg.text(290, 502, "x_p + n", size=18, fill=C["teal"], weight="700", halo=C["card"])

    svg.callout(
        52, 560, 448, 64,
        [
            "平移线 x_p + c n 上每一点都映到同一个 b = c₁"
            if zh else
            "Every point on x_p + c n maps to the same b = c₁",
            "A(1, 0, 0) = A(0, −1, 1) = (1, 2, 3, 4)ᵀ"
            if zh else
            "A(1, 0, 0) = A(0, −1, 1) = (1, 2, 3, 4)ᵀ",
        ],
        bg=C["slate_bg"], bd=C["slate_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )

    # ---------------- Gap arrow: A maps R^3 to R^4 ----------------
    svg.arrow(522, 372, 598, 372, color=C["teal"], stroke_width=3.0)
    svg.text(560, 356, "A", size=24, fill=C["teal"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.text(560, 400, "ℝ³ → ℝ⁴", size=18, fill=C["muted"], weight="700", anchor="middle")

    # ---------------- Right panel: output R^4 via the C(A) plane ----------------
    svg.text(
        622, 258,
        "用 C(A) 的基 c₁, c₂ 作坐标：b = α c₁ + β c₂"
        if zh else
        "Coordinates in the basis c₁, c₂ of C(A): b = α c₁ + β c₂",
        size=18, fill=C["muted"],
    )
    plot = Plot2D(
        svg, 622, 272, 446, 200, -0.3, 1.8, -0.3, 1.8,
        xlabel="α", ylabel="β",
        xticks=[(1, "1")], yticks=[(1, "1")],
    )
    origin = plot.pt(0, 0)
    p1 = plot.pt(1, 0)
    p2 = plot.pt(0, 1)
    p3 = plot.pt(1, 1)
    plot.vector(0, 0, 1, 1, color=C["plum"], stroke_width=2.4, dash="6,4")
    plot.vector(0, 0, 1, 0, color=C["teal"], stroke_width=3.4)
    plot.vector(0, 0, 0, 1, color=C["slate"], stroke_width=3.4)
    svg.circle(origin[0], origin[1], 5.0, fill=C["olive"], stroke=C["card"], stroke_width=1.8)
    svg.circle(p1[0], p1[1], 6.8, fill=C["gold"], stroke=C["card"], stroke_width=2.0)
    svg.text(908, 428, "b = c₁", size=19, fill=C["gold"], weight="700", halo=C["card"])
    svg.text(694, 364, "c₂", size=19, fill=C["slate"], weight="700", halo=C["card"])
    svg.text(1014, 320, "c₃ = c₁ + c₂", size=19, fill=C["plum"], weight="700", anchor="end", halo=C["card"])
    svg.text(694, 466, "0 = A(n)", size=18, fill=C["olive"], weight="700", halo=C["card"])

    svg.callout(
        620, 484, 448, 64,
        [
            "同一 b = c₁ 的解：x = (1, 0, 0) + c(1, 1, −1)"
            if zh else
            "Same b = c₁: x = (1, 0, 0) + c(1, 1, −1)",
            "x_p = (1, 0, 0) 与 (0, −1, 1) 都映到 b"
            if zh else
            "x_p = (1, 0, 0) and (0, −1, 1) both map to b",
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )
    svg.callout(
        620, 556, 448, 62,
        [
            "反例 b = (0, 0, 1, 0)ᵀ ∉ C(A)：" if zh else "Counterexample: b = (0, 0, 1, 0)ᵀ ∉ C(A)",
            "方程 A x = b 无解" if zh else "so A x = b has no solution",
        ],
        bg=C["rust_bg"], bd=C["rust_bd"], fg=C["rust"], size=18, weight="700", line_gap=25,
    )

    svg.footer_notes(
        656,
        [
            "列空间 C(A) = span{c₁, c₂} 是 ℝ⁴ 中的二维平面；c₃ = c₁ + c₂ 在平面内，不增加新方向。"
            if zh else
            "Column space C(A) = span{c₁, c₂} is a plane in ℝ⁴; c₃ = c₁ + c₂ adds no new direction.",
            "零空间 N(A) = {c(1, 1, −1)} 是 ℝ³ 中的直线，A n = 0：整条零空间被送到输出原点 0。"
            if zh else
            "Nullspace N(A) = {c(1, 1, −1)} is a line in ℝ³ with A n = 0; all of it maps to output 0.",
            "A x = b 有解 ⇔ b ∈ C(A)：平移线 x_p + N(A) 上的解都映到同一个 b，平面外的 b 无解。"
            if zh else
            "A x = b is solvable ⇔ b ∈ C(A): the coset x_p + N(A) maps to one b; b outside C(A) has no solution.",
        ],
        accent=C["teal"],
    )
    return svg.render()


# =============================================================================
# Figure 70: Independence, Basis, Dimension — Deleting a Redundant Column
# =============================================================================

def draw_fig70(lang: str) -> str:
    data = verify_fig70_independence_basis()
    zh = lang == "zh"
    svg = MitCanvas(1120, 860, lang=lang)

    svg.header(
        "MIT 18.06 · 第 9 讲" if zh else "MIT 18.06 · Lecture 9",
        "从冗余生成集删去一列：张成不变，得到基" if zh else "Delete a Redundant Column to Reach a Basis",
        "v₁ = (1, 1, 2)，v₂ = (2, 2, 5)，v₃ = v₁ + v₂：3 个向量只张成平面，删去 v₃ 后 {v₁, v₂} 是基"
        if zh else
        "v₁ = (1, 1, 2), v₂ = (2, 2, 5), v₃ = v₁ + v₂: only a plane is spanned; deleting v₃ leaves the basis {v₁, v₂}",
        tag_color="teal",
    )

    svg.card(36, 174, 336, 420, "① 冗余生成集" if zh else "① Redundant set", title_color=C["teal"], num=None)
    svg.card(392, 174, 336, 420, "② 删去 v₃" if zh else "② Delete v₃", title_color=C["slate"], num=None)
    svg.card(748, 174, 336, 420, "③ 维数与秩" if zh else "③ Rank and dimension", title_color=C["olive"], num=None)

    # ---------------- Panel 1: redundant spanning set ----------------
    svg.text(54, 264, "3 个向量只张成平面 P" if zh else "3 vectors span only plane P", size=19, fill=C["teal"], weight="700")
    O1 = (112.0, 438.0)
    b1 = (80.0, 26.0)
    b2 = (34.0, -50.0)

    def pn(a: float, b: float) -> tuple[float, float]:
        return (O1[0] + a * b1[0] + b * b2[0], O1[1] + a * b1[1] + b * b2[1])

    plane1 = [pn(-0.25, -0.35), pn(1.55, -0.35), pn(1.55, 1.45), pn(-0.25, 1.45)]
    svg.polygon(plane1, fill=C["slate_bg"], stroke=C["slate_bd"], stroke_width=1.6, opacity=0.85)
    for t in (0.0, 0.7, 1.3):
        la = pn(t, -0.35)
        lb = pn(t, 1.45)
        svg.line(la[0], la[1], lb[0], lb[1], stroke=C["slate_bd"], stroke_width=1.0, opacity=0.7)
    for t in (0.0, 0.7):
        la = pn(-0.25, t)
        lb = pn(1.55, t)
        svg.line(la[0], la[1], lb[0], lb[1], stroke=C["slate_bd"], stroke_width=1.0, opacity=0.7)

    v1p = pn(1, 0)
    v2p = pn(0, 1)
    v3p = pn(1, 1)
    v3bp = pn(-1, 2)
    # parallelogram completion for v1 + v2
    svg.line(v1p[0], v1p[1], v3p[0], v3p[1], stroke=C["gold"], stroke_width=1.8, dash="5,4")
    svg.line(v2p[0], v2p[1], v3p[0], v3p[1], stroke=C["gold"], stroke_width=1.8, dash="5,4")
    svg.arrow(O1[0], O1[1], v3bp[0], v3bp[1], color=C["plum"], stroke_width=2.6, dash="6,4")
    svg.arrow(O1[0], O1[1], v1p[0], v1p[1], color=C["teal"], stroke_width=3.0)
    svg.arrow(O1[0], O1[1], v2p[0], v2p[1], color=C["slate"], stroke_width=3.0)
    svg.arrow(O1[0], O1[1], v3p[0], v3p[1], color=C["gold"], stroke_width=3.0)
    svg.circle(O1[0], O1[1], 3.5, fill=C["ink"], stroke="none")
    svg.text(202, 480, "v₁", size=19, fill=C["teal"], weight="700", halo=C["slate_bg"])
    svg.text(150, 378, "v₂", size=19, fill=C["slate"], weight="700", halo=C["slate_bg"])
    svg.text(236, 410, "v₃", size=19, fill=C["gold"], weight="700", halo=C["slate_bg"])
    svg.text(236, 434, "= v₁ + v₂", size=18, fill=C["gold"], weight="700", halo=C["slate_bg"])
    svg.text(108, 306, "v₃′", size=19, fill=C["plum"], weight="700", halo=C["slate_bg"])
    svg.text(108, 330, "= 2v₂ − v₁", size=18, fill=C["plum"], weight="700", halo=C["slate_bg"])

    svg.callout(
        54, 488, 300, 86,
        [
            "v₃ = v₁ + v₂ ⇒ v₁ + v₂ − v₃ = 0",
            "3 个向量相关，只张成平面 P" if zh else "dependent: span is a plane P",
            "v₃′ = 2v₂ − v₁ 也在 P 内" if zh else "v₃′ = 2v₂ − v₁ also lies in P",
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["ink"], size=18, weight="700", line_gap=23,
    )

    # ---------------- Panel 2: delete v3 ----------------
    svg.text(410, 264, "剩下 {v₁, v₂} 仍是同一张平面" if zh else "{v₁, v₂} still spans the same plane", size=19, fill=C["slate"], weight="700")
    O2 = (450.0, 430.0)
    c1 = (70.0, 22.0)
    c2 = (30.0, -46.0)

    def qn(a: float, b: float) -> tuple[float, float]:
        return (O2[0] + a * c1[0] + b * c2[0], O2[1] + a * c1[1] + b * c2[1])

    plane2 = [qn(-0.2, -0.3), qn(1.5, -0.3), qn(1.5, 1.4), qn(-0.2, 1.4)]
    svg.polygon(plane2, fill=C["slate_bg"], stroke=C["slate_bd"], stroke_width=1.6, opacity=0.85)
    for t in (0.0, 0.65, 1.25):
        la = qn(t, -0.3)
        lb = qn(t, 1.4)
        svg.line(la[0], la[1], lb[0], lb[1], stroke=C["slate_bd"], stroke_width=1.0, opacity=0.7)
    for t in (0.0, 0.55):
        la = qn(-0.2, t)
        lb = qn(1.5, t)
        svg.line(la[0], la[1], lb[0], lb[1], stroke=C["slate_bd"], stroke_width=1.0, opacity=0.7)

    w1 = qn(1, 0)
    w2 = qn(0, 1)
    w3 = qn(1, 1)
    svg.line(O2[0], O2[1], w3[0], w3[1], stroke=C["muted"], stroke_width=2.0, dash="5,4")
    mid = ((O2[0] + w3[0]) / 2, (O2[1] + w3[1]) / 2)
    svg.line(mid[0] - 7, mid[1] - 7, mid[0] + 7, mid[1] + 7, stroke=C["rust"], stroke_width=2.6)
    svg.line(mid[0] - 7, mid[1] + 7, mid[0] + 7, mid[1] - 7, stroke=C["rust"], stroke_width=2.6)
    svg.arrow(O2[0], O2[1], w1[0], w1[1], color=C["teal"], stroke_width=3.2)
    svg.arrow(O2[0], O2[1], w2[0], w2[1], color=C["slate"], stroke_width=3.2)
    svg.circle(O2[0], O2[1], 3.5, fill=C["ink"], stroke="none")
    svg.text(530, 468, "v₁", size=19, fill=C["teal"], weight="700", halo=C["slate_bg"])
    svg.text(490, 382, "v₂", size=19, fill=C["slate"], weight="700", halo=C["slate_bg"])
    svg.text(560, 400, "v₃ 已删" if zh else "v₃ deleted", size=18, fill=C["rust"], weight="700", halo=C["card"])

    svg.callout(
        410, 478, 300, 94,
        [
            "span{v₁, v₂} = span{v₁, v₂, v₃}",
            "c₁v₁ + c₂v₂ = 0 ⇒ c₁ = c₂ = 0",
            "v₁、v₂ 不成比例：子式 = 1 ≠ 0"
            if zh else
            "not multiples: minor = 1 ≠ 0",
            "⇒ {v₁, v₂} 是 P 的一组基，dim 2"
            if zh else
            "⇒ {v₁, v₂} is a basis of P (dim 2)",
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=18, weight="700", line_gap=21,
    )

    # ---------------- Panel 3: matrix, pivot columns, rank ----------------
    svg.text(766, 264, "A = [v₁  v₂  v₃]，秩 r = 2" if zh else "A = [v₁  v₂  v₃], rank r = 2", size=19, fill=C["olive"], weight="700")
    cell_bgs = {
        (0, 0): C["teal_bg"], (1, 0): C["teal_bg"], (2, 0): C["teal_bg"],
        (0, 1): C["teal_bg"], (1, 1): C["teal_bg"], (2, 1): C["teal_bg"],
        (0, 2): C["gold_bg"], (1, 2): C["gold_bg"], (2, 2): C["gold_bg"],
    }
    svg.matrix_block(
        916, 336,
        [["1", "2", "3"], ["1", "2", "3"], ["2", "5", "7"]],
        col_w=50, row_h=34, size=20,
        cell_bgs=cell_bgs,
    )
    svg.text(891 if zh else 882, 420, "主元列" if zh else "pivot cols", size=18, fill=C["teal"], weight="700", anchor="middle")
    svg.text(966 if zh else 980, 420, "自由列" if zh else "free col", size=18, fill=C["gold"], weight="700", anchor="middle")

    svg.callout(
        766, 434, 300, 60,
        [
            "主元列 c₁、c₂ 是 C(A) 的基"
            if zh else
            "Pivots in cols 1, 2: basis c₁, c₂",
            "秩 r = 2 ⇒ dim C(A) = 2" if zh else "of C(A); rank r = 2 ⇒ dim C(A) = 2",
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=18, weight="700", line_gap=24,
    )
    svg.callout(
        766, 498, 300, 80,
        [
            "dim N(A) = 3 − r = 1",
            "零空间基 (1, 1, −1)" if zh else "Nullspace basis: (1, 1, −1)",
            "v₁ + v₂ − v₃ = 0",
            "v₃′=(3,3,8)：r = 2，基不变" if zh else "v₃′=(3,3,8): r = 2, same basis",
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["ink"], size=18, weight="700", line_gap=19,
    )

    svg.callout(
        36, 606, 1048, 46,
        [
            "基 = 线性无关 + 张成：{v₁, v₂} 两条都满足；{v₁, v₂, v₃} 张成 P 但相关；{v₁} 无关但张不满 P。"
            if zh else
            "Basis = independent + spanning: {v₁, v₂} has both; {v₁, v₂, v₃} breaks independence.",
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["ink"], size=19, weight="700",
    )

    svg.footer_notes(
        664,
        [
            "v₃ = v₁ + v₂ 与 v₃′ = 2v₂ − v₁ 都在平面 P 内：3 个向量相关，只张成 2 维空间。"
            if zh else
            "v₃ = v₁ + v₂ and v₃′ = 2v₂ − v₁ both lie in P: the 3 vectors are dependent and span only a plane.",
            "删去 v₃ 后 {v₁, v₂} 仍张成 P；两列不成比例，对应子式 det = 5 − 4 = 1 ≠ 0，所以无关。"
            if zh else
            "Deleting v₃ leaves {v₁, v₂} spanning P; they are not multiples (minor det = 5 − 4 = 1 ≠ 0), so independent.",
            "基的个数等于维数：列空间 dim C(A) = r = 2，零空间 dim N(A) = 3 − 2 = 1。"
            if zh else
            "Basis size equals dimension: dim C(A) = r = 2 and dim N(A) = 3 − 2 = 1, with 2 + 1 = 3 = n.",
        ],
        accent=C["olive"],
    )
    return svg.render()


# =============================================================================
# Figure 71: Orthogonality — Four Fundamental Subspaces as Orthogonal Complements
# =============================================================================

def draw_fig71(lang: str) -> str:
    data = verify_fig71_four_subspaces()
    zh = lang == "zh"
    svg = MitCanvas(1120, 856, lang=lang)

    svg.header(
        "MIT 18.06 · 第 14 讲" if zh else "MIT 18.06 · Lecture 14",
        "四个基本子空间：两对正交补与维数和" if zh else "Four Subspaces: Two Orthogonal Complements",
        "秩 1 例子 A = [1 2 5]：ℝ³ 中行空间 ⊥ 零空间（1 + 2 = 3），ℝ¹ 中列空间 ⊥ 左零空间（1 + 0 = 1）"
        if zh else
        "Rank-one A = [1 2 5]: 1 + 2 = 3 in ℝ³; 1 + 0 = 1 in ℝ¹",
        tag_color="teal",
    )

    svg.card(
        36, 174, 512, 410,
        "输入域 ℝ³：行空间 ⊥ 零空间" if zh else "Input ℝ³: row space ⊥ nullspace",
        title_color=C["slate"],
        num=None,
    )
    svg.card(
        572, 174, 512, 410,
        "输出域 ℝ¹：列空间 ⊥ 左零空间" if zh else "Output ℝ¹: C(A) ⊥ N(Aᵀ)",
        title_color=C["teal"],
        num=None,
    )

    # ---------------- Left panel: input R^3 ----------------
    O = (250.0, 400.0)
    u = (98.0, 24.0)
    w = (46.0, -34.0)

    def pp(a: float, b: float) -> tuple[float, float]:
        return (O[0] + a * u[0] + b * w[0], O[1] + a * u[1] + b * w[1])

    plane = [pp(-1.35, -1.25), pp(1.35, -1.25), pp(1.35, 1.25), pp(-1.35, 1.25)]
    svg.polygon(plane, fill=C["slate_bg"], stroke=C["slate_bd"], stroke_width=1.8)
    for t in (-0.9, 0.0, 0.9):
        la = pp(t, -1.25)
        lb = pp(t, 1.25)
        svg.line(la[0], la[1], lb[0], lb[1], stroke=C["slate_bd"], stroke_width=1.1, opacity=0.75)
    for t in (-0.8, 0.0, 0.8):
        la = pp(-1.35, t)
        lb = pp(1.35, t)
        svg.line(la[0], la[1], lb[0], lb[1], stroke=C["slate_bd"], stroke_width=1.1, opacity=0.75)

    # Row space = line through n = (1, 2, 5), drawn as the normal to the nullspace plane
    svg.line(O[0], O[1], O[0], O[1] + 58, stroke=C["teal"], stroke_width=2.2, dash="6,4")
    svg.arrow(O[0], O[1], O[0], O[1] - 128, color=C["teal"], stroke_width=3.4)
    svg.text(264, 276, "行空间 C(Aᵀ)" if zh else "Row space C(Aᵀ)", size=20, fill=C["teal"], weight="700")
    svg.text(
        264, 302,
        "= span{(1, 2, 5)}，dim = 1" if zh else "= span{(1, 2, 5)}, dim = 1",
        size=18, fill=C["teal"], weight="700",
    )

    # Nullspace basis vectors u = (2, -1, 0), w = (1, 2, -1)
    up = pp(1, 0)
    wp = pp(0, 1)
    svg.arrow(O[0], O[1], up[0], up[1], color=C["olive"], stroke_width=3.0)
    svg.arrow(O[0], O[1], wp[0], wp[1], color=C["olive"], stroke_width=3.0)
    svg.circle(O[0], O[1], 4.2, fill=C["ink"], stroke=C["card"], stroke_width=1.4)
    svg.text(358, 432, "u = (2, −1, 0)", size=18, fill=C["olive"], weight="700", halo=C["slate_bg"])
    svg.text(306, 358, "w = (1, 2, −1)", size=18, fill=C["olive"], weight="700", halo=C["slate_bg"])

    svg.callout(
        52, 494, 480, 64,
        [
            "零空间 N(A)：x₁ + 2x₂ + 5x₃ = 0（dim = 2）"
            if zh else
            "Nullspace N(A): x₁ + 2x₂ + 5x₃ = 0 (dim = 2)",
            "n·u = 2 − 2 + 0 = 0，n·w = 1 + 4 − 5 = 0"
            if zh else
            "n·u = 2 − 2 + 0 = 0, n·w = 1 + 4 − 5 = 0",
        ],
        bg=C["olive_bg"], bd=C["olive_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )

    # ---------------- Right panel: output R^1 ----------------
    svg.text(
        600, 268,
        "C(A) = ℝ¹（dim = 1）：整个输出空间"
        if zh else
        "C(A) = ℝ¹ (dim = 1): the whole output space",
        size=19, fill=C["teal"], weight="700",
    )
    svg.arrow(612, 312, 1048, 312, color=C["teal"], stroke_width=4.0, head_len=11, head_w=5)
    # Ticks 1, 2 and the marked point 0 (left nullspace {0})
    for tx, lbl in ((820, "1"), (940, "2")):
        svg.line(tx, 305, tx, 319, stroke=C["muted"], stroke_width=1.8)
        svg.text(tx, 340, lbl, size=18, fill=C["tick"], anchor="middle")
    svg.text(690, 338, "0", size=18, fill=C["tick"], anchor="end")
    svg.circle(700, 312, 8.0, fill=C["olive_bg"], stroke=C["olive"], stroke_width=2.6)
    svg.text(700, 374, "N(Aᵀ) = {0}（dim = 0）" if zh else "N(Aᵀ) = {0} (dim = 0)", size=19, fill=C["olive"], weight="700", anchor="middle")

    svg.callout(
        588, 396, 480, 70,
        [
            "输入 ℝ³：行空间（dim 1）" if zh else "Input ℝ³: row space (dim 1)",
            "⊥ 零空间（dim 2）：1 + 2 = 3 = n（正交补）"
            if zh else
            "⊥ nullspace (dim 2): 1 + 2 = 3 = n",
        ],
        bg=C["slate_bg"], bd=C["slate_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )
    svg.callout(
        588, 478, 480, 70,
        [
            "输出 ℝ¹：列空间（dim 1）" if zh else "Output ℝ¹: column space (dim 1)",
            "⊥ 左零空间（dim 0）：1 + 0 = 1 = m（正交补）"
            if zh else
            "⊥ left nullspace (0): 1 + 0 = 1 = m",
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )

    svg.callout(
        36, 596, 1048, 50,
        [
            "一般 m×n 秩 r：dim C(Aᵀ) = dim C(A) = r；dim N(A) = n − r，dim N(Aᵀ) = m − r；两对维数和分别为 n 与 m。"
            if zh else
            "General m×n rank r: dim C(Aᵀ) = dim C(A) = r; dim N(A) = n − r, dim N(Aᵀ) = m − r; sums are n and m.",
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["ink"], size=19, weight="700",
    )

    svg.footer_notes(
        660,
        [
            "秩 1 矩阵 A = [1 2 5]：行空间是 (1, 2, 5) 张成的直线，零空间是 x₁ + 2x₂ + 5x₃ = 0 平面。"
            if zh else
            "Rank-one A = [1 2 5]: row space = line through (1, 2, 5); nullspace = plane x₁ + 2x₂ + 5x₃ = 0.",
            "u = (2, −1, 0)、w = (1, 2, −1) 张成零空间：n·u = n·w = 0，且 u × w = n。"
            if zh else
            "u = (2, −1, 0) and w = (1, 2, −1) span the nullspace: n·u = n·w = 0 and u × w = n.",
            "正交补要求正交且维数和等于全空间：ℝ³ 中 1 + 2 = 3，ℝ¹ 中 1 + 0 = 1；两条垂线 1 + 1 ≠ 3。"
            if zh else
            "Complements: 1 + 2 = 3 in ℝ³, 1 + 0 = 1 in ℝ¹; two perpendicular lines give 1 + 1 ≠ 3.",
        ],
        accent=C["teal"],
    )
    return svg.render()


# =============================================================================
# Figure 72: Diagonalization and Powers — Change Basis, Scale, Return
# =============================================================================

def draw_fig72(lang: str) -> str:
    data = verify_fig72_diagonalization()
    zh = lang == "zh"
    svg = MitCanvas(1120, 860, lang=lang)

    svg.header(
        "MIT 18.06 · 第 22 讲" if zh else "MIT 18.06 · Lecture 22",
        "对角化与幂：换基 → 缩放 → 换回原基" if zh else "Diagonalization and Powers: S Λ S⁻¹ in Action",
        "A = SΛS⁻¹、A² = SΛ²S⁻¹：取两行为 (2, 1) 与 (1, 2) 的 A，从 x = (2, 0)ᵀ 复算两次作用"
        if zh else
        "A = SΛS⁻¹, A² = SΛ²S⁻¹ traced for A with rows (2, 1), (1, 2) and x = (2, 0)ᵀ",
        tag_color="teal",
    )

    svg.card(
        36, 174, 512, 420,
        "① 换到特征基：c = S⁻¹ x" if zh else "① Change basis: c = S⁻¹ x",
        title_color=C["slate"],
        num=None,
    )
    svg.card(
        572, 174, 512, 420,
        "② 分解 A = S Λ S⁻¹" if zh else "② Factor A = S Λ S⁻¹",
        title_color=C["teal"],
        num=None,
    )

    # ---------------- Left panel: eigenbasis geometry ----------------
    plot = Plot2D(
        svg, 58, 242, 296, 248, -1.4, 5.2, -1.6, 3.8,
        xlabel="x₁", ylabel="x₂",
        xticks=[(-1, "−1"), (1, "1"), (2, "2"), (3, "3"), (4, "4"), (5, "5")],
        yticks=[(-1, "−1"), (1, "1"), (2, "2"), (3, "3")],
    )
    v1p = plot.pt(1, 1)
    v2p = plot.pt(1, -1)
    xp = plot.pt(2, 0)
    Axp = plot.pt(4, 2)
    svg.line(v1p[0], v1p[1], xp[0], xp[1], stroke=C["teal"], stroke_width=1.8, dash="5,4", clip=plot.clip)
    svg.line(v2p[0], v2p[1], xp[0], xp[1], stroke=C["slate"], stroke_width=1.8, dash="5,4", clip=plot.clip)
    plot.vector(0, 0, 1, 1, color=C["teal"], stroke_width=3.2)
    plot.vector(0, 0, 1, -1, color=C["slate"], stroke_width=3.2)
    plot.vector(0, 0, 2, 0, color=C["gold"], stroke_width=3.4)
    plot.vector(0, 0, 4, 2, color=C["plum"], stroke_width=3.2)
    svg.circle(v1p[0], v1p[1], 4.5, fill=C["teal"], stroke=C["card"], stroke_width=1.6, clip=plot.clip)
    svg.circle(v2p[0], v2p[1], 4.5, fill=C["slate"], stroke=C["card"], stroke_width=1.6, clip=plot.clip)
    svg.circle(xp[0], xp[1], 5.5, fill=C["gold"], stroke=C["card"], stroke_width=1.8, clip=plot.clip)
    svg.circle(Axp[0], Axp[1], 5.5, fill=C["plum"], stroke=C["card"], stroke_width=1.8, clip=plot.clip)
    svg.text(172, 362, "v₁", size=19, fill=C["teal"], weight="700", halo=C["card"])
    svg.text(172, 478, "v₂", size=19, fill=C["slate"], weight="700", halo=C["card"])
    svg.text(218, 406, "x = (2, 0)", size=18, fill=C["gold"], weight="700", halo=C["card"])
    svg.text(306, 316, "A x = (4, 2)", size=18, fill=C["plum"], weight="700", anchor="end", halo=C["card"])

    # Legend column
    lx = 374
    svg.text(lx, 278, "v₁ = (1, 1)", size=18, fill=C["teal"], weight="700")
    svg.text(lx, 304, "λ₁ = 3", size=18, fill=C["teal"], weight="700")
    svg.text(lx, 338, "v₂ = (1, −1)", size=18, fill=C["slate"], weight="700")
    svg.text(lx, 364, "λ₂ = 1", size=18, fill=C["slate"], weight="700")
    svg.text(lx, 400, "x = 1·v₁ + 1·v₂", size=18, fill=C["gold"], weight="700")
    svg.text(lx, 426, "= (2, 0)", size=18, fill=C["gold"], weight="700")
    svg.text(lx, 458, "A x = 3·v₁ + 1·v₂", size=18, fill=C["plum"], weight="700")
    svg.text(lx, 484, "= (4, 2)", size=18, fill=C["plum"], weight="700")

    svg.callout(
        52, 500, 480, 68,
        [
            "c = S⁻¹ x = (1, 1)：x = 1·v₁ + 1·v₂",
            "A x = S(3, 1) = 3·v₁ + 1·v₂ = (4, 2)",
        ],
        bg=C["slate_bg"], bd=C["slate_bd"], fg=C["ink"], size=18, weight="700", line_gap=25,
    )

    # ---------------- Right panel: matrix factorization and two rounds ----------------
    # Matrices: A = S Lambda S^-1
    col_w, row_h, msize = 32, 28, 18
    cy = 308
    A = [["2", "1"], ["1", "2"]]
    S = [["1", "1"], ["1", "−1"]]
    Lam = [["3", "0"], ["0", "1"]]
    Sinv = [["1", "1"], ["1", "−1"]]
    svg.matrix_block(671, cy, A, col_w=col_w, row_h=row_h, size=msize, cell_bgs={(0, 0): C["slate_bg"], (1, 1): C["slate_bg"]})
    svg.text(724, cy + 6, "=", size=20, fill=C["muted"], anchor="middle")
    svg.matrix_block(777, cy, S, col_w=col_w, row_h=row_h, size=msize, cell_bgs={(0, 0): C["teal_bg"], (1, 0): C["teal_bg"]})
    svg.matrix_block(883, cy, Lam, col_w=col_w, row_h=row_h, size=msize, cell_bgs={(0, 0): C["gold_bg"], (1, 1): C["gold_bg"]})
    svg.text(941, cy + 6, "½", size=18, fill=C["ink"], weight="700")
    svg.matrix_block(999, cy, Sinv, col_w=col_w, row_h=row_h, size=msize, cell_bgs={(0, 0): C["teal_bg"], (1, 0): C["teal_bg"]})
    # Labels above and captions below
    svg.text(671, 260, "A", size=19, fill=C["ink"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.text(777, 260, "S", size=19, fill=C["teal"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.text(883, 260, "Λ", size=19, fill=C["gold"], weight="700", anchor="middle", math_font=True, italic=True)
    svg.text(999, 260, "S⁻¹", size=19, fill=C["teal"], weight="700", anchor="middle", math_font=True)
    svg.text(671, 356, "原基 A" if zh else "action A", size=18, fill=C["muted"], anchor="middle")
    svg.text(777, 356, "换基 S" if zh else "basis S", size=18, fill=C["muted"], anchor="middle")
    svg.text(883, 356, "缩放 Λ" if zh else "scale Λ", size=18, fill=C["muted"], anchor="middle")
    svg.text(999, 356, "换回 S⁻¹" if zh else "return S⁻¹", size=18, fill=C["muted"], anchor="middle")

    svg.callout(
        588, 370, 480, 54,
        [
            "Λᵏ 把每个 λᵢ 换成 λᵢᵏ；k = 2 时："
            if zh else
            "Λᵏ raises each λᵢ to the k-th power; for k = 2:",
            "λ₁² = 3² = 9，λ₂² = 1² = 1" if zh else "λ₁² = 3² = 9, λ₂² = 1² = 1",
        ],
        bg=C["sand"], bd=C["border"], fg=C["ink"], size=18, weight="700", line_gap=22,
    )
    svg.callout(
        588, 430, 480, 64,
        [
            "第 1 次：c = (1, 1) → Λc = (3, 1)"
            if zh else
            "First: c = (1, 1) → Λc = (3, 1)",
            "换回 S(3, 1) = 3(1, 1) + 1(1, −1) = (4, 2) = A x"
            if zh else
            "S(3, 1) = 3(1, 1) + 1(1, −1) = (4, 2) = A x",
        ],
        bg=C["teal_bg"], bd=C["teal_bd"], fg=C["ink"], size=18, weight="700", line_gap=24,
    )
    svg.callout(
        588, 500, 480, 64,
        [
            "第 2 次：Λ(3, 1) = (9, 1)（λ₁² = 9，λ₂² = 1）"
            if zh else
            "Second: Λ(3, 1) = (9, 1) (λ₁² = 9, λ₂² = 1)",
            "换回 S(9, 1) = 9(1, 1) + 1(1, −1) = (10, 8) = A²x"
            if zh else
            "S(9, 1) = 9(1, 1) + 1(1, −1) = (10, 8) = A²x",
        ],
        bg=C["olive_bg"], bd=C["olive_bd"], fg=C["ink"], size=18, weight="700", line_gap=24,
    )

    svg.callout(
        36, 606, 1048, 46,
        [
            "直接复算：A(4, 2) = (10, 8) = A²x，且 A² = S Λ² S⁻¹；这就是 Aᵏ = S Λᵏ S⁻¹ 的 k = 2 情形。"
            if zh else
            "Direct check: A(4, 2) = (10, 8) = A²x, so A² = S Λ² S⁻¹ (the k = 2 case of Aᵏ).",
        ],
        bg=C["gold_bg"], bd=C["gold_bd"], fg=C["ink"], size=19, weight="700",
    )

    svg.footer_notes(
        664,
        [
            "A 的两行为 (2, 1)、(1, 2)：特征值 λ₁ = 3 沿 v₁ = (1, 1)，λ₂ = 1 沿 v₂ = (1, −1)。"
            if zh else
            "A has rows (2, 1) and (1, 2): λ₁ = 3 along v₁ = (1, 1), λ₂ = 1 along v₂ = (1, −1).",
            "S⁻¹ 把 x = (2, 0) 换成特征坐标 c = (1, 1)；Λ 沿各自方向缩放，第一次 ×3 得 (3, 1)，第二次得 (9, 1)。"
            if zh else
            "S⁻¹ turns x = (2, 0) into eigen-coordinates c = (1, 1); Λ scales each part ×3 or ×1.",
            "S 换回原基：A x = (4, 2)，A² x = (10, 8)；一般地 Aᵏ = S Λᵏ S⁻¹，只需给特征值取 k 次方。"
            if zh else
            "S returns to the original basis: A x = (4, 2), A² x = (10, 8); in general Aᵏ = S Λᵏ S⁻¹.",
        ],
        accent=C["teal"],
    )
    return svg.render()


GENERATORS = {
    "mit-la-01-row-column-picture": draw_fig67,
    "mit-la-04-pa-equals-lu": draw_fig68,
    "mit-la-06-column-null-space-map": draw_fig69,
    "mit-la-09-redundant-span-to-basis": draw_fig70,
    "mit-la-14-four-subspaces-orthogonal": draw_fig71,
    "mit-la-22-diagonalization-powers": draw_fig72,
}


def run_all_assertions() -> None:
    verify_fig67_row_column()
    verify_fig68_pa_lu()
    verify_fig69_column_nullspace()
    verify_fig70_independence_basis()
    verify_fig71_four_subspaces()
    verify_fig72_diagonalization()
    print("All 6 MIT Linear Algebra (figs 67-72) ground-truth assertions PASSED.")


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
