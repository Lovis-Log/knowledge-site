#!/usr/bin/env python3
"""Independent generator for Mathematical Analysis lecture & quiz teaching SVGs.

Outputs all 48 verified SVGs into:
  project/public/images/math-ma-lectures/

Run from repository root:
  python project/scripts/generate-math-analysis-lecture-diagrams.py
"""

from __future__ import annotations

import os
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
PKG_DIR = SCRIPT_DIR / "math-analysis-diagrams"
sys.path.insert(0, str(PKG_DIR))

from part1_limits import PART1_GENERATORS
from part2_diff import PART2_GENERATORS
from part3_quizzes_integrals import PART3_GENERATORS
from svg_core import estimate_text_width


def validate_svg(filename: str, svg_text: str) -> list[str]:
    issues: list[str] = []
    try:
        root = ET.fromstring(svg_text)
    except ET.ParseError as exc:
        return [f"{filename}: XML parse error: {exc}"]

    vb = root.attrib.get("viewBox", "")
    parts = vb.split()
    if len(parts) != 4:
        issues.append(f"{filename}: invalid viewBox '{vb}'")
        return issues
    _, _, vw, vh = [float(p) for p in parts]

    ns = "{http://www.w3.org/2000/svg}"
    boxes: list[tuple[float, float, float, float, str]] = []
    text_count = 0
    rich_children = {
        id(child)
        for g in root.iter(f"{ns}g")
        if g.attrib.get("data-math") == "rich"
        for child in list(g)
    }
    for elem in root.iter(f"{ns}text"):
        if id(elem) in rich_children:
            continue  # rich math is checked by check-svg-math-layout.py
        text_count += 1
        txt = elem.text or ""
        fs = float(elem.attrib.get("font-size", "0"))
        if fs < 15.0:
            issues.append(f"{filename}: font-size {fs} < 15px on '{txt[:24]}'")
        tx = float(elem.attrib.get("x", "0"))
        ty = float(elem.attrib.get("y", "0"))
        anc = elem.attrib.get("text-anchor", "start")
        tw = estimate_text_width(txt, fs)
        if anc == "middle":
            x1, x2 = tx - tw / 2, tx + tw / 2
        elif anc == "end":
            x1, x2 = tx - tw, tx
        else:
            x1, x2 = tx, tx + tw
        y1, y2 = ty - fs * 0.82, ty + fs * 0.18
        if x1 < 4 or x2 > vw - 4 or y1 < 0 or y2 > vh + 4:
            issues.append(
                f"{filename}: text overflow [{x1:.0f},{x2:.0f}]x[{y1:.0f},{y2:.0f}] '{txt[:28]}'"
            )
        boxes.append((x1, y1, x2, y2, txt))

    for i in range(len(boxes)):
        ax1, ay1, ax2, ay2, at = boxes[i]
        for j in range(i + 1, len(boxes)):
            bx1, by1, bx2, by2, bt = boxes[j]
            ox = min(ax2, bx2) - max(ax1, bx1)
            oy = min(ay2, by2) - max(ay1, by1)
            if ox > 8 and oy > 5:
                issues.append(
                    f"{filename}: text overlap ({ox:.0f}x{oy:.0f}) '{at[:22]}' vs '{bt[:22]}'"
                )

    if text_count == 0:
        issues.append(f"{filename}: no text elements found")
    return issues


def main() -> int:
    repo_root = SCRIPT_DIR.parent.parent
    out_dir = repo_root / "project" / "public" / "images" / "math-ma-lectures"
    out_dir.mkdir(parents=True, exist_ok=True)

    all_gens = {}
    all_gens.update(PART1_GENERATORS)
    all_gens.update(PART2_GENERATORS)
    all_gens.update(PART3_GENERATORS)

    all_issues: list[str] = []
    for name, fn in sorted(all_gens.items()):
        svg_text = fn()
        issues = validate_svg(name, svg_text)
        all_issues.extend(issues)
        target = out_dir / name
        target.write_text(svg_text, encoding="utf-8", newline="\n")

    print(f"Generated {len(all_gens)} SVGs into {out_dir}")
    if all_issues:
        print(f"Found {len(all_issues)} validation issues:")
        for item in all_issues:
            print("  -", item)
        return 1
    print("All SVGs passed XML, viewBox, bounds, and mobile font-size checks!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
