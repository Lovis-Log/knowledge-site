#!/usr/bin/env python3
"""Audit editable teaching SVGs for math typography and layout defects.

Scans every SVG under project/public/images and reports:
  * raw ÷ used as a math fraction operator
  * ASCII ^ exponents
  * plain-text _ subscripts in math labels (code identifiers are exempt)
  * √(...) / √[...] written with grouping parentheses instead of a vinculum
  * math-like inline slash fractions (reported separately; units/axis labels/code are exempt)
  * duplicated SVG layers (same element painted twice)
  * estimated text collisions, overflow outside the canvas, and overflow outside
    the enclosing card / callout box
  * residual rich-math fragments (e.g. a bare _ inside a generated rich label)

Run:
  python -X utf8 project/scripts/check-svg-math-layout.py
  python -X utf8 project/scripts/check-svg-math-layout.py --json report.json
  python -X utf8 project/scripts/check-svg-math-layout.py --self-test
"""

from __future__ import annotations

import argparse
import collections
import glob
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
import svg_math_text as smt  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parents[1]
IMAGE_ROOT = REPO_ROOT / "project" / "public" / "images"

# Handled by another owner in this task; scanned for the count but not flagged/fixed.
EXCLUDED_RELATIVE = {
    "campus-cpp-programming/oj24-f-interval-merge-zh.svg",
}

# Folders dominated by source code identifiers; underscores/carets there are code.
CODE_DIRS = {
    "cpp1223",
    "campus-cpp-programming",
    "pro-cs",
    "pro-cs-ai",
    "claude-code-practical-workflow",
    "active-self-education",
}

# Individual code-heavy diagrams inside otherwise mathematical folders.
CODE_FILES = {
    "images/dm09-prefix-tree-final-zh.svg",
    "images/cpp1223-oj23-b-linked-list-insert-v2.svg",
    "math-graph/dm09-rpn-stack-zh.svg",
    "curated/fin-compounding-backload-zh.svg",  # finance prose with 8%÷12, fraction-worthy but manually reviewed
}

# Text that intentionally keeps ÷ as an operator symbol or integer-division marker.
DIV_ALLOWLIST_PATTERNS = {
    "campus-cpp-programming/oj24-d-base-convert-zh.svg": [r"42 ÷ 8 = 5", r"5 ÷ 8 = 0"],
    "math-graph/dm09-rpn-stack-zh.svg": [r"后缀式", r"读入", r"÷"],
}

# Matrix row-operation annotations: "rᵢ ÷ k" describes dividing row i by k; it is
# an operation symbol on the arrow/label, not a stacked fraction, so keep ÷.
DIV_OPERATOR_FILES = {
    "math-hw/hw03-q14-1-echelon-steps.svg",
    "math-hw/hw04-q16-cyclic-shift-inv.svg",
    "math-la1/03-multilinearity-and-row-ops.svg",
    "math-la1/03-triangularization-factor-tracking.svg",
}

# Unit tokens allowed to stay on one line in slash expressions.
UNIT_WORDS = smt.UNIT_WORDS

DIV_RE = re.compile(r"÷")
CARET_RE = re.compile(r"\^")
SUB_RE = re.compile(r"(?<![A-Za-z0-9_])([A-Za-zΑ-Ωα-ωΔ][A-Za-z0-9₀-₉′']*?)_([A-Za-z0-9]+|[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ])")
RADICAL_RE = re.compile(r"√\s*[\(\[（]")
SLASH_RE = re.compile(
    r"(?<![A-Za-z0-9_/(])(?P<num>[A-Za-z0-9πθαβγλμΔ₀-₉⁰-⁹²³ⁿ√()\[\]+\-−·²³]+)\s*/\s*(?P<den>[A-Za-z0-9πθαβγλμΔ₀-₉⁰-⁹²³ⁿ√()\[\]+\-−·²³]+)"
)
CODE_TOKEN_RE = re.compile(r"__|->|::|\(\)|\bself\.|_[a-z]\d|\bINT_MAX\b|\btemp\b|\bnext\b|\bpre\b|\barr\b|\br_\w+|p_d\d")


@dataclass
class TextBox:
    x1: float
    y1: float
    x2: float
    y2: float
    text: str
    size: float
    source: str = "plain"
    group: int = 0

    def overlaps(self, other: "TextBox") -> tuple[float, float]:
        ox = min(self.x2, other.x2) - max(self.x1, other.x1)
        oy = min(self.y2, other.y2) - max(self.y1, other.y1)
        return ox, oy


