#!/usr/bin/env python3
"""Inline math typography helpers for generated and hand-authored SVG figures.

The renderer keeps prose and units intact, but turns mathematical division
(``÷`` and, when enabled, clear fraction slashes) into stacked fractions with
horizontal bars, ``^`` / ``_`` into raised/lowered scripts, and grouped
radicals into a radical sign with an overbar.  It intentionally uses ordinary
SVG text/path/line primitives so the output stays editable, searchable, and
crisp at any zoom level.

This module is shared by the figure generators and the SVG audit script.
"""

from __future__ import annotations

from dataclasses import dataclass
import html
import math
import re
from typing import Iterable, Sequence

try:
    from svg_math_metrics import ASCII_WIDTHS
except ImportError:  # pragma: no cover - generator scripts add this folder to sys.path
    ASCII_WIDTHS = {}

_ACTIVE_STACK = "segoe"


def _font_stack(font_family: str | None) -> str:
    first = (font_family or "").strip().lower().lstrip("'\"")
    if first.startswith("microsoft yahei"):
        return "yahei"
    if first.startswith("segoe ui"):
        return "segoe"
    # Cambria Math / Georgia / Times / other serif stacks are closer to Segoe UI
    # Latin advances than to the wider YaHei Latin glyphs.
    return "segoe"

DEFAULT_FONT = (
    "'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', "
    "'Segoe UI Symbol', Helvetica, Arial, sans-serif"
)

OPEN_BRACKETS = "([（【"
CLOSE_BRACKETS = ")]）】"
BRACKET_PAIRS = {"(": ")", "[": "]", "（": "）", "【": "】"}

# Operators / punctuation that end an operand when scanning toward a fraction.
LEFT_BREAKS = set("=+−-<>≤≥≈≠⇒⇔→←∝,;:|±∓")
RIGHT_BREAKS = set("=+−-<>≤≥≈≠⇒⇔→←∝,;:|±∓·×*")

# Unit symbols that must never be turned into a stacked fraction when written
# with a slash (m/s, rad/s, J/K, km/h ...).
UNIT_WORDS = {
    "m", "km", "cm", "mm", "nm", "μm", "µm", "pm", "dm",
    "s", "ms", "μs", "µs", "min", "h", "d",
    "kg", "g", "mg", "t", "lb",
    "mol", "mmol", "K", "°C", "℃", "°F",
    "Pa", "kPa", "MPa", "GPa", "bar", "atm", "mmHg",
    "J", "kJ", "MJ", "cal", "kcal", "eV",
    "N", "kN", "W", "kW", "MW", "Wh", "kWh",
    "V", "mV", "kV", "A", "mA", "C", "Ω", "kΩ", "Hz", "kHz", "MHz", "GHz",
    "rad", "sr", "°", "deg", "L", "mL", "cm³", "m³", "dm³", "ppm", "dB",
    "bit", "B", "KB", "MB", "GB", "TB", "KiB", "MiB", "GiB", "px", "u",
    "a.u.", "rpm", "N·m", "N·s", "kg·m/s", "W/m²", "J/(kg·K)",
}
_UNIT_EXP = re.compile(r"[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+$")
_NUMBER = re.compile(
    r"^[+\-−]?(?:\d+(?:\.\d+)?|\.\d+)(?:[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)?$"
)
_SINGLE_VAR = re.compile(r"^[A-Za-zΑ-Ωα-ωΔ][A-Za-z0-9₀-₉′']*$")
_CJK = re.compile(r"[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]")


def _is_cjk(ch: str) -> bool:
    return bool(_CJK.match(ch))


def _xml_escape(text: str) -> str:
    return html.escape(text, quote=False)


def _fmt(value: float) -> str:
    text = f"{value:.2f}".rstrip("0").rstrip(".")
    return "0" if text in ("", "-0") else text


def _strip_outer_parens(expr: str) -> str:
    """Drop one pair of parentheses only when it wraps the whole operand."""
    expr = expr.strip()
    pairs = {"(": ")", "[": "]", "（": "）", "【": "】"}
    while len(expr) >= 2 and expr[0] in pairs and expr[-1] == pairs[expr[0]]:
        depth = 0
        closes_at_end = True
        for idx, ch in enumerate(expr):
            if ch in OPEN_BRACKETS:
                depth += 1
            elif ch in CLOSE_BRACKETS:
                depth -= 1
                if depth == 0 and idx != len(expr) - 1:
                    closes_at_end = False
                    break
        if not closes_at_end or depth != 0:
            break
        expr = expr[1:-1].strip()
    return expr


