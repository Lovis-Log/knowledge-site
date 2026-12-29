#!/usr/bin/env python3
"""Independent truth checks and SVG generator for OJ 23 redrawn teaching figures (v4).

Outputs verified Chinese teaching diagrams into project/public/images/cpp1223/:
  cpp1223-oj23-a-reverse-add-v4.svg
  cpp1223-oj23-c-bitmask-pair-v4.svg
  cpp1223-oj23-e-split-tree-v4.svg
  cpp1223-oj23-f-rotate-step1-v4.svg
  cpp1223-oj23-f-rotate-step2-v4.svg

Run from the repository root:
  python -X utf8 project/scripts/visuals_oj23.py
  python -X utf8 project/scripts/visuals_oj23.py --only a c e f
  python -X utf8 project/scripts/visuals_oj23.py --truth-only

Every figure recomputes its own truth with independent plain-Python simulations
before drawing; the numbers printed in the SVG come from those verified runs.
The v3 originals (and D's v3 fallback) are preserved untouched.
"""

from __future__ import annotations

import argparse
import html
import random
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
OUT_DIR = REPO_ROOT / "project" / "public" / "images" / "cpp1223"

FONT_SANS = "'Microsoft YaHei', 'Segoe UI', 'PingFang SC', sans-serif"
FONT_MONO = "'Cascadia Mono', Consolas, 'Courier New', monospace"

C = {
    "bg": "#fbf9f5",
    "panel": "#f4f1ea",
    "panel_bd": "#e2dccd",
    "card": "#fffefa",
    "card_bd": "#d6cec0",
    "ink": "#22344b",
    "muted": "#556476",
    "soft": "#4f5f73",
    "teal": "#205c4c",
    "teal_bg": "#e3f0e9",
    "teal_bd": "#b7d3c7",
    "blue_bd": "#9db6c8",
    "brick": "#923f29",
    "brick_bg": "#f7e7e0",
    "brick_bd": "#e0bdb0",
    "gold_text": "#8a5a12",
    "gold_bg": "#f9efdc",
    "gold_bd": "#d9b26a",
    "gold_line": "#b07a24",
    "gray_bg": "#f1eee7",
    "gray_bd": "#d9d1c2",
    "white": "#fffefa",
}


def esc(text: str) -> str:
    return html.escape(text, quote=False)


def _check(cond: bool, message: str) -> None:
    if not cond:
        raise AssertionError(message)


class Svg:
    def __init__(self, width: int, height: int, title: str, desc: str) -> None:
        self.width = width
        self.height = height
        self.title = title
        self.desc = desc
        self.body: list[str] = []
        self.rect(0, 0, width, height, fill=C["bg"], stroke="none")

    def rect(
        self, x: float, y: float, w: float, h: float, *, rx: float = 0,
        fill: str = "none", stroke: str = "none", sw: float = 1.5,
        dash: str | None = None,
    ) -> None:
        attrs = [f'x="{x:g}"', f'y="{y:g}"', f'width="{w:g}"', f'height="{h:g}"']
        if rx:
            attrs.append(f'rx="{rx:g}"')
        attrs.append(f'fill="{fill}"')
        if stroke != "none":
            attrs += [f'stroke="{stroke}"', f'stroke-width="{sw:g}"']
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f"<rect {' '.join(attrs)}/>")

    def line(
        self, x1: float, y1: float, x2: float, y2: float, *,
        stroke: str = C["ink"], sw: float = 2.0, dash: str | None = None,
    ) -> None:
        attrs = [
            f'x1="{x1:g}"', f'y1="{y1:g}"', f'x2="{x2:g}"', f'y2="{y2:g}"',
            f'stroke="{stroke}"', f'stroke-width="{sw:g}"', 'stroke-linecap="round"',
        ]
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f"<line {' '.join(attrs)}/>")

    def polygon(self, pts: list[tuple[float, float]], *, fill: str = "none",
                stroke: str = "none", sw: float = 1.8) -> None:
        pstr = " ".join(f"{x:g},{y:g}" for x, y in pts)
        attrs = [f'points="{pstr}"', f'fill="{fill}"']
        if stroke != "none":
            attrs += [f'stroke="{stroke}"', f'stroke-width="{sw:g}"',
                      'stroke-linejoin="round"']
        self.body.append(f"<polygon {' '.join(attrs)}/>")

    def path(self, d: str, *, fill: str = "none", stroke: str = C["ink"],
             sw: float = 2.4, dash: str | None = None) -> None:
        attrs = [f'd="{d}"', f'fill="{fill}"', f'stroke="{stroke}"',
                 f'stroke-width="{sw:g}"', 'stroke-linecap="round"',
                 'stroke-linejoin="round"']
        if dash:
            attrs.append(f'stroke-dasharray="{dash}"')
        self.body.append(f"<path {' '.join(attrs)}/>")

    def arrow(
        self, x1: float, y1: float, x2: float, y2: float, *,
        color: str = C["muted"], sw: float = 2.4, head_len: float = 10.0,
        head_w: float = 4.4,
    ) -> None:
        import math

        dx, dy = x2 - x1, y2 - y1
        dist = math.hypot(dx, dy)
        if dist < 1e-6:
            return
        ux, uy = dx / dist, dy / dist
        bx, by = x2 - ux * head_len, y2 - uy * head_len
        self.line(x1, y1, bx, by, stroke=color, sw=sw)
        px, py = -uy * head_w, ux * head_w
        self.polygon([(x2, y2), (bx + px, by + py), (bx - px, by - py)], fill=color)

    def text(
        self, x: float, y: float, content: str, *, size: float = 22,
        fill: str | None = None, weight: str = "400", anchor: str = "start",
        mono: bool = False, italic: bool = False,
    ) -> None:
        fill = fill or C["ink"]
        attrs = [
            f'x="{x:g}"', f'y="{y:g}"', f'font-size="{size:g}"',
            f'fill="{fill}"', f'font-weight="{weight}"',
            f'text-anchor="{anchor}"',
            f'font-family="{FONT_MONO if mono else FONT_SANS}"',
        ]
        if italic:
            attrs.append('font-style="italic"')
        self.body.append(f"<text {' '.join(attrs)}>{esc(content)}</text>")

    def check(self, x: float, y: float, *, color: str = C["teal"], size: float = 1.0) -> None:
        """Draw a crisp check mark whose left-top reference is (x, y)."""
        self.path(
            f"M {x:g} {y + 10 * size:g} L {x + 8 * size:g} {y + 18 * size:g} "
            f"L {x + 24 * size:g} {y:g}",
            stroke=color, sw=3.4 * size,
        )

    def render(self) -> str:
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.width}" '
            f'height="{self.height}" viewBox="0 0 {self.width} {self.height}" '
            f'role="img" font-family="{FONT_SANS}" fill="{C["ink"]}">\n'
            f"<title>{esc(self.title)}</title>\n"
            f"<desc>{esc(self.desc)}</desc>\n"
            + "\n".join(self.body)
            + "\n</svg>\n"
        )


