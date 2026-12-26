import type { Element, ElementContent, Root } from "hast";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import latex from "highlight.js/lib/languages/latex";
import markdown from "highlight.js/lib/languages/markdown";
import plaintext from "highlight.js/lib/languages/plaintext";
import python from "highlight.js/lib/languages/python";
import rust from "highlight.js/lib/languages/rust";
import shell from "highlight.js/lib/languages/shell";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

// Register only the curated language set used across the site and reader
// annotations once at module load, instead of shipping all 37+ lowlight
// common languages (Fortran, Ruby, PHP, etc.) and re-registering per render.
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("c", c);
hljs.registerLanguage("cpp", cpp);
hljs.registerLanguage("css", css);
hljs.registerLanguage("diff", diff);
hljs.registerLanguage("go", go);
hljs.registerLanguage("java", java);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("latex", latex);
hljs.registerLanguage("markdown", markdown);
hljs.registerLanguage("plaintext", plaintext);
hljs.registerLanguage("python", python);
hljs.registerLanguage("rust", rust);
hljs.registerLanguage("shell", shell);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("yaml", yaml);

function decodeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (entity) => {
    switch (entity) {
      case "&amp;": return "&";
      case "&lt;": return "<";
      case "&gt;": return ">";
      case "&quot;": return '"';
      default: return "'";
    }
  });
}

function hljsHtmlToHast(html: string): ElementContent[] {
  const root: ElementContent[] = [];
  const stack: ElementContent[][] = [root];
  const tokenPattern = /<span class="([^"]+)">|<\/span>|[^<]+/g;
  for (const match of html.matchAll(tokenPattern)) {
    const token = match[0];
    if (match[1] !== undefined) {
      const element: Element = {
        type: "element",
        tagName: "span",
        properties: { className: match[1].split(/\s+/).filter(Boolean) },
        children: [],
      };
      stack[stack.length - 1].push(element);
      stack.push(element.children);
    } else if (token === "</span>") {
      if (stack.length > 1) stack.pop();
    } else {
      stack[stack.length - 1].push({ type: "text", value: decodeEntities(token) });
    }
  }
  return root;
}

function readNodeText(node: ElementContent | Element): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(readNodeText).join("");
  return "";
}

function extractLanguage(classNames: unknown): string | false | undefined {
  if (!Array.isArray(classNames)) return undefined;
  let lang: string | undefined;
  for (const item of classNames) {
    const name = String(item);
    if (name === "no-highlight" || name === "nohighlight") return false;
    if (!lang && name.startsWith("language-")) lang = name.slice(9);
    else if (!lang && name.startsWith("lang-")) lang = name.slice(5);
  }
  return lang;
}

function walkTree(node: Root | Element) {
  for (const child of node.children) {
    if (child.type !== "element") continue;
    if (child.tagName === "pre") {
      const code = child.children.find(
        (item): item is Element => item.type === "element" && item.tagName === "code",
      );
      if (code) {
        const lang = extractLanguage(code.properties?.className);
        if (lang && hljs.getLanguage(lang)) {
          const classes = Array.isArray(code.properties?.className)
            ? [...code.properties.className]
            : [];
          if (!classes.includes("hljs")) classes.unshift("hljs");
          code.properties = { ...code.properties, className: classes };
          const text = readNodeText(code);
          const highlighted = hljs.highlight(text, { language: lang, ignoreIllegals: true }).value;
          const hast = hljsHtmlToHast(highlighted);
          if (hast.length > 0) code.children = hast;
        }
      }
      continue;
    }
    walkTree(child);
  }
}

export function rehypeCodeHighlight() {
  return (tree: Root) => {
    walkTree(tree);
  };
}