def _matching_close(text: str, start: int) -> int | None:
    """Return index of the bracket matching text[start], respecting nesting."""
    opening = text[start]
    closing = BRACKET_PAIRS[opening]
    depth = 0
    for idx in range(start, len(text)):
        ch = text[idx]
        if ch in OPEN_BRACKETS:
            depth += 1
        elif ch in CLOSE_BRACKETS:
            if ch == closing:
                depth -= 1
            else:
                depth -= 1
            if depth == 0:
                return idx
    return None


def _scan_operand_left(s: str, pos: int) -> int:
    """Start index of the operand immediately left of s[pos]."""
    depth = 0
    j = pos - 1
    # An absolute-value operand such as |α| or |W| is one atom.
    while j >= 0 and s[j] in " \t":
        j -= 1
    if j >= 0 and s[j] == "|":
        prev_bar = s.rfind("|", 0, j)
        if prev_bar != -1:
            j = prev_bar - 1
    while j >= 0:
        c = s[j]
        if c in CLOSE_BRACKETS and c != "）" or c == "）":
            if c in CLOSE_BRACKETS:
                depth += 1
                j -= 1
                continue
        if c in OPEN_BRACKETS:
            if depth == 0:
                break
            depth -= 1
            j -= 1
            continue
        if depth == 0:
            if c in LEFT_BREAKS or _is_cjk(c):
                break
        j -= 1
    return j + 1


def _scan_operand_right(s: str, pos: int) -> int:
    """End index (exclusive) of the operand immediately right of s[pos]."""
    n = len(s)
    j = pos + 1
    while j < n and s[j] in " \t":
        j += 1
    start = j
    # An absolute-value denominator such as ÷ |α| is one atom.
    if j < n and s[j] == "|":
        close_bar = s.find("|", j + 1)
        if close_bar != -1:
            return close_bar + 1
    depth = 0
    while j < n:
        c = s[j]
        if c in OPEN_BRACKETS:
            depth += 1
            j += 1
            continue
        if c in CLOSE_BRACKETS:
            if depth == 0:
                break
            depth -= 1
            j += 1
            continue
        if depth == 0:
            if c in RIGHT_BREAKS or _is_cjk(c) or c in " \t":
                break
        j += 1
    return j


def _is_unit_expr(expr: str) -> bool:
    """Whether a slash operand reads as a unit expression (m/s, km/h, J/K)."""
    expr = _strip_outer_parens(expr).strip()
    if not expr:
        return False
    # Remove unit exponents and multiplication dots; allow numeric prefixes.
    tokens = [t for t in re.split(r"[·*×\s]+", expr) if t]
    if not tokens:
        return False
    saw_unit = False
    for tok in tokens:
        tok = _strip_outer_parens(tok)
        bare = _UNIT_EXP.sub("", tok)
        if bare in UNIT_WORDS:
            saw_unit = True
            continue
        if _NUMBER.match(tok) or tok in {"%", "‰"}:
            continue
        # (rad/s) style compound units
        if "/" in bare:
            pieces = bare.split("/")
            if all(_UNIT_EXP.sub("", p) in UNIT_WORDS for p in pieces if p):
                saw_unit = True
                continue
        return False
    return saw_unit


def _valid_slash_fraction(s: str, pos: int, left: int, right: int) -> bool:
    """Conservative guard: keep units, axis labels and plain ratios as slash."""
    num = s[left:pos].strip()
    den = s[pos + 1:right].strip()
    if not num or not den:
        return False
    if num[-1] in "+−-=<>,;:|" or den[-1] in "+−-=<>,;:|." or den[0] in "+−-=<>,;:|.·×*/":
        return False
    if "://" in s[max(0, left - 8):min(len(s), right + 8)]:
        return False
    if _is_unit_expr(num) or _is_unit_expr(den):
        return False
    # Quantities over units on axes: "V / V₁", "p / p₀", "x / m".
    spaced = pos > 0 and pos + 1 < len(s) and s[pos - 1] == " " and s[pos + 1] == " "
    if spaced and _SINGLE_VAR.match(_strip_outer_parens(num)) and _SINGLE_VAR.match(_strip_outer_parens(den)):
        return False
    # A lone denominator letter that is a common unit is already covered above;
    # avoid treating timestamps / code slicing like a/b/c chains oddly.
    if num.count("/") or den.count("/"):
        return False
    return True