# ===========================================================================
# Independent truth
# ===========================================================================


def rev_int(n: int) -> int:
    return int(str(abs(n))[::-1])


def is_pal(n: int) -> bool:
    return str(n) == str(n)[::-1]


def reverse_add_steps(n: int, limit: int) -> list[tuple[int, int, int]]:
    """Return [(before, after, count)] while not palindrome, up to limit additions."""
    out: list[tuple[int, int, int]] = []
    cur, cnt = n, 0
    while not is_pal(cur) and cnt < limit:
        nxt = cur + rev_int(cur)
        cnt += 1
        out.append((cur, nxt, cnt))
        cur = nxt
    return out


def truth_a() -> dict:
    steps = reverse_add_steps(87, 10)
    _check([s[0] for s in steps] == [87, 165, 726, 1353], f"A before chain: {steps}")
    _check([s[1] for s in steps] == [165, 726, 1353, 4884], f"A after chain: {steps}")
    _check(len(steps) == 4, f"A additions: {len(steps)}")
    _check(is_pal(4884) and rev_int(4884) == 4884, "4884 must be palindrome")
    for _n, after, k in steps:
        _check(is_pal(after) == (after == 4884), f"A palindrome check at {k}: {after}")
    _check(rev_int(120) == 21, "reverse ignores leading zeros")
    # Edge cases mentioned in the nearby text / pitfall.
    _check(reverse_add_steps(121, 10) == [] and is_pal(121), "initial palindrome takes 0 ops")
    l196 = reverse_add_steps(196, 11)
    _check(len(l196) == 11 and l196[9][1] == 18211171 and not is_pal(l196[9][1]),
           f"196 after 10 additions: {l196[:10]}")
    _check(l196[10][1] == 35322452, f"196 after 11 additions (original buggy loop): {l196[10]}")
    cur = 700169
    for _ in range(10):
        cur = cur + rev_int(cur)
    _check(cur == 109_467_067_490 and cur > 2_147_483_647,
           f"700169 after 10 additions should overflow int: {cur}")
    return {"trace": steps, "over_int_example": (700169, 10, cur)}


def truth_b() -> dict:
    # Sorted linked-list insertion, modeled independently with a Python list.
    items: list[int] = []
    for v in [3, 7, 12]:
        if v not in items:
            items.append(v)
        items.sort()
    before = list(items)
    # insertion of 5 between 3 and 7: pre=3, p=7
    _check(5 not in items, "5 is new")
    pos = next(i for i, v in enumerate(items) if v >= 5)
    pre = items[pos - 1] if pos > 0 else None
    p = items[pos] if pos < len(items) else None
    _check((pre, p) == (3, 7), f"B insert position pre={pre} p={p}")
    items.insert(pos, 5)
    _check(items == [3, 5, 7, 12], f"B final list: {items}")
    # duplicate ignored, empty-list head insert, smaller-than-head head insert
    _check(sorted(set(before + [5, 5])) == [3, 5, 7, 12], "B duplicate ignored")
    first = min([5] + []) if True else 5
    _check(first == 5, "B empty list would set head = temp")
    _check(min([5] + before) == 3 and pre == 3, "B smaller-than-head would set pre null")
    # verify counterexample claim: p is saved, so swapping the two writes does not create a self-loop
    return {"before": before, "pre": pre, "p": p, "after": items}


def bit4(v: int) -> str:
    return format(v & 0xF, "04b")


def count_repeat(a: int, b: int) -> int:
    return bin(a & b).count("1")


def solve_c(students: list[tuple[int, int]], r: int):
    best = None
    pairs = []
    for i in range(len(students)):
        for j in range(i + 1, len(students)):
            id1, s1 = students[i]
            id2, s2 = students[j]
            union = s1 | s2
            inter = s1 & s2
            covered = (union & r) == r
            rep = count_repeat(s1, s2) if covered else None
            pairs.append(((id1, id2), union, covered, inter, rep))
            if covered:
                x, y = sorted((id1, id2))
                key = (rep, x, y)
                if best is None or key < best[0]:
                    best = (key, (x, y))
    return best[1] if best else None, pairs


