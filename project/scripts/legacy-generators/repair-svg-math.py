#!/usr/bin/env python3
"""Repair math typography and duplicate layers in hand-authored / orphan SVGs.

The generated figure families are fixed at their generator source; this tool
targets SVGs that have no generator (for example the thermodynamics figures) and
legacy one-off diagrams.  It only rewrites the text tags that actually need
rich math and (optionally) removes exact duplicate top-level layers; all other
markup stays untouched.

Examples:
  python -X utf8 project/scripts/repair-svg-math.py --check project/public/images/basic-physics/thermo43-three-paths.svg
  python -X utf8 project/scripts/repair-svg-math.py --apply --slash --dedupe basic-physics/thermo43-*.svg
  python -X utf8 project/scripts/repair-svg-math.py --apply basic-physics/thermo43-three-paths.svg
"""

from __future__ import annotations

import argparse
import fnmatch
import html
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
import svg_math_text as smt  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parents[1]
IMAGE_ROOT = REPO_ROOT / "project" / "public" / "images"
SVG_NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NS)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")

TEXT_RE = re.compile(r"<text\b([^>]*)>([^<]*)</text>", re.S)
ATTR_RE = re.compile(r"([\w:.-]+)\s*=\s*(?:\"([^\"]*)\"|'([^']*)')", re.S)
BOLD_WEIGHTS = {"bold", "bolder", "600", "700", "800", "900"}

# Prose labels that literally say "÷" without a numerator/denominator to stack.
# Rewriting them as "除以" preserves the meaning without drawing a fraction.
PROSE_FIXES: dict[str, list[tuple[str, str]]] = {
    "math-la2/13-distances-point-line-plane.svg": [
        ("平行四边形面积 ÷ 底边长（免求垂足）", "平行四边形面积除以底边长（免求垂足）"),
        ("（面积 ÷ 底）", "（面积除以底）"),
        ("平行六面体体积 ÷ 底面积", "平行六面体体积除以底面积"),
    ],
    "math-la3/23-quadratic-matrix-bijection-zh.svg": [
        ("交叉项系数 ÷ 2 平分到对称位置", "交叉项系数除以 2 平分到对称位置"),
        (">÷ 2<", ">除以 2<"),
    ],
    "math-la3/24-pd-parameter-intervals-zh.svg": [
        ("（交叉项 ÷ 2）", "（交叉项除以 2）"),
    ],
}


def parse_class_styles(raw: str) -> dict[str, dict[str, str]]:
    """Resolve simple .class{fill;font-family} rules used by older SVGs."""
    styles: dict[str, dict[str, str]] = {}
    for block in re.findall(r"<style[^>]*>(.*?)</style>", raw, re.S):
        for name, body in re.findall(r"\.([\w-]+)\s*\{([^}]*)\}", block):
            props: dict[str, str] = {}
            for part in body.split(";"):
                if ":" in part:
                    k, v = part.split(":", 1)
                    k, v = k.strip().lower(), v.strip()
                    if k in {"fill", "font-family", "font-weight", "font-style"}:
                        props[k] = v
                    elif k:
                        props[f"unsupported:{k}"] = v
            styles[name] = props
    return styles


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _decode_attr(value: str) -> str:
    return html.unescape(value)


def _float_attr(el: ET.Element, name: str, default: float = 0.0) -> float:
    try:
        return float(el.attrib.get(name, default))
    except (TypeError, ValueError):
        return default


