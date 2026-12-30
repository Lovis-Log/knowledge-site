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
  python -X utf8 project/scripts/check-svg-math-layout.py --new-spec --files path/to/new-figure.svg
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
COURSE_MATERIALS_ROOT = REPO_ROOT / "project" / "public" / "course-materials"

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
    cleaned = value.strip()
    if cleaned.endswith("px"):
        cleaned = cleaned[:-2].strip()
    try:
        return float(cleaned)
    except ValueError:
        return default


_STYLE_RULE_RE = re.compile(r"([^{]+)\{([^}]*)\}")
_FONT_SIZE_DECL_RE = re.compile(r"font-size\s*:\s*([0-9.]+)\s*(?:px)?", re.I)


def _parse_style_font_sizes(root: ET.Element) -> tuple[dict[str, float], float | None]:
    """Extract simple `.class` and `text` font-size rules from inline <style> tags."""
    class_sizes: dict[str, float] = {}
    tag_size: float | None = None
    for el in root.iter():
        if _local(el.tag) != "style":
            continue
        css = "".join(el.itertext())
        for sel_group, body in _STYLE_RULE_RE.findall(css):
            match = _FONT_SIZE_DECL_RE.search(body)
            if not match:
                continue
            size = _float(match.group(1), 0.0)
            if size <= 0:
                continue
            for sel in sel_group.split(","):
                token = sel.strip()
                if token.startswith(".") and " " not in token and ":" not in token:
                    class_sizes[token[1:]] = size
                elif token == "text":
                    tag_size = size
    return class_sizes, tag_size


def _inline_style_font_size(style_attr: str | None) -> float | None:
    if not style_attr:
        return None
    match = _FONT_SIZE_DECL_RE.search(style_attr)
    if not match:
        return None
    size = _float(match.group(1), 0.0)
    return size if size > 0 else None


def _resolve_font_size(
    el: ET.Element,
    inherited: float | None,
    class_sizes: dict[str, float],
    tag_size: float | None,
    *,
    default: float = 16.0,
) -> float:
    inline = _inline_style_font_size(el.attrib.get("style"))
    if inline is not None:
        return inline
    if "font-size" in el.attrib:
        attr_size = _float(el.attrib.get("font-size"), 0.0)
        if attr_size > 0:
            return attr_size
    for cls in el.attrib.get("class", "").split():
        if cls in class_sizes:
            return class_sizes[cls]
    if _local(el.tag) == "text" and tag_size is not None:
        return tag_size
    if inherited is not None:
        return inherited
    return default