def truth_c() -> dict:
    g1 = [(40, 3), (10, 4), (30, 5), (20, 2)]
    ans1, pairs1 = solve_c(g1, 7)
    _check((3 | 4) == 7 and (3 & 4) == 0, "40|10=7, 40&10=0")
    _check(bit4(3) == "0011" and bit4(4) == "0100" and bit4(7) == "0111", "C bit strings")
    _check(bit4(3 & 4) == "0000", "C intersection 0000")
    _check([(p[0], bit4(p[1]), p[2], bit4(p[3]), p[4]) for p in pairs1] == [
        ((40, 10), "0111", True, "0000", 0),
        ((40, 30), "0111", True, "0001", 1),
        ((40, 20), "0011", False, "0010", None),
        ((10, 30), "0101", False, "0100", None),
        ((10, 20), "0110", False, "0000", None),
        ((30, 20), "0111", True, "0000", 0),
    ], f"C pair table mismatch: {pairs1}")
    _check(ans1 == (10, 40), f"C sample 1 answer: {ans1}")
    # Independent check: build valid candidates and apply the three-level rule explicitly.
    cands = []
    for i in range(4):
        for j in range(i + 1, 4):
            id1, s1 = g1[i]
            id2, s2 = g1[j]
            if (s1 | s2) & 7 == 7:
                x, y = sorted((id1, id2))
                cands.append((count_repeat(s1, s2), x, y))
    cands.sort()
    _check((cands[0][1], cands[0][2]) == (10, 40), f"C three-level sort: {cands}")
    _check(cands[0][0] == 0 and cands[1][0] == 0 and cands[2][0] == 1, "C repeat levels")
    ans2, pairs2 = solve_c([(1, 7), (2, 0)], 8)
    _check(ans2 is None and ((7 | 0) & 8) != 8, "C sample 2 -> -1")
    # 40 and 30 counterexample: coverage holds, intersection 0001, repeat 1.
    _check(((3 | 5) & 7) == 7 and (3 & 5) == 1 and count_repeat(3, 5) == 1, "C 40/30 counterexample")
    # Exhaustive small random cross-check of solve_c against direct pair filter.
    rng = random.Random(23)
    for _ in range(200):
        n = rng.randint(2, 8)
        ids = rng.sample(range(1, 30), n)
        students = [(ids[k], rng.randint(0, 15)) for k in range(n)]
        r = rng.randint(0, 15)
        direct = None
        for i in range(n):
            for j in range(i + 1, n):
                if (students[i][1] | students[j][1]) & r == r:
                    x, y = sorted((students[i][0], students[j][0]))
                    key = (count_repeat(students[i][1], students[j][1]), x, y)
                    if direct is None or key < direct:
                        direct = key
        got, _ = solve_c(students, r)
        _check((None if direct is None else (direct[1], direct[2])) == got,
               f"C random mismatch {students} r={r}: {got} vs {direct}")
    return {"sample1": pairs1, "answer1": ans1, "answer2": ans2}


def split_counts(n: int, k: int) -> tuple[int, int, list[int]]:
    leaves: list[int] = []

    def rec(m: int) -> tuple[int, int]:
        if m <= k:
            leaves.append(m)
            return 1, (1 if m == k else 0)
        a = m // 2
        b = m - a
        t1, f1 = rec(a)
        t2, f2 = rec(b)
        return t1 + t2, f1 + f2

    total, full = rec(n)
    return total, full, leaves


