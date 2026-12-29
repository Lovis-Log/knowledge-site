import { parseScene } from "./study-blocks";

// Scan whole fenced blocks so literal examples inside C++/text stay opaque.
// A block quote ending also ends its code block, never the following prose.
export function* studyFences(lines: readonly string[]) {
  const split = (line: string) => {
    const prefix = /^(?: {0,3}>[ \t]?)+/.exec(line)?.[0] ?? "";
    return { depth: prefix.split(">").length - 1, body: line.slice(prefix.length) };
  };
  for (let i = 0; i < lines.length; i++) {
    const { depth, body } = split(lines[i]);
    const open = /^ {0,3}(\x60{3,}|~{3,})[ \t]*(.*)$/.exec(body);
    if (!open || (open[1][0] === "\x60" && open[2].includes("\x60"))) continue;
    const interactive = /^interactive(?:\s|$)/.test(open[2]);
    const start = i;
    const content: string[] = [];
    let closed = false;
    for (++i; i < lines.length; i++) {
      const line = split(lines[i]);
      if (line.depth !== depth) break;
      const close = /^ {0,3}(\x60+|~+)\s*$/.exec(line.body);
      if (close?.[1].startsWith(open[1])) { closed = true; i++; break; }
      if (interactive) content.push(line.body);
    }
    const spec = interactive && closed && open[2].trim() === "interactive" ? parseScene(content.join("\n")) : undefined;
    yield { start, end: i, interactive, spec };
    i--;
  }
}