def _audit_font_sizes(
    root: ET.Element,
    rel: str,
    min_font: float,
    script_min_font: float,
) -> list[Finding]:
    """Enforce readable font-size floors for newly authored teaching diagrams."""
    findings: list[Finding] = []
    class_sizes, tag_size = _parse_style_font_sizes(root)

    def walk(el: ET.Element, inherited: float | None, in_rich: bool) -> None:
        tag = _local(el.tag)
        own_inline = _inline_style_font_size(el.attrib.get("style"))
        own_attr = _float(el.attrib.get("font-size"), 0.0) if "font-size" in el.attrib else 0.0
        next_inherited = own_inline or (own_attr if own_attr > 0 else inherited)
        for cls in el.attrib.get("class", "").split():
            if own_inline is None and own_attr <= 0 and cls in class_sizes:
                next_inherited = class_sizes[cls]

        if tag == "g" and el.attrib.get("data-math") == "rich":
            base_attr = _float(el.attrib.get("data-math-base-size"), 0.0)
            child_texts = [c for c in el.iter() if _local(c.tag) == "text" and "".join(c.itertext()).strip()]
            child_sizes = [
                _resolve_font_size(c, next_inherited, class_sizes, tag_size)
                for c in child_texts
            ]
            has_bar = any(_local(c.tag) == "line" for c in el.iter())
            if base_attr > 0:
                effective_base = base_attr
            elif child_sizes:
                max_sz = max(child_sizes)
                effective_base = (max_sz / 0.80) if (has_bar and max_sz < min_font) else max_sz
            else:
                effective_base = min_font
            label = (el.attrib.get("aria-label") or "".join(el.itertext())).strip()
            if effective_base + 0.05 < min_font:
                findings.append(
                    Finding(
                        "small_font",
                        rel,
                        f"rich math base {effective_base:.1f}px < {min_font:.0f}px: '{label[:36]}'",
                    )
                )
            for child, sz in zip(child_texts, child_sizes):
                # Allow nested script-in-fraction down to 12px when base >= min_font;
                # flag single-level scripts/numerators below script_min_font.
                floor = min(script_min_font, 12.0) if has_bar else script_min_font
                if sz + 0.05 < floor:
                    ctext = "".join(child.itertext()).strip()
                    findings.append(
                        Finding(
                            "small_font",
                            rel,
                            f"rich math sub-glyph {sz:.1f}px < {floor:.0f}px: '{ctext[:24]}' in '{label[:28]}'",
                        )
                    )
            return

        if tag == "text" and not in_rich:
            text_val = "".join(el.itertext()).strip()
            if text_val:
                sz = _resolve_font_size(el, inherited, class_sizes, tag_size)
                if sz + 0.05 < min_font:
                    findings.append(
                        Finding(
                            "small_font",
                            rel,
                            f"{sz:.1f}px < {min_font:.0f}px: '{text_val[:36]}'",
                        )
                    )
                for tspan in el.iter():
                    if _local(tspan.tag) != "tspan":
                        continue
                    ttext = "".join(tspan.itertext()).strip()
                    if not ttext:
                        continue
                    has_own_size = (
                        "font-size" in tspan.attrib
                        or _inline_style_font_size(tspan.attrib.get("style")) is not None
                        or any(c in class_sizes for c in tspan.attrib.get("class", "").split())
                    )
                    if not has_own_size:
                        continue
                    tsz = _resolve_font_size(tspan, sz, class_sizes, None, default=sz)
                    is_script = (
                        "dy" in tspan.attrib
                        or "baseline-shift" in tspan.attrib
                        or ("sub" in tspan.attrib.get("class", "").lower())
                        or ("sup" in tspan.attrib.get("class", "").lower())
                    )
                    limit = script_min_font if is_script else min_font
                    if tsz + 0.05 < limit:
                        findings.append(
                            Finding(
                                "small_font",
                                rel,
                                f"tspan {tsz:.1f}px < {limit:.0f}px: '{ttext[:24]}' in '{text_val[:28]}'",
                            )
                        )
            return

        for child in list(el):
            walk(child, next_inherited, in_rich)

    walk(root, None, False)
    return findings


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


def audit_svg(
    path: Path,
    rel: str,
    *,
    deep_geometry: bool = True,
    new_spec: bool = False,
    min_font: float = 0.0,
) -> tuple[list[Finding], dict]:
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

    effective_min_font = min_font if min_font > 0 else (18.0 if new_spec else 0.0)
    if effective_min_font > 0:
        script_floor = max(12.0, effective_min_font - 4.0)
        findings.extend(_audit_font_sizes(root, rel, effective_min_font, script_floor))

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
                severity="error" if new_spec else "info",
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