def _rewrite_fractions(
    text: str,
    *,
    division_symbols: bool = True,
    slash_fractions: bool = False,
) -> str:
    """Replace eligible ÷ (and optionally /) with explicit \\frac{}{} markup."""
    candidates: list[tuple[int, int, int, str, str]] = []  # (start, end, sym, num, den)
    for pos, ch in enumerate(text):
        if ch == "÷" and division_symbols:
            pass
        elif ch == "/" and slash_fractions:
            if pos + 1 < len(text) and text[pos + 1] == "/":
                continue
            if pos > 0 and text[pos - 1] == "/":
                continue
            if text[max(0, pos - 2):pos + 1] in (" * ",):
                continue
        else:
            continue
        left = _scan_operand_left(text, pos)
        right = _scan_operand_right(text, pos)
        num = _strip_outer_parens(text[left:pos])
        den = _strip_outer_parens(text[pos + 1:right])
        if not num or not den:
            continue
        if ch == "/" and not _valid_slash_fraction(text, pos, left, right):
            continue
        # Do not swallow an already-created markup token into an operand.
        if "\\frac" in text[left:right]:
            continue
        num_nested = _rewrite_fractions(
            num, division_symbols=division_symbols, slash_fractions=slash_fractions
        )
        den_nested = _rewrite_fractions(
            den, division_symbols=division_symbols, slash_fractions=slash_fractions
        )
        candidates.append((left, right, pos, ch, f"\\frac{{{num_nested}}}{{{den_nested}}}"))

    if not candidates:
        return text
    # Prefer the widest / outermost operator first; nested operators inside its
    # operands are converted recursively when the replacement is built.
    candidates.sort(key=lambda item: (-(item[1] - item[0]), item[2]))
    selected: list[tuple[int, int, int, str, str]] = []
    for item in candidates:
        if any(not (item[1] <= chosen[0] or item[0] >= chosen[1]) for chosen in selected):
            continue
        selected.append(item)
    selected.sort(key=lambda item: item[0])
    out = []
    cursor = 0
    for left, right, _pos, _ch, repl in selected:
        out.append(text[cursor:left])
        out.append(repl)
        cursor = right
    out.append(text[cursor:])
    return "".join(out)


@dataclass
class TextNode:
    text: str


@dataclass
class FracNode:
    num: list
    den: list


@dataclass
class RadicalNode:
    body: list


@dataclass
class ScriptNode:
    kind: str  # "sup" | "sub"
    body: list


def _read_group(text: str, start: int) -> tuple[str, int] | None:
    """Read a balanced {...} group starting at text[start] == '{'."""
    if start >= len(text) or text[start] != "{":
        return None
    depth = 0
    for idx in range(start, len(text)):
        if text[idx] == "{":
            depth += 1
        elif text[idx] == "}":
            depth -= 1
            if depth == 0:
                return text[start + 1:idx], idx + 1
    return None


def _read_script_arg(text: str, start: int) -> tuple[str, int] | None:
    """Read the argument after ^ or _; returns (raw markup, next index)."""
    n = len(text)
    i = start
    if i >= n:
        return None
    if text[i] == "{":
        return _read_group(text, i)
    if text[i] in OPEN_BRACKETS:
        close = _matching_close(text, i)
        if close is None:
            return None
        return text[i + 1:close], close + 1
    if text[i] == "√":
        j = i + 1
        if j < n and text[j] in OPEN_BRACKETS:
            close = _matching_close(text, j)
            if close is None:
                return None
            return text[i:close + 1], close + 1
        if j < n:
            return text[i:j + 1], j + 1
    # Signed single token, e.g. e^-x or 10^-3 (math figures mostly use Unicode).
    if text[i] in "+-−":
        if i + 1 < n:
            m = re.match(r"[+-−]\d+(?:\.\d+)?", text[i:])
            if m:
                return m.group(0), i + len(m.group(0))
            return text[i:i + 2], i + 2
        return None
    # Unbraced numeric scripts such as 2^1.4, 2^0.4 or a longer exponent.
    if text[i].isdigit():
        m = re.match(r"\d+(?:\.\d+)?", text[i:])
        if m:
            return m.group(0), i + len(m.group(0))
    # Unbraced alphabetic subscripts such as x_max, T_b, k_max.
    if text[i].isalpha() and text[i].isascii():
        m = re.match(r"[A-Za-z]+(?:_?[A-Za-z0-9]+)?", text[i:])
        if m:
            return m.group(0), i + len(m.group(0))
    return text[i], i + 1