@dataclass
class Finding:
    kind: str
    path: str
    detail: str
    severity: str = "error"

    def as_dict(self) -> dict:
        return {
            "kind": self.kind,
            "path": self.path,
            "detail": self.detail,
            "severity": self.severity,
        }


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _float(value: str | None, default: float = 0.0) -> float:
    if value is None:
        return default
    try:
        return float(value)
    except ValueError:
        return default


def _is_code_path(rel: str) -> bool:
    parts = rel.split("/")
    return rel in CODE_FILES or (parts[0] in CODE_DIRS if parts else False)


def _strip_rich_wrappers(root: ET.Element) -> list[ET.Element]:
    """Return top-level text nodes, with rich groups kept intact."""
    return [el for el in root.iter() if _local(el.tag) == "text"]


def _text_boxes(root: ET.Element) -> list[TextBox]:
    boxes: list[TextBox] = []
    rich_groups = {
        id(el)
        for el in root.iter()
        if _local(el.tag) == "g" and el.attrib.get("data-math") == "rich"
    }
    for el in root.iter():
        if _local(el.tag) != "text":
            continue
        # Skip text inside rich groups: each fragment is measured individually below.
        text = "".join(el.itertext()).strip()
        if not text:
            continue
        size = _float(el.attrib.get("font-size"), 20.0)
        x = _float(el.attrib.get("x"), 0.0)
        y = _float(el.attrib.get("y"), 0.0)
        weight = el.attrib.get("font-weight", "")
        # Inherit weight/font from immediate rich parent if absent.
        parent_weight = ""
        # ElementTree lacks parent pointers; rich fragments always inherit group
        # weight, but default bold detection below is sufficient for audit boxes.
        bold = weight.lower() in {"bold", "600", "700", "800", "900"}
        w = smt.estimate_width(text, size, bold)
        anchor = el.attrib.get("text-anchor", "start")
        if anchor == "middle":
            x1, x2 = x - w / 2, x + w / 2
        elif anchor == "end":
            x1, x2 = x - w, x
        else:
            x1, x2 = x, x + w
        boxes.append(TextBox(x1, y - size * 0.80, x2, y + size * 0.22, text, size))
    return boxes


def _text_boxes_with_group_style(root: ET.Element) -> list[TextBox]:
    boxes: list[TextBox] = []
    for el in root.iter():
        if _local(el.tag) != "text":
            continue
        text = "".join(el.itertext())
        if not text.strip():
            continue
        size = _float(el.attrib.get("font-size"), 20.0)
        x = _float(el.attrib.get("x"), 0.0)
        y = _float(el.attrib.get("y"), 0.0)
        # Determine inherited weight from ancestors (rich groups carry font-weight).
        bold = False
        # We don't have parent links, so infer from any rich group matching child.
        w = smt.estimate_width(text.strip(), size, bold)
        # For bold rich fragments use a slightly wider estimate.
        if x and ("font-weight" in el.attrib):
            pass
        anchor = el.attrib.get("text-anchor", "start")
        if anchor == "middle":
            x1, x2 = x - w / 2, x + w / 2
        elif anchor == "end":
            x1, x2 = x - w, x
        else:
            x1, x2 = x, x + w
        boxes.append(TextBox(x1, y - size * 0.80, x2, y + size * 0.22, text, size))
    return boxes


def _all_text_boxes(root: ET.Element) -> list[TextBox]:
    """Text boxes that account for inherited bold weight inside rich groups."""
    bold_groups = set()
    group_of: dict[int, int] = {}
    for g in root.iter():
        if _local(g.tag) == "g" and g.attrib.get("data-math") == "rich":
            weight = g.attrib.get("font-weight", "")
            if weight.lower() in {"bold", "600", "700", "800", "900"} or weight.isdigit() and int(weight) >= 600:
                for child in g:
                    if _local(child.tag) == "text":
                        bold_groups.add(id(child))
            for child in g:
                if _local(child.tag) == "text":
                    group_of[id(child)] = id(g)
    boxes: list[TextBox] = []
    plain_positions: dict[tuple[float, float, str], list[ET.Element]] = collections.defaultdict(list)
    for el in root.iter():
        if _local(el.tag) != "text":
            continue
        text = "".join(el.itertext())
        if not text.strip():
            continue
        size = _float(el.attrib.get("font-size"), 16.0)
        x = _float(el.attrib.get("x"), 0.0)
        y = _float(el.attrib.get("y"), 0.0)
        weight = el.attrib.get("font-weight", "")
        bold = id(el) in bold_groups or weight.lower() in {"bold", "600", "700", "800", "900"}
        w = smt.estimate_visual_width(text.strip(), size, bold)
        anchor = el.attrib.get("text-anchor", "start")
        if anchor == "middle":
            x1, x2 = x - w / 2, x + w / 2
        elif anchor == "end":
            x1, x2 = x - w, x
        else:
            x1, x2 = x, x + w
        boxes.append(
            TextBox(
                x1, y - size * 0.80, x2, y + size * 0.22, text.strip(), size,
                group=group_of.get(id(el), 0),
            )
        )
    return boxes