def dedupe_top_level(raw: str) -> tuple[str, int]:
    """Remove draft layers painted before an identical refined panel header."""
    root = ET.fromstring(raw)
    children = list(root)
    remove_ids: set[int] = set()

    # Orphan thermo figures were painted in two passes: a draft panel header
    # (card, badge, draft title, rule) and a refined header whose card rect
    # repeats.  Remove the draft header block rather than leaving two titles.
    card_positions: dict[tuple, list[int]] = {}
    for idx, child in enumerate(children):
        if _local(child.tag) != "rect":
            continue
        if _float_attr(child, "width") < 300 or _float_attr(child, "height") < 250:
            continue
        key = (
            child.attrib.get("x"), child.attrib.get("y"),
            child.attrib.get("width"), child.attrib.get("height"),
            child.attrib.get("rx"), child.attrib.get("fill"),
        )
        card_positions.setdefault(key, []).append(idx)
    for idxs in card_positions.values():
        if len(idxs) < 2:
            continue
        for start in idxs[:-1]:
            end = None
            for j in range(start + 1, min(start + 7, len(children))):
                tag = _local(children[j].tag)
                if tag == "line":
                    end = j
                    break
                if tag == "rect" and _float_attr(children[j], "width") > 200:
                    break
            if end is None:
                continue
            block = children[start:end + 1]
            if sum(1 for el in block if _local(el.tag) == "text") >= 2:
                remove_ids.update(range(start, end + 1))

    for idx in remove_ids:
        root.remove(children[idx])
    removed = len(remove_ids)

    # Remove any remaining exact duplicate direct children.
    seen = set()
    for child in list(root):
        sig = (
            _local(child.tag),
            tuple(sorted(child.attrib.items())),
            "".join(child.itertext()).strip(),
        )
        if sig in seen:
            root.remove(child)
            removed += 1
        else:
            seen.add(sig)
    if not removed:
        return raw, 0
    body = ET.tostring(root, encoding="unicode", short_empty_elements=True)
    return body + ("\n" if raw.endswith("\n") else ""), removed


def _richify_text_attrs(
    attrs_raw: str,
    content: str,
    *,
    slash_fractions: bool,
    class_styles: dict[str, dict[str, str]] | None = None,
) -> tuple[str | None, bool]:
    attrs = {}
    for m in ATTR_RE.finditer(attrs_raw):
        attrs[m.group(1)] = _decode_attr(m.group(2) if m.group(2) is not None else m.group(3))
    if "transform" in attrs:
        return None, False
    if "class" in attrs:
        classes = attrs["class"].split()
        resolved: dict[str, str] = {}
        for cls in classes:
            rule = (class_styles or {}).get(cls)
            if not rule or any(k.startswith("unsupported:") for k in rule):
                return None, False
            resolved.update({k: v for k, v in rule.items()})
        for key, value in resolved.items():
            attrs.setdefault(key, value)
    if "x" not in attrs or "y" not in attrs:
        return None, False
    text = html.unescape(content)
    if not text.strip():
        return None, False
    if not smt.has_rich_math(text, slash_fractions=slash_fractions):
        return None, False
    try:
        x = float(attrs["x"])
        y = float(attrs["y"])
        size = float(attrs.get("font-size", "16"))
    except ValueError:
        return None, False
    fill = attrs.get("fill", "#000000")
    weight = attrs.get("font-weight")
    anchor = attrs.get("text-anchor", "start")
    font_family = attrs.get("font-family", smt.DEFAULT_FONT)
    italic = attrs.get("font-style") == "italic"
    opacity = attrs.get("opacity")
    halo = None
    halo_width = 4.0
    extras: dict[str, str] = {}
    paint_order = attrs.get("paint-order", "")
    if "stroke" in paint_order and attrs.get("stroke"):
        halo = attrs["stroke"]
        try:
            halo_width = float(attrs.get("stroke-width", "4"))
        except ValueError:
            halo_width = 4.0
    for key, value in attrs.items():
        if key in {
            "x", "y", "font-size", "fill", "font-weight", "text-anchor",
            "font-family", "font-style", "opacity", "paint-order", "stroke",
            "stroke-width", "stroke-linejoin", "xml:space",
        }:
            continue
        extras[key] = value
    if attrs.get("letter-spacing"):
        extras["letter-spacing"] = attrs["letter-spacing"]
    rendered = smt.render_math_text(
        text,
        x=x,
        y=y,
        size=size,
        fill=fill,
        weight=weight,
        anchor=anchor,
        font_family=font_family,
        italic=italic,
        opacity=opacity,
        extra_text_attrs=extras or None,
        halo=halo,
        halo_width=halo_width,
        slash_fractions=slash_fractions,
        force_rich=True,
    )
    return rendered, True