def _parse_fragment(text: str) -> list:
    nodes: list = []
    buf: list[str] = []
    n = len(text)
    i = 0
    while i < n:
        c = text[i]
        if text.startswith("\\frac", i) or text.startswith("\\sqrt", i):
            is_frac = text.startswith("\\frac", i)
            j = i + 5
            g1 = _read_group(text, j)
            if g1 is not None:
                if is_frac:
                    g2 = _read_group(text, g1[1])
                    if g2 is not None:
                        if buf:
                            nodes.append(TextNode("".join(buf)))
                            buf = []
                        nodes.append(FracNode(_parse_fragment(g1[0]), _parse_fragment(g2[0])))
                        i = g2[1]
                        continue
                else:
                    if buf:
                        nodes.append(TextNode("".join(buf)))
                        buf = []
                    nodes.append(RadicalNode(_parse_fragment(g1[0])))
                    i = g1[1]
                    continue
        if c in "^_":
            arg = _read_script_arg(text, i + 1)
            if arg is not None:
                if buf:
                    nodes.append(TextNode("".join(buf)))
                    buf = []
                raw, next_i = arg
                nodes.append(ScriptNode("sup" if c == "^" else "sub", _parse_fragment(raw)))
                i = next_i
                continue
        if c == "√" and i + 1 < n and text[i + 1] in OPEN_BRACKETS:
            close = _matching_close(text, i + 1)
            if close is not None:
                if buf:
                    nodes.append(TextNode("".join(buf)))
                    buf = []
                nodes.append(RadicalNode(_parse_fragment(text[i + 2:close])))
                i = close + 1
                continue
        buf.append(c)
        i += 1
    if buf:
        nodes.append(TextNode("".join(buf)))
    return _merge_text_nodes(nodes)


def _merge_text_nodes(nodes: list) -> list:
    merged: list = []
    for node in nodes:
        if isinstance(node, TextNode) and merged and isinstance(merged[-1], TextNode):
            merged[-1] = TextNode(merged[-1].text + node.text)
        else:
            merged.append(node)
    return merged


# ---------------------------------------------------------------------------
# Width estimation
# ---------------------------------------------------------------------------

_WIDTH_CACHE: dict[tuple[str, str, float, bool], float] = {}