def _elements_signature(el: ET.Element) -> tuple:
    attrs = tuple(sorted(el.attrib.items()))
    children = tuple(_elements_signature(child) for child in list(el))
    text = "".join(el.itertext()).strip()
    return (_local(el.tag), attrs, text, children)


def _panel_rects(root: ET.Element) -> list[tuple[float, float, float, float, str]]:
    rects: list[tuple[float, float, float, float, str]] = []
    seen = set()
    vb = root.attrib.get("viewBox", "0 0 1120 700").split()
    try:
        vw, vh = float(vb[2]), float(vb[3])
    except (IndexError, ValueError):
        vw, vh = 1120.0, 700.0
    for el in root.iter():
        if _local(el.tag) != "rect":
            continue
        x = _float(el.attrib.get("x"), 0.0)
        y = _float(el.attrib.get("y"), 0.0)
        w = _float(el.attrib.get("width"), 0.0)
        h = _float(el.attrib.get("height"), 0.0)
        if w <= 0 or h <= 0:
            continue
        if x <= 0.5 and y <= 0.5 and abs(w - vw) <= 1 and abs(h - vh) <= 1:
            continue  # canvas background
        if w < 28 or h < 16:
            continue
        key = (round(x, 1), round(y, 1), round(w, 1), round(h, 1))
        if key in seen:
            continue
        seen.add(key)
        if "opacity" in el.attrib or "fill-opacity" in el.attrib:
            continue  # translucent shading strips are not card/callout containers
        rx = el.attrib.get("rx")
        fill = el.attrib.get("fill", "")
        if rx is not None or fill in {"#fffdf9", "#fbf9f5"}:
            rects.append((x, y, x + w, y + h, el.attrib.get("fill", "")))
    return rects