def repair_raw(
    raw: str, *, slash_fractions: bool, class_styles: dict[str, dict[str, str]] | None = None
) -> tuple[str, int]:
    """Rewrite qualifying <text> elements in the raw SVG markup."""
    count = 0

    def repl(m: re.Match) -> str:
        nonlocal count
        rendered, changed = _richify_text_attrs(
            m.group(1), m.group(2), slash_fractions=slash_fractions, class_styles=class_styles
        )
        if not changed or rendered is None:
            return m.group(0)
        count += 1
        return rendered

    out = TEXT_RE.sub(repl, raw)
    return out, count


def resolve_targets(patterns: list[str]) -> list[Path]:
    base = IMAGE_ROOT
    targets: list[Path] = []
    for pattern in patterns:
        p = Path(pattern)
        if p.is_absolute():
            targets.append(p)
            continue
        direct = base / pattern
        if direct.exists():
            targets.append(direct)
            continue
        rel = pattern.removeprefix("project/public/images/")
        # Allow folder/glob patterns relative to the image root.
        matches = sorted(base.glob(rel))
        if not matches and "/" not in rel:
            matches = sorted(base.glob(f"*/{rel}"))
        targets.extend(matches)
    # De-duplicate while preserving order.
    seen = set()
    out = []
    for p in targets:
        rp = p.resolve()
        if rp not in seen and p.is_file():
            seen.add(rp)
            out.append(p)
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("targets", nargs="*", help="SVG paths or glob patterns relative to project/public/images")
    parser.add_argument("--apply", action="store_true", help="write repairs (default: dry-run)")
    parser.add_argument("--check", action="store_true", help="report whether targets still need repairs; non-zero exit if so")
    parser.add_argument("--slash", action="store_true", help="also convert clear math slash fractions")
    parser.add_argument("--dedupe", action="store_true", help="remove exact duplicate top-level layers first")
    parser.add_argument("--prose-fixes", action="store_true", help="apply the built-in prose ÷ -> 除以 rewrites")
    args = parser.parse_args()

    if not args.targets:
        parser.error("provide at least one SVG path or glob pattern")
    targets = resolve_targets(args.targets)
    if not targets:
        print("No files matched.")
        return 2

    changed_files = 0
    total_texts = 0
    total_dups = 0
    for path in targets:
        raw_orig = path.read_text(encoding="utf-8")
        rel = path.relative_to(IMAGE_ROOT).as_posix() if path.is_relative_to(IMAGE_ROOT) else str(path)
        raw = raw_orig
        removed = 0
        if args.dedupe:
            raw, removed = dedupe_top_level(raw)
        prose_changes = 0
        if args.prose_fixes and rel in PROSE_FIXES:
            for old, new in PROSE_FIXES[rel]:
                if old in raw:
                    raw = raw.replace(old, new)
                    prose_changes += 1
        class_styles = parse_class_styles(raw)
        new_raw, count = repair_raw(raw, slash_fractions=args.slash, class_styles=class_styles)
        if removed or count or prose_changes:
            changed_files += 1
            total_texts += count
            total_dups += removed
            print(f"{'REPAIRED' if args.apply else 'NEEDS'} {rel}: rich_text={count} duplicates={removed} prose={prose_changes}")
            if args.apply:
                path.write_text(new_raw, encoding="utf-8", newline="\n")
        elif args.check:
            pass
    print(
        f"Targets={len(targets)} changed_files={changed_files} rich_texts={total_texts} duplicates={total_dups} "
        f"mode={'apply' if args.apply else 'dry-run'}"
    )
    if args.check:
        return 1 if changed_files else 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