# Advance widths measured in Chromium across the site's font stacks (Segoe UI,
# Microsoft YaHei, Cambria Math), with a 2% safety margin.  Using the widest
# stack avoids text running into a following fraction or pill edge.
_GLYPH_WIDTHS = {
    '0': 0.632, '1': 0.632, '2': 0.632, '3': 0.632, '4': 0.632, '5': 0.632,
    '6': 0.632, '7': 0.632, '8': 0.632, '9': 0.632, ' ': 0.306, '!': 0.357,
    '"': 0.530, '#': 0.653, '$': 0.632, '%': 0.949, '&': 0.928, "'": 0.316,
    '(': 0.428, ')': 0.428, '*': 0.500, '+': 0.775, ',': 0.296, '-': 0.449,
    '.': 0.296, '/': 0.500, ':': 0.296, ';': 0.296, '<': 0.775, '=': 0.775,
    '>': 0.775, '?': 0.490, '@': 1.051, 'A': 0.765, 'B': 0.694, 'C': 0.683,
    'D': 0.806, 'E': 0.592, 'F': 0.571, 'G': 0.785, 'H': 0.836, 'I': 0.347,
    'J': 0.479, 'K': 0.704, 'L': 0.561, 'M': 1.051, 'N': 0.867, 'O': 0.836,
    'P': 0.673, 'Q': 0.836, 'R': 0.714, 'S': 0.612, 'T': 0.643, 'U': 0.796,
    'V': 0.724, 'W': 1.080, 'X': 0.714, 'Y': 0.663, 'Z': 0.663, '[': 0.398,
    '\\': 0.500, ']': 0.398, '^': 0.775, '_': 0.459, '`': 0.337, 'a': 0.592,
    'b': 0.683, 'c': 0.530, 'd': 0.673, 'e': 0.592, 'f': 0.418, 'g': 0.673,
    'h': 0.663, 'i': 0.306, 'j': 0.306, 'k': 0.612, 'l': 0.306, 'm': 1.000,
    'n': 0.663, 'o': 0.673, 'p': 0.683, 'q': 0.673, 'r': 0.428, 's': 0.500,
    't': 0.418, 'u': 0.663, 'v': 0.592, 'w': 0.867, 'x': 0.592, 'y': 0.581,
    'z': 0.520, '{': 0.398, '|': 0.347, '}': 0.398, '~': 0.775, '−': 0.775,
    '×': 0.775, '÷': 0.775, '·': 0.449, '±': 0.775, '∓': 1.020, '≤': 0.775,
    '≥': 0.775, '≠': 0.775, '≈': 0.775, '⇒': 1.020, '⇔': 1.061, '→': 1.020,
    '←': 1.020, '↔': 0.938, '∞': 0.898, '∝': 0.898, '√': 0.714, '∑': 0.724,
    '∏': 0.867, '∫': 0.632, '∂': 0.632, 'Δ': 0.765, 'Ω': 0.847, 'α': 0.694,
    'β': 0.673, 'γ': 0.622, 'δ': 0.673, 'ε': 0.510, 'ζ': 0.510, 'η': 0.673,
    'θ': 0.673, 'ι': 0.357, 'κ': 0.622, 'λ': 0.602, 'μ': 0.683, 'ν': 0.602,
    'ξ': 0.520, 'ο': 0.673, 'π': 0.755, 'ρ': 0.673, 'σ': 0.673, 'τ': 0.602,
    'υ': 0.673, 'φ': 0.816, 'χ': 0.612, 'ψ': 0.867, 'ω': 0.918, 'Γ': 0.561,
    'Θ': 0.836, 'Λ': 0.755, 'Ξ': 0.602, 'Π': 0.836, 'Σ': 0.622, 'Φ': 0.887,
    'Ψ': 0.908, '′': 0.316, '″': 0.530, '°': 0.418, '℃': 1.020,
    '⊥': 1.020, '∥': 0.775, '∠': 0.714, '△': 0.857,
}


def _char_width(ch: str, bold: bool) -> float:
    code = ord(ch)
    if code < 128 and ASCII_WIDTHS:
        table = ASCII_WIDTHS.get(_ACTIVE_STACK, {}).get("bold" if bold else "regular", {})
        measured = table.get(ch)
        if measured is not None:
            return measured
    measured = _GLYPH_WIDTHS.get(ch)
    if measured is not None and code >= 128:
        return measured
    if ch in "\u00a0\u2009":
        return 0.306 if ch == "\u00a0" else 0.18
    if code >= 0x2E80 or ch in "（），。；：、“”‘’！？【】《》":
        return 1.0
    if code in range(0x2070, 0x209F):
        return 0.42
    if ch.isalpha():
        return 0.62
    if code > 127:
        return 0.66
    return 0.60


def _visual_char_width(ch: str, bold: bool) -> float:
    code = ord(ch)
    if ch == " ":
        return 0.28
    if code >= 0x2E80 or ch in "（），。；：、“”‘’！？【】《》→←⇒⇔≤≥≈≠±×÷·−∞":
        if ch in "→←⇒⇔≤≥≈≠±×÷·−∞":
            return 0.68
        return 1.0 if not bold else 1.02
    if code in range(0x2070, 0x209F) or ch in "′'":
        return 0.40
    if ch in "ilI.,:;!|":
        return 0.28
    if ch in "()[]{}":
        return 0.34
    if ch in "MW@#%&":
        return 0.88
    if ch.isdigit():
        return 0.585
    if ch.isupper():
        return 0.66 if bold else 0.64
    if ch.isalpha():
        if ch in "mw":
            return 0.78
        return 0.56 if bold else 0.53
    if ch in "+-=/<>":
        return 0.65
    if code > 127:
        return 0.64
    return 0.56