def scan_all(
    deep_geometry: bool = True,
    root: Path | None = None,
    *,
    files: list[Path] | None = None,
    new_spec: bool = False,
    min_font: float = 0.0,
) -> tuple[list[Finding], list[dict]]:
    image_root = root or IMAGE_ROOT
    if files:
        paths = [str(p.resolve()) for p in files]
    elif root is not None:
        paths = sorted(glob.glob(str(image_root / "**" / "*.svg"), recursive=True))
    else:
        paths = sorted(
            glob.glob(str(IMAGE_ROOT / "**" / "*.svg"), recursive=True)
            + glob.glob(str(COURSE_MATERIALS_ROOT / "**" / "*.svg"), recursive=True)
        )
    findings: list[Finding] = []
    infos: list[dict] = []
    for p in paths:
        path = Path(p)
        if path.is_relative_to(image_root):
            rel = path.relative_to(image_root).as_posix()
        elif path.is_relative_to(REPO_ROOT):
            rel = path.relative_to(REPO_ROOT).as_posix()
        else:
            rel = path.name
        fs, info = audit_svg(
            path,
            rel,
            deep_geometry=deep_geometry,
            new_spec=new_spec,
            min_font=min_font,
        )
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

    # --new-spec checks: minimum font size (>=18px, scripts >=14px) & slash fractions as errors
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        bad_svg = Path(td) / "bad.svg"
        bad_svg.write_text(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 400">'
            '<style>.lbl{font-size:15px}</style>'
            '<text x="40" y="60" font-size="16">Too small attr</text>'
            '<text x="40" y="120" class="lbl">Too small css</text>'
            '<text x="40" y="180" font-size="20">x<tspan font-size="11" dy="5">0</tspan> = 4R³ / (3√3)</text>'
            '</svg>',
            encoding="utf-8",
        )
        bad_findings, _ = audit_svg(bad_svg, "math/bad.svg", deep_geometry=False, new_spec=True)
        small_hits = [f for f in bad_findings if f.kind == "small_font" and f.severity == "error"]
        slash_errs = [f for f in bad_findings if f.kind == "slash_math_candidate" and f.severity == "error"]
        check(len(small_hits) == 3, f"expected 3 small_font errors, got {len(small_hits)}: {small_hits}")
        check(len(slash_errs) == 1, f"expected 1 slash_math_candidate error under --new-spec, got {slash_errs}")

        good_svg = Path(td) / "good.svg"
        rich_frac = smt.render_math_text("V = 4R³ / (3√3)", x=40, y=140, size=22, slash_fractions=True)
        rich_sub = smt.render_math_text("a_n = (1 + 1/n)^n", x=40, y=240, size=20, slash_fractions=True)
        good_svg.write_text(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 400">'
            '<text x="40" y="56" font-size="36" font-weight="bold">Title</text>'
            '<text x="40" y="96" font-size="20">v = 500 m/s</text>'
            f"{rich_frac}{rich_sub}"
            '</svg>',
            encoding="utf-8",
        )
        good_findings, _ = audit_svg(good_svg, "math/good.svg", deep_geometry=False, new_spec=True)
        good_errors = [f for f in good_findings if f.severity == "error"]
        check(not good_errors, f"expected 0 errors on compliant new-spec SVG, got: {good_errors}")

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
    parser.add_argument("--files", nargs="+", type=Path, help="audit only specific SVG file(s)")
    parser.add_argument("--new-spec", action="store_true", help="enforce new diagram standard (font >= 18px, scripts >= 14px, slash math fractions as error, exits non-zero on error)")
    parser.add_argument("--min-font", type=float, default=0.0, help="override minimum font-size floor in px (default 18 under --new-spec)")
    parser.add_argument("--self-test", action="store_true", help="run renderer unit checks and exit")
    parser.add_argument("--category", help="limit output to one image folder")
    parser.add_argument("--kind", help="limit output to one finding kind")
    parser.add_argument("--no-geometry", action="store_true", help="skip overlap/overflow checks")
    parser.add_argument("--strict", action="store_true", help="exit non-zero when error findings remain")
    args = parser.parse_args()

    if args.self_test:
        return self_test()

    findings, infos = scan_all(
        deep_geometry=not args.no_geometry,
        root=args.root,
        files=args.files,
        new_spec=args.new_spec,
        min_font=args.min_font,
    )
    scan_root = args.root or IMAGE_ROOT
    total = len(infos)
    excluded = [i["path"] for i in infos if i.get("excluded")]
    by_kind = collections.Counter(f.kind for f in findings if f.severity == "error")
    by_dir = collections.Counter(f.path.split("/")[0] if "/" in f.path else "." for f in findings if f.severity == "error")
    slash_files = [i for i in infos if i.get("slash_math_candidates")]

    shown_root = (
        f"{len(args.files)} explicit file(s)"
        if args.files
        else (scan_root.relative_to(REPO_ROOT).as_posix() if scan_root.is_relative_to(REPO_ROOT) else str(scan_root))
    )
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
    return 1 if ((args.strict or args.new_spec) and by_kind) else 0


if __name__ == "__main__":
    raise SystemExit(main())