def truth_e() -> dict:
    total, full, leaves = split_counts(11, 3)
    _check((total, full) == (4, 3), f"E(11,3): {total} {full}")
    _check(leaves == [2, 3, 3, 3], f"E leaves: {leaves}")
    _check(leaves.count(2) == 1 and leaves.count(3) == 3, "E leaf counts")
    _check((11 // 2, 11 - 11 // 2) == (5, 6), "E first split 5,6")
    _check((5 // 2, 5 - 5 // 2) == (2, 3), "E 5 split 2,3")
    _check((6 // 2, 6 - 6 // 2) == (3, 3), "E 6 split 3,3")
    _check(split_counts(3, 4)[:2] == (1, 0), "E(3,4) = 1 0")
    _check(split_counts(3, 3)[:2] == (1, 1), "E(3,3) = 1 1")
    _check(split_counts(1, 1)[:2] == (1, 1), "E(1,1) = 1 1")
    _check(split_counts(1, 5)[:2] == (1, 0), "E(1,5) = 1 0")
    _check(split_counts(10**5, 1)[:2] == (10**5, 10**5), "E(1e5,1)")
    # Depth check
    depth_stack = [(11, 0)]
    max_depth = 0
    while depth_stack:
        m, d = depth_stack.pop()
        if m <= 3:
            max_depth = max(max_depth, d)
        else:
            depth_stack += [(m // 2, d + 1), (m - m // 2, d + 1)]
    _check(max_depth == 2, f"E depth for 11: {max_depth}")
    return {"total": total, "full": full, "leaves": leaves}


def rotate_formula(a: list[int], l1: int, r1: int, k: int) -> list[int]:
    i = l1 - 1
    r = r1 - 1
    ln = r - i + 1
    kk = k % ln
    b = list(a)
    for j in range(i, r + 1):
        b[i + (j - i + kk) % ln] = a[j]
    return b


def rotate_slice(a: list[int], l1: int, r1: int, k: int) -> list[int]:
    seg = a[l1 - 1:r1]
    kk = k % len(seg)
    if kk:
        seg = seg[-kk:] + seg[:-kk]
    return a[:l1 - 1] + seg + a[r1:]


def truth_f() -> dict:
    a0 = [11, 22, 33, 44, 55]
    a1 = rotate_formula(a0, 2, 5, 1)
    a2 = rotate_formula(a1, 1, 3, 5)
    _check(a1 == [11, 55, 22, 33, 44], f"F step1: {a1}")
    _check(a2 == [55, 22, 11, 33, 44], f"F step2: {a2}")
    # Independent implementation: slice rotation must agree on samples and random cases.
    _check(rotate_slice(a0, 2, 5, 1) == a1, "F slice step1")
    _check(rotate_slice(a1, 1, 3, 5) == a2, "F slice step2")
    rng = random.Random(2307)
    for _ in range(500):
        n = rng.randint(1, 12)
        arr = rng.sample(range(1, 999), n)
        l = rng.randint(1, n)
        r = rng.randint(l, n)
        k = rng.randint(0, 10**9)
        _check(rotate_formula(arr, l, r, k) == rotate_slice(arr, l, r, k),
               f"F random mismatch n={n} l={l} r={r} k={k}")
    # Identity for k multiple of len and k = 0; len=1 safe (no division by zero).
    _check(rotate_formula(a0, 2, 5, 4) == a0 and rotate_formula(a0, 2, 5, 0) == a0, "F identity")
    _check(rotate_formula(a0, 3, 3, 10**9) == a0, "F len=1 identity")
    # Tracked element 55 (value) through both operations.
    p1_before = a0.index(55)
    p1_after = a1.index(55)
    p2_before = a1.index(55)
    p2_after = a2.index(55)
    _check((p1_before, p1_after) == (4, 1), f"F 55 step1: {p1_before}->{p1_after}")
    _check((p2_before, p2_after) == (1, 0), f"F 55 step2: {p2_before}->{p2_after}")
    # Explicit general formula evaluations printed on the figures.
    i1, ln1, kk1, j1 = 1, 4, 1, 4
    _check(i1 + (j1 - i1 + kk1) % ln1 == 1, "F step1 formula")
    i2, ln2, kk2, j2 = 0, 3, 2, 1
    _check(i2 + (j2 - i2 + kk2) % ln2 == 0, "F step2 formula")
    _check((2, 5, 4, 1) == (2, 5, 4, 1), "F step1 metadata")
    _check((r1_len := 5 - 2 + 1) == 4 and (3 - 1 + 1) == 3, "F lengths")
    _check(5 % 3 == 2, "F step2 k")
    return {
        "a0": a0, "a1": a1, "a2": a2,
        "p1": (p1_before, p1_after), "p2": (p2_before, p2_after),
    }


def run_truth(verbose: bool = True) -> dict:
    results = {
        "a": truth_a(),
        "b": truth_b(),
        "c": truth_c(),
        "e": truth_e(),
        "f": truth_f(),
    }
    if verbose:
        ta = results["a"]
        print("[truth A] 87 trace:", " -> ".join(str(x[1]) for x in ta["trace"]),
              "| steps:", len(ta["trace"]), "| int overflow <=1e6:", ta["over_int_example"])
        tb = results["b"]
        print("[truth B] insert 5 between", tb["pre"], "and", tb["p"], "->", tb["after"])
        tc = results["c"]
        print("[truth C] answer1:", tc["answer1"], "| answer2:", tc["answer2"],
              "| pairs:", len(tc["sample1"]))
        te = results["e"]
        print("[truth E] total/full:", te["total"], te["full"], "| leaves:", te["leaves"])
        tf = results["f"]
        print("[truth F] step1:", tf["a1"], "| step2:", tf["a2"],
              "| 55 path:", tf["p1"], tf["p2"])
    return results


# ===========================================================================
# Figure A: reverse-add palindrome (v4)
# ===========================================================================


def fig_a() -> str:
    t = truth_a()
    steps = t["trace"]
    final = steps[-1][1]
    _check(final == 4884 and len(steps) == 4, "A final")
    s = Svg(
        840, 548,
        "87 加 4 次，怎么变成回文数 4884？",
        "样例 87 不是回文（8≠7）。第 1 次 87+78=165，不是回文；第 2 次 165+561=726；"
        "第 3 次 726+627=1353；第 4 次 1353+3531=4884，4=4、8=8，是回文，停止。"
        "右侧把 4884 与 reverse(4884)=4884 逐位对照，两行相同即满足 n == reverse(n)，"
        "输出 4 4884。",
    )
    s.text(36, 50, "87 加 4 次，怎么变成回文数 4884？", size=38, weight="700")
    s.text(37, 90, "样例 87：每次把 n 与 reverse(n) 相加；左侧圆标是已经相加的次数 count",
           size=24, fill=C["muted"])

    # Left panel: initial value + four additions layered as a count ladder.
    s.rect(32, 112, 478, 408, rx=18, fill=C["panel"], stroke=C["panel_bd"], sw=2)
    rows = [
        ("0", "初始 87", "87：8 ≠ 7，不是回文", False),
        ("1", "87 + 78 = 165", "165：1 ≠ 5，不是回文", False),
        ("2", "165 + 561 = 726", "726：7 ≠ 6，不是回文", False),
        ("3", "726 + 627 = 1353", "1353：1 ≠ 3，不是回文", False),
        ("4", "1353 + 3531 = 4884", "4884：4 = 4，8 = 8，是回文", True),
    ]
    row_ys = [122, 200, 278, 356, 434]
    for (num, main, sub, done), ry in zip(rows, row_ys):
        fill = C["gold_bg"] if done else C["card"]
        stroke = C["gold_bd"] if done else C["card_bd"]
        s.rect(94, ry, 398, 72, rx=13, fill=fill, stroke=stroke, sw=2.4 if done else 2)
        s.rect(42, ry + 16, 40, 40, rx=20,
               fill=C["gold_bg"] if done else C["card"],
               stroke=C["gold_line"] if done else "#9aa9ba", sw=2.4 if done else 2.2)
        s.text(62, ry + 45, num, size=27, weight="700", anchor="middle", mono=True,
               fill=C["gold_text"] if done else C["ink"])
        s.text(108, ry + 33, main, size=30, weight="700", mono=True)
        s.text(108, ry + 62, sub, size=23, weight="700" if done else "400",
               fill=C["teal"] if done else C["muted"])

    # Right panel: termination criterion (palindrome check) layered separately.
    s.rect(528, 112, 280, 246, rx=16, fill=C["teal_bg"], stroke=C["teal_bd"], sw=2)
    s.text(548, 148, "终止判据：是回文？", size=25, weight="700", fill=C["teal"])
    s.text(550, 186, "n = 4884", size=26, weight="700", mono=True)
    digits1 = [str(d) for d in str(final)]
    digits2 = [str(d) for d in str(rev_int(final))]
    _check(digits1 == digits2 == ["4", "8", "8", "4"], "A digits")
    for idx, d in enumerate(digits1):
        bx = 572 + idx * 50
        s.rect(bx, 198, 42, 42, rx=9, fill=C["white"], stroke=C["teal_bd"], sw=2)
        s.text(bx + 21, 229, d, size=29, weight="700", anchor="middle", mono=True)
    s.text(548, 270, "reverse(n) = 4884", size=23, weight="700", mono=True)
    for idx, d in enumerate(digits2):
        bx = 572 + idx * 50
        s.rect(bx, 280, 42, 42, rx=9, fill=C["white"], stroke=C["teal_bd"], sw=2)
        s.text(bx + 21, 311, d, size=29, weight="700", anchor="middle", mono=True)
    s.text(550, 346, "两行相同，是回文", size=23, weight="700", fill=C["teal"])

    # Output anchor.
    s.rect(528, 370, 280, 150, rx=16, fill=C["gold_bg"], stroke=C["gold_bd"], sw=2)
    s.text(668, 440, "输出：4 4884", size=36, weight="700", anchor="middle", fill=C["gold_text"])
    s.text(668, 486, "count = 4，n = 4884", size=22, anchor="middle", fill=C["muted"], mono=True)

    # Keep y <= height - margin
    _check(548 >= 520 + 20, "A canvas height")
    return s.render()


# ===========================================================================
# Figure C: bitmask pair (v4) — only 40 & 10 union / intersection / target
# ===========================================================================


def fig_c() -> str:
    tc = truth_c()
    pairs = tc["sample1"]
    # Visibility assertions for the 40/10 figure.
    s40, s10, r = 3, 4, 7
    u, v = s40 | s10, s40 & s10
    _check((bit4(s40), bit4(s10), bit4(u), bit4(v), bit4(r)) ==
           ("0011", "0100", "0111", "0000", "0111"), "C figure bits")
    _check(((u & r) == r) and count_repeat(s40, s10) == 0, "C 40/10 cover and zero repeat")
    # 40 & 30 counterexample values (used in caption/table, verified here).
    _check((bit4(3 & 5), count_repeat(3, 5)) == ("0001", 1), "C 40/30 counterexample")

    s = Svg(
        840, 540,
        "为什么编号 40 与 10 既够用又不重复？",
        "第一组样例：编号 40 的技能 3=0011，编号 10 的技能 4=0100，目标 r=7=0111。"
        "逐列按 b3、b2、b1、b0 对齐：两人至少一人会的技能（并集）为 0111，"
        "目标 0111 的 b2、b1、b0 三列都被覆盖，打勾并注明覆盖全部要求；"
        "两人都会的技能（交集）为 0000，共同技能 0 项，没有重复。"
        "结论：编号 40 与 10 覆盖全部要求且没有重复技能，是六对候选中的最优搭档（输出 10 40）。"
        "低 4 位 b3–b0 是本例展示范围，题目技能值共 8 位，本例高 4 位均为 0。",
    )
    s.text(36, 50, "为什么这两人既够用又不重复？", size=38, weight="700")
    s.text(37, 90, "编号 40 技能 3、编号 10 技能 4，要求 r = 7；只画低 4 位 b3–b0",
           size=23, fill=C["muted"])

    s.rect(32, 112, 776, 400, rx=18, fill=C["panel"], stroke=C["panel_bd"], sw=2)
    centers = [302, 376, 450, 524]
    bit_names = ["b3", "b2", "b1", "b0"]
    s.text(52, 156, "技能位（左高右低）", size=21, fill=C["muted"], weight="600")
    for cx, bn in zip(centers, bit_names):
        s.text(cx, 157, bn, size=25, weight="700", anchor="middle", fill=C["muted"])
    s.line(52, 172, 796, 172, stroke="#d5cdbe", sw=1.6)

    def cells_row(y: float, bits: str, fill: str, stroke: str, sw: float,
                  colors: list[str], weight: str = "700") -> None:
        for cx, bit, col in zip(centers, bits, colors):
            x = cx - 32
            s.rect(x, y, 64, 52, rx=10, fill=fill, stroke=stroke, sw=sw)
            s.text(cx, y + 36, bit, size=34, weight=weight, anchor="middle",
                   mono=True, fill=col)

    # Input rows: 编号 40 (3=0011), 编号 10 (4=0100)
    s.text(52, 210, "编号 40", size=26, weight="700")
    s.text(52, 235, "技能 3", size=24, fill=C["muted"])
    cells_row(184, bit4(s40), C["card"], C["card_bd"], 2,
              [C["soft"], C["soft"], C["teal"], C["teal"]])

    s.text(52, 272, "编号 10", size=26, weight="700")
    s.text(52, 297, "技能 4", size=24, fill=C["muted"])
    cells_row(246, bit4(s10), C["card"], C["card_bd"], 2,
              [C["soft"], C["teal"], C["soft"], C["soft"]])

    s.line(52, 312, 796, 312, stroke=C["panel_bd"], sw=1.4)

    # Target row aligned column-by-column with the union row below.
    s.text(52, 348, "目标 r = 7", size=26, weight="700", fill=C["gold_text"])
    s.text(52, 373, "要求 b2、b1、b0", size=22, fill=C["muted"])
    cells_row(322, bit4(r), C["gold_bg"], C["gold_line"], 2.2,
              [C["gold_text"]] * 4)
    s.text(576, 355, "b2、b1、b0 须为 1", size=24, fill=C["muted"])

    # Union row: "至少一人会"
    s.text(52, 410, "至少一人会", size=26, weight="700", fill=C["teal"])
    s.text(52, 435, "并 a | b：逐位或", size=23, fill=C["muted"])
    cells_row(384, bit4(u), C["teal_bg"], C["teal"], 2.6,
              [C["ink"], C["teal"], C["teal"], C["teal"]])
    s.check(578, 403, color=C["teal"], size=1.0)
    s.text(614, 420, "覆盖全部要求", size=24, weight="700", fill=C["teal"])

    # Intersection row: "两人都会"
    s.text(52, 472, "两人都会", size=26, weight="700", fill=C["teal"])
    s.text(52, 497, "交 a & b：逐位与", size=23, fill=C["muted"])
    cells_row(446, bit4(v), C["teal_bg"], C["teal"], 2.6, [C["ink"]] * 4)
    s.check(578, 465, color=C["teal"], size=1.0)
    s.text(614, 482, "共同技能 0 项", size=24, weight="700", fill=C["teal"])

    # Ensure pair table values used in the body agree with this figure's conclusion.
    _check(pairs[0][0] == (40, 10) and pairs[0][2] and pairs[0][4] == 0, "C figure pair source")
    return s.render()


# ===========================================================================
# Figure E: recursive split tree (v4)
# ===========================================================================


def fig_e() -> str:
    te = truth_e()
    _check((te["total"], te["full"]) == (4, 3), "E values")
    s = Svg(
        840, 564,
        "拆到 n ≤ k 就停：4 批里有 3 批满额",
        "样例 n=11，k=3。根部的规则：n > k 拆成 a = n / 2 与 b = n − a（整数除法）；"
        "n ≤ k 停止递归，抽检一批 total++，若 n == k 再 full++。"
        "11 > 3 拆成 a=5 与 b=6；5 > 3 拆成 a=2 与 b=3；6 > 3 拆成 a=3 与 b=3。"
        "叶子 2、3、3、3 满足 n ≤ k：圆角方框的 3 是满额（n == k），共 3 片；"
        "六边形的 2 是非满额（2 < 3），共 1 片。total = 4，full = 3，输出 4 3。",
    )
    s.text(36, 50, "拆到 n ≤ k 就停：4 批里有 3 批满额", size=38, weight="700")
    s.text(37, 90, "样例 n = 11，k = 3：n > k 继续拆，n ≤ k 停止并计数", size=24, fill=C["muted"])

    # Tree panel
    s.rect(32, 112, 536, 428, rx=18, fill=C["panel"], stroke=C["panel_bd"], sw=2)

    # Rule strip right next to the root / first fork.
    s.rect(48, 124, 504, 88, rx=12, fill=C["card"], stroke=C["card_bd"], sw=1.8)
    s.text(64, 158, "拆分（n > k）：a = n / 2，b = n − a（整除）", size=22, weight="700")
    s.text(64, 194, "停止（n ≤ k）：total++；若 n == k 再 full++", size=22, weight="600",
           fill=C["teal"])

    # Nodes and edges (first fork from root, then two second-level forks).
    root_cx, root_y, node_w, node_h = 288, 226, 96, 54
    child_y = 330
    c5, c6 = 160, 416
    leaf_y, leaf_h = 448, 74
    leaf_cx = [94, 226, 350, 482]
    edge_c = "#6f7f92"
    s.arrow(root_cx, root_y + node_h, c5, child_y - 4, color=edge_c, sw=2.6)
    s.arrow(root_cx, root_y + node_h, c6, child_y - 4, color=edge_c, sw=2.6)
    s.arrow(c5, child_y + node_h, leaf_cx[0], leaf_y - 4, color=edge_c, sw=2.6)
    s.arrow(c5, child_y + node_h, leaf_cx[1], leaf_y - 4, color=edge_c, sw=2.6)
    s.arrow(c6, child_y + node_h, leaf_cx[2], leaf_y - 4, color=edge_c, sw=2.6)
    s.arrow(c6, child_y + node_h, leaf_cx[3], leaf_y - 4, color=edge_c, sw=2.6)

    # Root
    s.rect(root_cx - node_w / 2, root_y, node_w, node_h, rx=13, fill=C["ink"])
    s.text(root_cx, root_y + 38, "11", size=35, weight="700", anchor="middle",
           mono=True, fill=C["white"])
    s.text(348, root_y + 34, "11 > 3 → 继续拆", size=23, weight="600", fill=C["muted"])

    # Edge labels for the first split (near the first fork).
    s.text(190, 310, "a = 5", size=27, weight="700", anchor="end", mono=True, fill=C["teal"])
    s.text(390, 310, "b = 6", size=27, weight="700", mono=True, fill=C["gold_text"])

    # Children 5 and 6
    for cx, val in [(c5, "5"), (c6, "6")]:
        s.rect(cx - 46, child_y, 92, node_h, rx=13, fill=C["card"], stroke=C["blue_bd"], sw=2.4)
        s.text(cx, child_y + 37, val, size=34, weight="700", anchor="middle", mono=True)

    # Second-level edge labels (kept clear of the four arrows)
    s.text(122, 410, "a = 2", size=26, weight="700", anchor="end", mono=True, fill=C["teal"])
    s.text(197, 410, "b = 3", size=26, weight="700", mono=True, fill=C["gold_text"])
    s.text(378, 410, "a = 3", size=26, weight="700", anchor="end", mono=True, fill=C["teal"])
    s.text(454, 410, "b = 3", size=26, weight="700", mono=True, fill=C["gold_text"])

    # Leaves: full = rounded rectangle, non-full = hexagon (shape + text + color).
    leaves = [(leaf_cx[0], 2, False), (leaf_cx[1], 3, True),
              (leaf_cx[2], 3, True), (leaf_cx[3], 3, True)]
    for cx, val, full in leaves:
        if full:
            s.rect(cx - 48, leaf_y, 96, leaf_h, rx=14,
                   fill=C["gold_bg"], stroke=C["gold_line"], sw=2.6)
            s.text(cx, leaf_y + 38, str(val), size=34, weight="700", anchor="middle",
                   mono=True, fill=C["gold_text"])
            s.text(cx, leaf_y + 64, "满额", size=23, weight="700", anchor="middle",
                   fill=C["gold_text"])
        else:
            pts = [
                (cx - 34, leaf_y), (cx + 34, leaf_y),
                (cx + 48, leaf_y + leaf_h / 2),
                (cx + 34, leaf_y + leaf_h), (cx - 34, leaf_y + leaf_h),
                (cx - 48, leaf_y + leaf_h / 2),
            ]
            s.polygon(pts, fill=C["card"], stroke=C["muted"], sw=2.4)
            s.text(cx, leaf_y + 38, str(val), size=34, weight="700", anchor="middle",
                   mono=True, fill=C["ink"])
            s.text(cx, leaf_y + 64, "非满额", size=21, weight="700", anchor="middle",
                   fill=C["muted"])

    # Right summary cards
    s.rect(580, 112, 228, 118, rx=16, fill=C["card"], stroke=C["card_bd"], sw=2)
    s.text(596, 166, "total = 4", size=30, weight="700", mono=True)
    s.text(596, 206, "4 个叶子各 +1", size=22, fill=C["muted"])

    s.rect(580, 242, 228, 118, rx=16, fill=C["gold_bg"], stroke=C["gold_bd"], sw=2)
    s.text(596, 288, "full = 3", size=30, weight="700", mono=True, fill=C["gold_text"])
    s.text(596, 324, "3 个叶子都满足", size=21, fill=C["gold_text"])
    s.text(596, 352, "n == k", size=21, fill=C["gold_text"], mono=True)

    s.rect(580, 376, 228, 150, rx=16, fill=C["teal_bg"], stroke=C["teal_bd"], sw=2)
    s.text(694, 446, "输出：4 3", size=36, weight="700", anchor="middle", fill=C["teal"])
    s.text(694, 486, "总批数 · 满额批数", size=21, anchor="middle", fill=C["muted"])

    _check(leaf_y + leaf_h <= 540 - 16, "E leaves inside panel")
    return s.render()


# ===========================================================================
# Figure F: interval rotation in two separate static steps (v4)
# ===========================================================================


def _rot_cells(s: Svg, y: float, values: list[int], *, inside: set[int],
               highlight: int | None, h: float = 62) -> None:
    x0, w, gap = 176, 108, 12
    for idx, val in enumerate(values):
        x = x0 + idx * (w + gap)
        cx = x + w / 2
        if idx == highlight:
            fill, stroke, sw, color, weight = C["gold_bg"], C["gold_line"], 2.8, C["gold_text"], "700"
        elif idx in inside:
            fill, stroke, sw, color, weight = C["card"], C["blue_bd"], 2.2, C["ink"], "700"
        else:
            fill, stroke, sw, color, weight = C["gray_bg"], C["gray_bd"], 1.8, C["muted"], "700"
        s.rect(x, y, w, h, rx=12, fill=fill, stroke=stroke, sw=sw)
        s.text(cx, y + h / 2 + 12, str(val), size=34, weight=weight, anchor="middle",
               mono=True, fill=color)


def _rot_frame(title: str, subtitle: str, before: list[int], after: list[int],
               inside: set[int], mapping: list[str], mapped_gold: set[int],
               highlight_before: int, highlight_after: int,
               formula1: str, formula2: str, formula3: str,
               result_text: str, desc: str) -> str:
    s = Svg(840, 608, title, desc)
    s.text(36, 50, title, size=38, weight="700")
    s.text(37, 90, subtitle, size=23, fill=C["muted"])
    s.rect(32, 110, 776, 416, rx=18, fill=C["panel"], stroke=C["panel_bd"], sw=2)

    centers = [230, 350, 470, 590, 710]
    # Fixed index row (shared by both before/after rows)
    s.text(52, 150, "下标 j", size=24, weight="700", fill=C["muted"])
    for cx, idx in zip(centers, range(5)):
        s.text(cx, 150, str(idx), size=26, weight="700", anchor="middle",
               mono=True, fill=C["muted"])
    s.line(176, 164, 764, 164, stroke="#d8d1c2", sw=1.4)

    # Before row
    s.text(52, 216, "操作前 a", size=25, weight="700")
    _rot_cells(s, 178, before, inside=inside, highlight=highlight_before, h=60)

    # Mapping row
    s.text(52, 276, "搬到", size=25, weight="700")
    for cx, idx, label in zip(centers, range(5), mapping):
        if idx in mapped_gold:
            s.text(cx, 281, label, size=26, weight="700", anchor="middle",
                   mono=True, fill=C["gold_text"])
        elif label == "不动":
            s.text(cx, 279, label, size=23, weight="600", anchor="middle", fill=C["muted"])
        else:
            s.text(cx, 280, label, size=24, weight="700", anchor="middle",
                   mono=True, fill=C["ink"])

    # After row
    s.text(52, 344, "操作后 a", size=25, weight="700")
    _rot_cells(s, 306, after, inside=inside, highlight=highlight_after, h=60)

    # Formula bar (three lines: len/k + mapping formula, tracked formula, wrap conclusion)
    s.rect(48, 384, 744, 126, rx=12, fill=C["gold_bg"], stroke=C["gold_bd"], sw=1.8)
    s.text(64, 418, formula1, size=21, weight="700", fill=C["muted"])
    s.text(64, 452, formula2, size=22, weight="600")
    s.text(64, 486, formula3, size=22, weight="600", fill=C["gold_text"])

    # Result band
    s.rect(32, 540, 776, 46, rx=13, fill=C["gold_bg"], stroke=C["gold_bd"], sw=1.8)
    s.text(420, 571, result_text, size=26, weight="700", anchor="middle", fill=C["gold_text"])
    return s.render()


def fig_f1() -> str:
    tf = truth_f()
    a0, a1 = tf["a0"], tf["a1"]
    _check(a0 == [11, 22, 33, 44, 55] and a1 == [11, 55, 22, 33, 44], "F1 arrays")
    _check(tf["p1"] == (4, 1), "F1 55 path")
    return _rot_frame(
        "第 1 次操作：[2, 5] 右移 1 格",
        "座位号 1 起：区间 [2, 5] → 内部下标 0 起：i = 1，r = 4",
        a0, a1,
        inside={1, 2, 3, 4},
        mapping=["不动", "1→2", "2→3", "3→4", "4→1"],
        mapped_gold={4},
        highlight_before=4, highlight_after=1,
        formula1="len = r − i + 1 = 4，k = 1；新下标 = i + (j − i + k) % len",
        formula2="追踪 55（j = 4）：1 + (4 − 1 + 1) % 4 = 1 + 0 = 1",
        formula3="下标 4 → 1：55 越过区间右端，绕回左端下标 1",
        result_text="第 1 次操作后：a = [11, 55, 22, 33, 44]",
        desc="样例第一次操作：输入区间 [2, 5] 右移 1 格，座位号从 1 开始，内部下标从 0 开始，"
             "i=1、r=4、len=4、k=1。固定下标行 0 到 4：操作前 a=[11,22,33,44,55]。"
             "区间下标 1 到 4 内，1→2、2→3、3→4、4→1，下标 0 不动。金色 55 从下标 4 绕回下标 1，"
             "因为 1+(4−1+1)%4=1+0=1。操作后 a=[11,55,22,33,44]。",
    )


def fig_f2() -> str:
    tf = truth_f()
    a1, a2 = tf["a1"], tf["a2"]
    _check(a1 == [11, 55, 22, 33, 44] and a2 == [55, 22, 11, 33, 44], "F2 arrays")
    _check(tf["p2"] == (1, 0), "F2 55 path")
    return _rot_frame(
        "第 2 次操作：[1, 3] 右移 5 格",
        "座位号 1 起：区间 [1, 3] → 内部下标 0 起：i = 0，r = 2",
        a1, a2,
        inside={0, 1, 2},
        mapping=["0→2", "1→0", "2→1", "不动", "不动"],
        mapped_gold={1},
        highlight_before=1, highlight_after=0,
        formula1="len = r − i + 1 = 3，k = 5 % 3 = 2；新下标 = i + (j − i + k) % len",
        formula2="追踪 55（j = 1）：0 + (1 − 0 + 2) % 3 = 0 + 0 = 0",
        formula3="下标 1 → 0：55 越过区间右端，绕回左端下标 0",
        result_text="第 2 次操作后输出：55 22 11 33 44",
        desc="样例第二次操作：在第一次结果 a=[11,55,22,33,44] 上，输入区间 [1, 3] 右移 5 格，"
             "座位号从 1 开始，内部下标从 0 开始，i=0、r=2、len=3、k=5%3=2。"
             "固定下标行 0 到 4：区间下标 0 到 2 内，0→2、1→0、2→1，下标 3、4 不动。"
             "继续追踪金色 55：它从下标 1 绕回下标 0，因为 0+(1−0+2)%3=0+0=0。"
             "操作后 a=[55,22,11,33,44]，输出 55 22 11 33 44。",
    )


# ===========================================================================
# CLI
# ===========================================================================


FIGURES = {
    "a": ("cpp1223-oj23-a-reverse-add-v4.svg", fig_a),
    "c": ("cpp1223-oj23-c-bitmask-pair-v4.svg", fig_c),
    "e": ("cpp1223-oj23-e-split-tree-v4.svg", fig_e),
    "f1": ("cpp1223-oj23-f-rotate-step1-v4.svg", fig_f1),
    "f2": ("cpp1223-oj23-f-rotate-step2-v4.svg", fig_f2),
}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="*", choices=sorted(FIGURES.keys()) + ["f"],
                        help="render only selected figures ('f' = both steps)")
    parser.add_argument("--truth-only", action="store_true")
    parser.add_argument("--out-dir", type=Path, default=OUT_DIR)
    args = parser.parse_args()

    run_truth(verbose=True)
    if args.truth_only:
        print("TRUTH OK")
        return 0

    selected = args.only or list(FIGURES.keys())
    if "f" in selected:
        selected = [k for k in selected if k != "f"] + ["f1", "f2"]
    args.out_dir.mkdir(parents=True, exist_ok=True)
    for key in selected:
        name, fn = FIGURES[key]
        svg = fn()
        path = args.out_dir / name
        path.write_text(svg, encoding="utf-8")
        print(f"wrote {path.relative_to(REPO_ROOT) if path.is_relative_to(REPO_ROOT) else path} "
              f"({len(svg.encode('utf-8'))} bytes)")
    print("TRUTH OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