def estimate_visual_width(text: str, size: float, bold: bool = False) -> float:
    """Approximate rendered width for auditing existing SVG labels.

    Plain labels across the site use varied font stacks; this mid-range model
    avoids over-flagging while the richer layout model above stays conservative.
    """
    return sum(_visual_char_width(ch, bold) for ch in text) * size


def estimate_width(text: str, size: float, bold: bool = False) -> float:
    key = (_ACTIVE_STACK, text, size, bold)
    cached = _WIDTH_CACHE.get(key)
    if cached is not None:
        return cached
    total = sum(_char_width(ch, bold) for ch in text) * size
    _WIDTH_CACHE[key] = total
    return total


def _script_size(size: float) -> float:
    if size >= 18.0:
        return max(14.0, size * 0.70)
    return max(11.0, size * 0.68)


def _frac_size(size: float) -> float:
    if size >= 28.0:
        return size * 0.72
    if size >= 22.0:
        return size * 0.80
    return max(14.5, size * 0.86)


def _frac_metrics(size: float) -> tuple[float, float, float, float, float]:
    """Return (child_size, pad, axis_above, num_raise, den_lower)."""
    fsz = _frac_size(size)
    pad = max(2.2, size * (0.13 if size >= 22.0 else 0.16))
    if size >= 28.0:
        return fsz, pad, size * 0.22, size * 0.16, fsz * 0.70
    if size >= 22.0:
        return fsz, pad, size * 0.24, size * 0.18, fsz * 0.72
    return fsz, pad, size * 0.30, size * 0.22, fsz * 0.76


def _nodes_width(nodes: Sequence, size: float, bold: bool) -> float:
    total = 0.0
    for node in nodes:
        if isinstance(node, TextNode):
            total += estimate_width(node.text, size, bold)
        elif isinstance(node, FracNode):
            fsz, pad, _axis, _raise, _lower = _frac_metrics(size)
            total += max(_nodes_width(node.num, fsz, bold), _nodes_width(node.den, fsz, bold)) + 2 * pad
        elif isinstance(node, RadicalNode):
            total += size * 0.70 + _nodes_width(node.body, size, bold) + size * 0.14
        elif isinstance(node, ScriptNode):
            ssz = _script_size(size)
            total += _nodes_width(node.body, ssz, bold) + size * 0.05
    return total


def _node_ascent(node, size: float, bold: bool) -> float:
    if isinstance(node, TextNode):
        return size * 0.80
    if isinstance(node, FracNode):
        fsz, _pad, axis, num_raise, _lower = _frac_metrics(size)
        return axis + num_raise + fsz * 0.76
    if isinstance(node, RadicalNode):
        return size * 0.88
    if isinstance(node, ScriptNode):
        ssz = _script_size(size)
        if node.kind == "sup":
            return size * 0.42 + max((_node_ascent(n, ssz, bold) for n in node.body), default=ssz * 0.8)
        return size * 0.72
    return size * 0.80


@dataclass
class RenderStyle:
    size: float
    fill: str
    weight: str | None
    font_family: str
    italic: bool = False
    opacity: float | str | None = None
    extra_text_attrs: tuple[tuple[str, str], ...] = ()
    halo: str | None = None
    halo_width: float = 4.0

    @property
    def bold(self) -> bool:
        return str(self.weight or "").lower() in {"bold", "bolder", "600", "700", "800", "900"}


def _style_string(style: RenderStyle) -> str:
    attrs = [f'fill="{style.fill}"']
    if style.font_family:
        attrs.append(f'font-family="{style.font_family}"')
    if style.weight:
        attrs.append(f'font-weight="{style.weight}"')
    if style.italic:
        attrs.append('font-style="italic"')
    for key, value in style.extra_text_attrs:
        if key not in {"fill", "font-family", "font-weight", "font-style", "font-size", "x", "y", "text-anchor"}:
            attrs.append(f'{key}="{value}"')
    return " ".join(attrs)


