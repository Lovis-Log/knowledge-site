const bigOperators = new Set(["sum", "prod", "lim", "bigcup", "bigcap", "coprod", "bigoplus", "bigotimes"]);
const textCommands = new Set(["text", "textrm", "textbf", "textit", "mathrm", "operatorname", "mbox"]);

function skipSpaces(tex: string, index: number) {
  while (index < tex.length && (tex[index] === " " || tex[index] === "\t" || tex[index] === "\n" || tex[index] === "\r")) {
    index++;
  }
  return index;
}

/**
 * Enhance inline math so top-level fractions render at comfortable display size
 * (`\dfrac`) and large operators (`\sum`, `\prod`, `\lim`, etc.) with bounds
 * stack their limits cleanly above and below, while keeping fractions inside
 * superscripts/subscripts compact and leaving explicit `\nolimits` untouched.
 */
export function enhanceInlineMath(tex: string): string {
  if (!tex.includes("\\frac") && !/\\(?:sum|prod|lim|bigcup|bigcap|coprod|bigoplus|bigotimes)(?![a-zA-Z])/.test(tex)) {
    return tex;
  }

  let out = "";
  let i = 0;
  // Stack tracks whether each open `{` belongs to a script (`^`/`_`), text command, or normal group.
  const groupStack: ("script" | "text" | "normal")[] = [];
  let scriptDepth = 0;
  let textDepth = 0;
  let nextGroupKind: "script" | "text" | null = null;
  let pendingSingleScript = false;

  while (i < tex.length) {
    const ch = tex[i];

    if (ch === "^" || ch === "_") {
      out += ch;
      i++;
      const next = skipSpaces(tex, i);
      if (tex[next] === "{") {
        nextGroupKind = "script";
      } else {
        pendingSingleScript = true;
      }
      continue;
    }

    if (ch === "{") {
      const kind = nextGroupKind ?? "normal";
      nextGroupKind = null;
      pendingSingleScript = false;
      groupStack.push(kind);
      if (kind === "script") scriptDepth++;
      if (kind === "text") textDepth++;
      out += ch;
      i++;
      continue;
    }

    if (ch === "}") {
      const kind = groupStack.pop();
      if (kind === "script") scriptDepth = Math.max(0, scriptDepth - 1);
      if (kind === "text") textDepth = Math.max(0, textDepth - 1);
      out += ch;
      i++;
      continue;
    }

    if (ch === "\\") {
      let end = i + 1;
      if (end < tex.length && /[a-zA-Z]/.test(tex[end])) {
        while (end < tex.length && /[a-zA-Z]/.test(tex[end])) end++;
      } else if (end < tex.length) {
        end++;
      }
      const cmd = tex.slice(i + 1, end);
      const inScript = scriptDepth > 0 || pendingSingleScript;
      pendingSingleScript = false;

      if (textCommands.has(cmd)) {
        const next = skipSpaces(tex, end);
        if (tex[next] === "{") nextGroupKind = "text";
        out += tex.slice(i, end);
        i = end;
        continue;
      }

      if (textDepth === 0 && !inScript) {
        if (cmd === "frac") {
          out += "\\dfrac";
          i = end;
          continue;
        }
        if (bigOperators.has(cmd)) {
          const next = skipSpaces(tex, end);
          const hasExplicitLimits = tex.startsWith("\\limits", next) || tex.startsWith("\\nolimits", next);
          const hasScript = tex[next] === "_" || tex[next] === "^";
          out += hasScript && !hasExplicitLimits ? `\\${cmd}\\limits` : tex.slice(i, end);
          i = end;
          continue;
        }
      }

      out += tex.slice(i, end);
      i = end;
      continue;
    }

    if (ch !== " " && ch !== "\t" && ch !== "\n" && ch !== "\r") {
      pendingSingleScript = false;
      if (nextGroupKind) nextGroupKind = null;
    }

    out += ch;
    i++;
  }

  return out;
}

export function escapeXmlText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