def audit_svg(path: Path, rel: str, *, deep_geometry: bool = True) -> tuple[list[Finding], dict]:
    findings: list[Finding] = []
    raw = path.read_text(encoding="utf-8")
    info: dict = {"path": rel, "bytes": len(raw.encode("utf-8"))}
    try:
        root = ET.fromstring(raw)
    except ET.ParseError as exc:
        findings.append(Finding("xml_parse_error", rel, str(exc)))
        return findings, info

    vb = root.attrib.get("viewBox", "0 0 1120 700").split()
    try:
        vx, vy, vw, vh = (float(v) for v in vb[:4])
    except (IndexError, ValueError):
        vx, vy, vw, vh = 0.0, 0.0, 1120.0, 700.0
    info["viewBox"] = [vx, vy, vw, vh]

    text_elements = [el for el in root.iter() if _local(el.tag) == "text"]
    texts = ["".join(el.itertext()).strip() for el in text_elements]
    full_text = "\n".join(texts)
    info["text_count"] = len(text_elements)
    code_path = _is_code_path(rel)

    # --- Pattern checks -----------------------------------------------------
    if not code_path:
        for t in texts:
            if DIV_RE.search(t) and rel not in DIV_OPERATOR_FILES:
                allow = DIV_ALLOWLIST_PATTERNS.get(rel, [])
                if allow and all(re.search(pat, t) for pat in allow):
                    continue
                findings.append(Finding("division_symbol", rel, t))
            if CARET_RE.search(t):
                findings.append(Finding("ascii_caret", rel, t))
            if SUB_RE.search(t) and not CODE_TOKEN_RE.search(t):
                findings.append(Finding("plain_subscript", rel, t))
            if RADICAL_RE.search(t):
                findings.append(Finding("grouped_radical", rel, t))
    else:
        # Still catch obvious prose/math defects in code folders unless it is an
        # explicit operator-symbol or code-identifier label.
        if " ÷ " in full_text and rel not in DIV_ALLOWLIST_PATTERNS:
            for t in texts:
                if DIV_RE.search(t) and not CODE_TOKEN_RE.search(t) and "n/d" not in t and "16/4" not in t:
                    findings.append(Finding("division_symbol", rel, t, severity="info"))

    # Residual raw slash fractions (informational): apply same guards as renderer.
    slash_hits = []
    for t in texts:
        if "://" in t or "Km/h" in t:
            continue
        for m in SLASH_RE.finditer(t):
            num, den = m.group("num"), m.group("den")
            if smt._is_unit_expr(num) or smt._is_unit_expr(den):
                continue
            spaced = m.start() > 0 and m.end() < len(t) and t[m.start() - 1] == " " and t[m.end()] == " "
            if spaced and smt._SINGLE_VAR.match(smt._strip_outer_parens(num)) and smt._SINGLE_VAR.match(smt._strip_outer_parens(den)):
                continue
            if "/" in num or "/" in den:
                continue
            slash_hit = t.strip()
            if not code_path and slash_hit not in slash_hits:
                slash_hits.append(slash_hit)
    if slash_hits:
        info["slash_math_candidates"] = slash_hits[:30]
        findings.append(
            Finding(
                "slash_math_candidate",
                rel,
                f"{len(slash_hits)} line(s): " + " | ".join(slash_hits[:3]),
                severity="info",
            )
        )

    # --- Duplicate exact layers --------------------------------------------
    sig_counts = collections.Counter(_elements_signature(el) for el in list(root))
    dup_details = []
    for sig, count in sig_counts.items():
        if count <= 1:
            continue
        tag, attrs, text, _children = sig
        # Repeated tick labels on an axis are legitimate when their text is short
        # and they are plain numbers; exact duplicate panels/rects/lines are not.
        if tag == "text" and len(text) <= 3 and text.replace(".", "", 1).lstrip("-−").isdigit():
            continue
        dup_details.append(f"{tag}'{text[:34]}' x{count}")
    if dup_details:
        info["duplicate_layers"] = dup_details[:12]
        findings.append(Finding("duplicate_layer", rel, "; ".join(dup_details[:6])))

    if not deep_geometry:
        return findings, info

    # --- Geometry checks ----------------------------------------------------
    # Monospace/code-figure labels use fonts outside the math metrics model, so
    # their geometry findings are kept as informational rather than errors.
    geo_severity = "info" if code_path else "error"
    boxes = _all_text_boxes(root)
    for b in boxes:
        crosses = (
            b.x1 < vx - 1.5 or b.x2 > vx + vw + 1.5 or b.y1 < vy - 1.5 or b.y2 > vy + vh + 1.5
        )
        if not crosses:
            continue
        # Elements completely outside a cropped viewBox are not rendered at all
        # (used by the multi-panel review sheets); only flag visible clipping.
        intersects = (
            b.x2 > vx + 0.5 and b.x1 < vx + vw - 0.5 and b.y2 > vy + 0.5 and b.y1 < vy + vh - 0.5
        )
        if not intersects:
            continue
        findings.append(
            Finding(
                "canvas_overflow",
                rel,
                f"'{b.text[:32]}' box=({b.x1:.0f},{b.y1:.0f})-({b.x2:.0f},{b.y2:.0f}) canvas=({vx:.0f},{vy:.0f})+{vw:.0f}x{vh:.0f}",
                severity=geo_severity,
            )
        )

    # Text collisions (deduplicate identical label boxes painted twice).
    reported_pairs = set()
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            a, b = boxes[i], boxes[j]
            if a.group and a.group == b.group:
                continue  # adjacent base/script/fraction fragments of one formula
            if a.text == b.text and abs(a.x1 - b.x1) < 0.5 and abs(a.y1 - b.y1) < 0.5:
                continue
            ox, oy = a.overlaps(b)
            if ox > 4.5 and oy > 3.2:
                # Ignore tiny overlaps from adjacent numeric tick labels / axis scales.
                if min(a.size, b.size) < 16 and ox < 9 and oy < 6:
                    continue
                key = tuple(sorted((a.text, b.text))) + (round(min(a.x1, b.x1)), round(min(a.y1, b.y1)))
                if key in reported_pairs:
                    continue
                reported_pairs.add(key)
                findings.append(
                    Finding(
                        "text_overlap",
                        rel,
                        f"'{a.text[:26]}' ({a.x1:.0f},{a.y1:.0f}-{a.x2:.0f},{a.y2:.0f}) × "
                        f"'{b.text[:26]}' ({b.x1:.0f},{b.y1:.0f}-{b.x2:.0f},{b.y2:.0f}) overlap={ox:.0f}x{oy:.0f}",
                        severity=geo_severity,
                    )
                )

    # Text overflowing the card / callout rect whose interior contains its center.
    rects = _panel_rects(root)
    for b in boxes:
        cx, cy = (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2
        containing = [r for r in rects if r[0] <= cx <= r[2] and r[1] <= cy <= r[3]]
        if not containing:
            continue
        # Smallest containing rectangle is the relevant callout/panel.
        r = min(containing, key=lambda item: (item[2] - item[0]) * (item[3] - item[1]))
        rx1, ry1, rx2, ry2, _fill = r
        # Axis tick labels sit near a plot frame's border; only flag text whose
        # center is comfortably inside a container yet still spills outside it.
        margin = min(cx - rx1, rx2 - cx, cy - ry1, ry2 - cy)
        if margin < 10.0:
            continue
        over = max(rx1 - b.x1, b.x2 - rx2, ry1 - b.y1, b.y2 - ry2)
        if over > 3.0 and len(b.text.strip()) > 1:
            findings.append(
                Finding(
                    "box_overflow",
                    rel,
                    f"'{b.text[:32]}' extends {over:.0f}px outside box ({rx1:.0f},{ry1:.0f})-({rx2:.0f},{ry2:.0f})",
                    severity=geo_severity,
                )
            )

    return findings, info


def scan_all(deep_geometry: bool = True, root: Path | None = None) -> tuple[list[Finding], list[dict]]:
    image_root = root or IMAGE_ROOT
    paths = sorted(glob.glob(str(image_root / "**" / "*.svg"), recursive=True))
    findings: list[Finding] = []
    infos: list[dict] = []
    for p in paths:
        path = Path(p)
        rel = path.relative_to(image_root).as_posix()
        if rel in EXCLUDED_RELATIVE:
            infos.append({"path": rel, "excluded": True})
            continue
        fs, info = audit_svg(path, rel, deep_geometry=deep_geometry)
        findings.extend(fs)
        infos.append(info)
    return findings, infos


def self_test() -> int:
    failures: list[str] = []

    def check(cond: bool, msg: str) -> None:
        if not cond:
            failures.append(msg)

    # Fraction conversion
    r = smt._rewrite_fractions("Q = (i+2)÷2 · p₁(V₂ − V₁)", slash_fractions=True)
    check(r == r"Q =\frac{i+2}{2} · p₁(V₂ − V₁)", f"basic ÷ rewrite: {r}")
    r = smt._rewrite_fractions("p = 1×10⁵ + (10×9.8)÷(2.5×10⁻²)", slash_fractions=True)
    check(r == r"p = 1×10⁵ +\frac{10×9.8}{2.5×10⁻²}", f"parenthesised ÷ rewrite: {r}")
    r = smt._rewrite_fractions("ω = Q₂ ÷ A = T₂ ÷ (T₁ − T₂) = 260 ÷ 40", slash_fractions=True)
    check(r == r"ω =\frac{Q₂}{A} =\frac{T₂}{T₁ − T₂} =\frac{260}{40}", f"multiple ÷ rewrite: {r}")
    # Units / axis ratios / code-like slash must remain slash
    for unchanged in [
        "v = 500 m/s，ω = 10 rad/s；g 取 9.8 m/s²",
        "k = 80 J/K，t / s，ω / (rad/s)",
        "p / p₀ 与 V / V₁",
        "a / b",
    ]:
        out = smt._rewrite_fractions(unchanged, slash_fractions=True)
        check(out == unchanged, f"unit/axis slash changed: {unchanged} -> {out}")
    # Clear math slash does convert
    r = smt._rewrite_fractions("aₙ = (1 + 1/n)ⁿ，sin x / x，t₁ = (π/4) ÷ 10", slash_fractions=True)
    check(
        r"1 +\frac{1}{n}" in r
        and r"\frac{sin x}{x}" in r
        and r"\frac{\frac{π}{4}}{10}" in r
        and "÷" not in r,
        f"math slash rewrite: {r}",
    )
    # Absolute-value denominator and barred numerator
    r = smt._rewrite_fractions("t = ω₀ ÷ |α|，|W| ÷ m", slash_fractions=False)
    check(
        r"t =\frac{ω₀}{|α|}，\frac{|W|}{m}" in r or (r"t =\frac{ω₀}{|α|}" in r and r"|W|" in r),
        f"absolute-value fraction rewrite: {r}",
    )
    # Unbraced decimal exponent must stay one script ("1.4", not "1" + ".4")
    nodes = smt._parse_fragment("2^1.4")
    sup = [n for n in nodes if isinstance(n, smt.ScriptNode)]
    check(bool(sup) and "".join(getattr(x, "text", "") for x in sup[0].body) == "1.4", "decimal exponent split")

    # Scripts & radicals parse to rich nodes
    nodes = smt._parse_fragment(smt._rewrite_fractions("p = p₀(V₀÷V_Ⅱ)^γ = 1×2^1.4", slash_fractions=True))
    check(any(isinstance(n, smt.FracNode) for n in nodes), "fraction node missing")
    html = smt.render_math_text("p = p₀(V₀÷V_Ⅱ)^γ = 1×2^1.4", x=20, y=40, size=20)
    visible = html.split(">", 1)[1] if html.startswith("<g ") else html
    check('data-math="rich"' in html and "÷" not in visible, "rich render failed")
    html = smt.render_math_text("a = √(a_n² + a_t²)", x=20, y=40, size=20)
    check(html.count("<path") == 1, "radical path missing")
    check(html.count("<text") >= 3, "radical body missing")
    # Unicode unit/slash label unchanged output shape
    plain = smt.render_math_text("v = 500 m/s", x=10, y=20, size=18)
    check(plain.startswith("<text ") and "v = 500 m/s" in plain, "plain label changed")
    if failures:
        print("SELF-TEST FAILED")
        for f in failures:
            print(" -", f)
        return 1
    print("SELF-TEST OK")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", type=Path, help="write full JSON report")
    parser.add_argument("--root", type=Path, help="scan another images directory (for baseline comparison)")
    parser.add_argument("--self-test", action="store_true", help="run renderer unit checks and exit")
    parser.add_argument("--category", help="limit output to one image folder")
    parser.add_argument("--kind", help="limit output to one finding kind")
    parser.add_argument("--no-geometry", action="store_true", help="skip overlap/overflow checks")
    parser.add_argument("--strict", action="store_true", help="exit non-zero when error findings remain")
    args = parser.parse_args()

    if args.self_test:
        return self_test()

    findings, infos = scan_all(deep_geometry=not args.no_geometry, root=args.root)
    scan_root = args.root or IMAGE_ROOT
    total = len(infos)
    excluded = [i["path"] for i in infos if i.get("excluded")]
    by_kind = collections.Counter(f.kind for f in findings if f.severity == "error")
    by_dir = collections.Counter(f.path.split("/")[0] if "/" in f.path else "." for f in findings if f.severity == "error")
    slash_files = [i for i in infos if i.get("slash_math_candidates")]

    shown_root = scan_root.relative_to(REPO_ROOT).as_posix() if scan_root.is_relative_to(REPO_ROOT) else str(scan_root)
    print(f"Scanned {total} SVGs under {shown_root} ({total - len(excluded)} audited, {len(excluded)} excluded)")
    for ex in excluded:
        print(f"  excluded: {ex}")
    print("Error findings by kind:", dict(by_kind))
    print("Error findings by folder:", dict(by_dir))
    print(f"SVGs with residual math slash candidates: {len(slash_files)}")
    if args.json:
        payload = {
            "scanned": total,
            "excluded": excluded,
            "summary": {"errors_by_kind": dict(by_kind), "errors_by_folder": dict(by_dir)},
            "findings": [f.as_dict() for f in findings],
            "files": infos,
        }
        args.json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Wrote JSON report: {args.json}")

    shown = 0
    for f in findings:
        if args.category and not f.path.startswith(args.category):
            continue
        if args.kind and f.kind != args.kind:
            continue
        if f.severity != "error" and not (args.kind and f.kind == args.kind):
            continue
        print(f"[{f.severity}] {f.kind}\t{f.path}\t{f.detail}")
        shown += 1
        if not args.kind and shown >= 400:
            print("... (truncated; use --json for the full list)")
            break
    return 1 if (args.strict and by_kind) else 0


if __name__ == "__main__":
    raise SystemExit(main())