def _script_shift(kind: str, size: float) -> float:
    return -size * 0.42 if kind == "sup" else size * 0.24


def _emit_nodes(
    nodes: Sequence,
    left: float,
    baseline: float,
    size: float,
    style: RenderStyle,
    out: list[str],
) -> None:
    cursor = left
    bold = style.bold
    for node in nodes:
        if isinstance(node, TextNode):
            if node.text:
                out.append(
                    f'<text x="{_fmt(cursor)}" y="{_fmt(baseline)}" '
                    f'font-size="{_fmt(size)}" xml:space="preserve">{_xml_escape(node.text)}</text>'
                )
            cursor += estimate_width(node.text, size, bold)
        elif isinstance(node, FracNode):
            fsz, pad, axis_off, num_raise, den_lower = _frac_metrics(size)
            num_w = _nodes_width(node.num, fsz, bold)
            den_w = _nodes_width(node.den, fsz, bold)
            width = max(num_w, den_w) + 2 * pad
            axis_y = baseline - axis_off
            num_base = axis_y - num_raise
            den_base = axis_y + den_lower
            _emit_nodes(node.num, cursor + (width - num_w) / 2, num_base, fsz, style, out)
            _emit_nodes(node.den, cursor + (width - den_w) / 2, den_base, fsz, style, out)
            bar_sw = max(1.35, size * 0.07)
            x1, x2 = cursor + pad * 0.25, cursor + width - pad * 0.25
            if style.halo:
                out.append(
                    f'<line x1="{_fmt(x1)}" y1="{_fmt(axis_y)}" x2="{_fmt(x2)}" y2="{_fmt(axis_y)}" '
                    f'stroke="{style.halo}" stroke-width="{_fmt(bar_sw + 2 * style.halo_width)}" '
                    f'stroke-linecap="round" opacity="0.86"/>'
                )
            out.append(
                f'<line x1="{_fmt(x1)}" y1="{_fmt(axis_y)}" x2="{_fmt(x2)}" y2="{_fmt(axis_y)}" '
                f'stroke="{style.fill}" stroke-width="{_fmt(bar_sw)}" stroke-linecap="round"/>'
            )
            cursor += width
        elif isinstance(node, ScriptNode):
            ssz = _script_size(size)
            shift = _script_shift(node.kind, size)
            arg_w = _nodes_width(node.body, ssz, bold)
            _emit_nodes(node.body, cursor + size * 0.005, baseline + shift, ssz, style, out)
            cursor += arg_w + size * 0.015
        elif isinstance(node, RadicalNode):
            body_w = _nodes_width(node.body, size, bold)
            glyph_w = size * 0.70
            total = glyph_w + body_w + size * 0.14
            body_ascent = max((_node_ascent(n, size, bold) for n in node.body), default=size * 0.8)
            bar_y = baseline - max(size * 0.80, body_ascent + size * 0.06)
            x0 = cursor
            d = (
                f"M {_fmt(x0 + size * 0.02)} {_fmt(baseline - size * 0.28)} "
                f"L {_fmt(x0 + size * 0.17)} {_fmt(baseline - size * 0.24)} "
                f"L {_fmt(x0 + size * 0.36)} {_fmt(baseline + size * 0.02)} "
                f"L {_fmt(x0 + size * 0.60)} {_fmt(bar_y)} "
                f"L {_fmt(x0 + total)} {_fmt(bar_y)}"
            )
            sw = max(1.35, size * 0.065)
            if style.halo:
                out.append(
                    f'<path d="{d}" fill="none" stroke="{style.halo}" '
                    f'stroke-width="{_fmt(sw + 2 * style.halo_width)}" stroke-linecap="round" '
                    f'stroke-linejoin="round" opacity="0.86"/>'
                )
            out.append(
                f'<path d="{d}" fill="none" stroke="{style.fill}" '
                f'stroke-width="{_fmt(sw)}" stroke-linecap="round" stroke-linejoin="round"/>'
            )
            _emit_nodes(node.body, x0 + glyph_w, baseline, size, style, out)
            cursor += total
    # cursor is returned implicitly via width calculations in callers


def rich_width(
    text: str,
    size: float,
    *,
    bold: bool = False,
    slash_fractions: bool = False,
    font_family: str = DEFAULT_FONT,
) -> float:
    """Estimated advance width after typographic math layout (for box sizing)."""
    global _ACTIVE_STACK
    previous = _ACTIVE_STACK
    _ACTIVE_STACK = _font_stack(font_family)
    try:
        rewritten = _rewrite_fractions(
            text, division_symbols=True, slash_fractions=slash_fractions
        )
        return _nodes_width(_parse_fragment(rewritten), size, bold)
    finally:
        _ACTIVE_STACK = previous


def has_rich_math(text: str, *, slash_fractions: bool = False) -> bool:
    rewritten = _rewrite_fractions(
        text, division_symbols=True, slash_fractions=slash_fractions
    )
    if rewritten != text:
        return True
    return any(not isinstance(n, TextNode) for n in _parse_fragment(rewritten))


def render_math_text(
    text: str,
    *,
    x: float,
    y: float,
    size: float = 22.0,
    fill: str = "#1b2b45",
    weight: str | None = None,
    anchor: str = "start",
    font_family: str = DEFAULT_FONT,
    italic: bool = False,
    opacity: float | str | None = None,
    extra_text_attrs: dict[str, str] | None = None,
    halo: str | None = None,
    halo_width: float = 4.0,
    division_symbols: bool = True,
    slash_fractions: bool = False,
    force_rich: bool = False,
) -> str:
    """Render one line of mixed prose/math text as SVG.

    Plain labels keep the caller's normal ``<text>`` shape when no rich
    construct is present.  Labels with fractions, scripts or radicals are
    returned as a ``<g>`` containing absolutely positioned text/path/line
    primitives.
    """
    global _ACTIVE_STACK
    _ACTIVE_STACK = _font_stack(font_family)
    rewritten = _rewrite_fractions(
        text, division_symbols=division_symbols, slash_fractions=slash_fractions
    )
    nodes = _parse_fragment(rewritten)
    rich_needed = (
        force_rich
        or rewritten != text
        or any(not isinstance(n, TextNode) for n in nodes)
    )
    if not rich_needed and not isinstance(nodes[0] if nodes else None, FracNode):
        # Keep simple labels in the exact compact shape callers already emit.
        weight_attr = f' font-weight="{weight}"' if weight else ""
        italic_attr = ' font-style="italic"' if italic else ""
        opacity_attr = "" if opacity in (None, 1, 1.0, "1") else f' opacity="{opacity}"'
        halo_attr = ""
        if halo:
            halo_attr = (
                f' paint-order="stroke" stroke="{halo}" stroke-width="{_fmt(halo_width)}" '
                'stroke-linejoin="round"'
            )
        escaped = _xml_escape(text)
        return (
            f'<text x="{_fmt(x)}" y="{_fmt(y)}" font-size="{_fmt(size)}" fill="{fill}"'
            f'{weight_attr}{italic_attr} text-anchor="{anchor}" font-family="{font_family}"'
            f'{opacity_attr}{halo_attr}>{escaped}</text>'
        )

    style = RenderStyle(
        size=size,
        fill=fill,
        weight=weight,
        font_family=font_family,
        italic=italic,
        opacity=opacity,
        extra_text_attrs=tuple((extra_text_attrs or {}).items()),
        halo=halo,
        halo_width=halo_width,
    )
    # Preserve explicit spaces around inline math; parse_fragment merged text
    # nodes and xml:space="preserve" protects them in each emitted run.
    total_w = _nodes_width(nodes, size, style.bold)
    if anchor == "middle":
        left = x - total_w / 2
    elif anchor == "end":
        left = x - total_w
    else:
        left = x
    children: list[str] = []
    _emit_nodes(nodes, left, y, size, style, children)
    group_attrs = [f'data-math="rich"', f'data-math-base-size="{_fmt(size)}"', f'{_style_string(style)}']
    if opacity not in (None, 1, 1.0, "1"):
        group_attrs.append(f'opacity="{opacity}"')
    if halo:
        group_attrs.append(
            f'paint-order="stroke" stroke="{halo}" stroke-width="{_fmt(halo_width)}" stroke-linejoin="round"'
        )
    aria = _xml_escape(text).replace('"', "&quot;")
    return f'<g {" ".join(group_attrs)} aria-label="{aria}">{"".join(children)}</g>'
