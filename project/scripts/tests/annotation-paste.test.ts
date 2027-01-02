import { test } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { renderToString as renderKatex } from "katex";
import { annotationPaste } from "../../lib/annotation-paste";
import { parseAnnotation } from "../../lib/annotation-format";

const window = new Window();
Object.defineProperty(globalThis, "document", { configurable: true, value: window.document });
test.after(() => { Reflect.deleteProperty(globalThis, "document"); void window.close(); });

type Node = { type: string; value?: string; children?: Node[] };

const parse = (markdown: string): Node =>
  parseAnnotation(markdown) as unknown as Node;

function walk(node: Node, type: string): Node[] {
  const found: Node[] = [];
  if (node.type === type) found.push(node);
  for (const child of node.children ?? []) found.push(...walk(child, type));
  return found;
}

const katex = (tex: string, visual: string, display = false) => {
  const inner = `<span class="katex"><span class="katex-mathml"><math><semantics><annotation encoding="application/x-tex">${tex}</annotation></semantics></math></span><span class="katex-html" aria-hidden="true">${visual}</span></span>`;
  return display ? `<span class="katex-display">${inner}</span>` : inner;
};

const scriptOf = (value: string, top: string) => [
  '<span class="msupsub"><span class="vlist-t vlist-t2"><span class="vlist-r"><span class="vlist" style="height:0.3011em;">',
  `<span style="top:${top};margin-left:0em;margin-right:0.05em;"><span class="pstrut" style="height:2.7em;"></span>`,
  `<span class="sizing reset-size6 size3 mtight"><span class="mord mtight">${value}</span></span></span>`,
  '</span><span class="vlist-s">\u200b</span></span><span class="vlist-r"><span class="vlist" style="height:0.15em;"><span></span></span></span></span></span>',
].join("");

test("plain AI replies turn \\(...\\) and \\[...\\] into remark-math", () => {
  const markdown = annotationPaste(
    "由\\(a^2+b^2=c^2\\)可知\n\\[\\int_0^1 x\\,dx=\\frac12\\]",
    "",
  );

  assert.match(markdown, /\$a\^2\+b\^2=c\^2\$/);
  assert.match(markdown, /^\$\$\\int_0\^1 x\\,dx=\\frac12\$\$$/m);

  const tree = parse(markdown);
  assert.equal(walk(tree, "inlineMath")[0]?.value, "a^2+b^2=c^2");
  assert.equal(walk(tree, "math")[0]?.value, "\\int_0^1 x\\,dx=\\frac12");
});

test("CRLF becomes LF and single newlines survive", () => {
  const markdown = annotationPaste("第一行\r\n第二行\r\n第三行", "");
  assert.equal(markdown, "第一行\n第二行\n第三行");
  // Two trailing spaces are a Markdown hard break, not whitespace to trim.
  assert.equal(annotationPaste("硬换行  \r\n下一行", ""), "硬换行  \n下一行");
});

test("existing Markdown fences and inline code are copied untouched", () => {
  const plain = [
    "说明",
    "",
    "```ts",
    "const bracket = \"\\\\(x\\\\)\";",
    "```",
    "",
    "行内 `\\\\(y\\\\)` 保持原样",
  ].join("\r\n");

  const markdown = annotationPaste(plain, "");
  assert.match(markdown, /```ts\nconst bracket = "\\\\\(x\\\\\)";\n```/);
  assert.match(markdown, /行内 `\\\\\(y\\\\\)` 保持原样/);
  assert.doesNotMatch(markdown, /\$y\$/);

  const nested = annotationPaste("嵌套 ``a`b \\\\(z\\\\)`` 保持", "");
  assert.equal(nested, "嵌套 ``a`b \\\\(z\\\\)`` 保持");
});

test("HTML code blocks come back as fenced code with their language", () => {
  const html = "<p>运行：</p><pre><code class=\"language-python\">print('a`b')</code></pre><p>完成</p>";
  const markdown = annotationPaste("运行：\nprint('a`b')\n完成", html);

  assert.match(markdown, /```python\nprint\('a`b'\)\n```/);
  assert.match(markdown, /运行：/);
  assert.match(markdown, /完成/);
});

test("a KaTeX copy keeps the TeX once and drops the duplicate visual layer", () => {
  const html = `<p>公式 ${katex("E=mc^2", "E=mc2")} 成立</p>`;
  const markdown = annotationPaste("公式 E=mc^2E=mc2 成立", html);

  assert.equal(markdown.split("$E=mc^2$").length - 1, 1, markdown);
  assert.match(markdown, /公式 \$E=mc\^2\$ 成立/);
  assert.doesNotMatch(markdown, /E=mc2/);
  assert.equal(walk(parse(markdown), "inlineMath")[0]?.value, "E=mc^2");
});

test("display KaTeX becomes its own $$ block", () => {
  const html = `<p>求和</p>${katex("\\sum_{i=1}^n i", "∑i=1ni", true)}<p>结束</p>`;
  const markdown = annotationPaste("求和\n∑i=1ni\n结束", html);

  assert.match(markdown, /^\$\$\\sum_\{i=1\}\^n i\$\$$/m);
  assert.equal(walk(parse(markdown), "math")[0]?.value, "\\sum_{i=1}^n i");
});

test("a visual layer without its TeX source rebuilds subscripts on one line", () => {
  const visual = '<span class="katex-html" aria-hidden="true"><span class="base">' +
    '<span class="strut" style="height:0.6444em;"></span>' +
    '<span class="mord">0</span><span class="mrel">&lt;</span>' +
    `<span class="mord"><span class="mord mathnormal">n</span>${scriptOf("1", "-2.55em")}</span>` +
    '<span class="mrel">&lt;</span>' +
    `<span class="mord"><span class="mord mathnormal">n</span>${scriptOf("2", "-2.55em")}</span>` +
    "</span></span>";

  const markdown = annotationPaste("0<\nn\n1\n<\nn\n2", visual);
  assert.equal(markdown, "$0<n_1<n_2$");
  assert.equal(walk(parse(markdown), "inlineMath")[0]?.value, "0<n_1<n_2");
});

test("a source kept on a wrapper wins over the visual layer", () => {
  const visual = '<span data-tex="x^2"><span class="katex-html" aria-hidden="true"><span class="base">' +
    '<span class="mord mathnormal">x</span><span class="mord">2</span></span></span></span>';
  assert.equal(annotationPaste("x 2", visual), "$x^2$");

  const mathml = '<span class="katex-mathml"><math><semantics>' +
    '<annotation encoding="application/x-tex">a+b</annotation><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow>' +
    "</semantics></math></span>";
  assert.equal(annotationPaste("a+b", mathml), "$a+b$");
});

test("web and document MathML retain scripts, roots and fractions without a TeX annotation", () => {
  const math = "<math><mrow><msub><mi>n</mi><mn>1</mn></msub><mo>&lt;</mo>" +
    "<mfrac><msqrt><mi>x</mi></msqrt><msup><mi>y</mi><mn>2</mn></msup></mfrac></mrow></math>";
  assert.equal(annotationPaste("n1…", "<mjx-container><mjx-assistive-mml>" + math +
    "</mjx-assistive-mml></mjx-container>"), "$n_1<\\frac{\\sqrt{x}}{y^2}$");
  assert.equal(annotationPaste("n\n2", '<annotation encoding="application/x-tex">n_2</annotation>'), "$n_2$");
  assert.equal(annotationPaste("n\n2", "<span>n</span><sub>2</sub>"), "n$_2$");
  assert.equal(annotationPaste("n2", "<m:oMath><m:sSub><m:sSubPr></m:sSubPr><m:e><m:r><m:t>n</m:t></m:r></m:e>" +
    "<m:sub><m:r><m:t>2</m:t></m:r></m:sub></m:sSub></m:oMath>"), "$n_2$");
  assert.equal(annotationPaste("甲\n1\n乙\n2", ""), "甲\n1\n乙\n2");
});

test("a browser selection of sibling KaTeX bases doesn't turn into one line per glyph", () => {
  const html = '<span class="base"><span class="mord">0</span><span class="mrel">&lt;</span></span>' +
    '<span class="base"><span class="mord">n</span>' + scriptOf("1", "-2.55em") + "</span>";
  assert.equal(annotationPaste("0<\nn\n1", html), "$0<n_1$");
});

test("a display visual layer without source stays a $$ block", () => {
  const visual = '<span class="katex-display"><span class="katex-html" aria-hidden="true"><span class="base">' +
    `<span class="mord mathnormal">x</span>${scriptOf("2", "-3.06em")}</span></span></span>`;

  const markdown = annotationPaste("x\n2", visual);
  assert.equal(markdown, "$$x^2$$");
  assert.equal(walk(parse(markdown), "math")[0]?.value, "x^2");
});

test("paragraphs, lists and emphasis survive the HTML round trip", () => {
  const html = "<p>第一段</p><p><strong>重点</strong>与<em>强调</em></p><ul><li>甲</li><li>乙</li></ul>";
  const markdown = annotationPaste("第一段\n重点与强调\n甲\n乙", html);

  assert.equal(markdown, "第一段\n\n**重点**与*强调*\n\n- 甲\n- 乙");

  const nested = annotationPaste("甲\n甲一\n乙", "<ul><li>甲<ul><li>甲一</li></ul></li><li>乙</li></ul>");
  assert.equal(nested, "- 甲\n  - 甲一\n- 乙");
});

test("HTML without usable structure falls back to the plain text", () => {
  const plain = "纯文本\n第二行\n\\(x\\)";
  const markdown = annotationPaste(plain, "<span>纯文本</span>");
  assert.equal(markdown, "纯文本\n第二行\n$x$");
  assert.equal(annotationPaste("首行\n下一行", "<div>首行 下一行</div>"), "首行\n下一行");
});

test("scripts, event handlers and images never become markup", () => {
  const html = "<p>安全</p><script>alert(1)</script><img src=\"x\" onerror=\"alert(2)\"><pre><code>&lt;div&gt;</code></pre>";
  const markdown = annotationPaste("安全", html);

  assert.match(markdown, /安全/);
  assert.match(markdown, /```\n<div>\n```/);
  assert.doesNotMatch(markdown, /<script|onerror|<img|<p>/i);
});

test("HTML tables become GFM tables with header, body rows and formatting", () => {
  const html = "<table><caption>价格表</caption><thead><tr><th>项目</th><th>值</th></tr></thead>"
    + `<tbody><tr><td><strong>苹果</strong></td><td>${katex("E=mc^2", "E=mc2")}</td></tr>`
    + "<tr><td><code>a || b</code></td><td>第二行</td></tr></tbody></table>";
  const markdown = annotationPaste("价格表\n项目 值\n苹果 E=mc^2E=mc2\na || b 第二行", html);

  assert.match(markdown, /^价格表$/m);
  assert.match(markdown, /^\| 项目 \| 值 \|$/m);
  assert.match(markdown, /^\| --- \| --- \|$/m);
  assert.match(markdown, /^\| \*\*苹果\*\* \| \$E=mc\^2\$ \|$/m);
  assert.match(markdown, /^\| `a \\\|\\\| b` \| 第二行 \|$/m);
  assert.doesNotMatch(markdown, /<table|<thead|<tr|<td/i);

  const table = walk(parse(markdown), "table")[0]!;
  assert.equal(walk(table, "tableRow").length, 3);
  assert.equal(walk(table, "tableCell").length, 6);
  assert.equal(walk(table, "inlineMath")[0]?.value, "E=mc^2");
  assert.equal(walk(table, "inlineCode")[0]?.value, "a || b");
});

test("table cells keep formulas, pipes, spaces and empty cells aligned", () => {
  const html = "<table><thead><tr><th>表达式</th><th>说明</th><th>代码</th><th>备注</th></tr></thead><tbody>"
    + `<tr><td>${katex("|x|", "∣x∣")}</td><td>a | b</td><td><code>x || y</code></td><td> </td></tr>`
    + `<tr><td>${katex("\\|v\\|", "‖v‖")}</td><td>&nbsp;</td><td></td><td>末尾</td></tr>`
    + "</tbody></table>";
  const markdown = annotationPaste("表达式 说明 代码 备注\n|x| a | b x || y\n‖v‖ 末尾", html);

  assert.match(markdown, /^\| 表达式 \| 说明 \| 代码 \| 备注 \|$/m);
  assert.match(markdown, /^\| --- \| --- \| --- \| --- \|$/m);
  const tree = parse(markdown);
  const rows = walk(tree, "tableRow");
  assert.equal(rows.length, 3);
  for (const row of rows) assert.equal(walk(row, "tableCell").length, 4);
  const body = rows.slice(1);
  const first = body[0]!.children!;
  assert.equal(first[0]!.children![0]?.type, "inlineMath");
  assert.equal(first[0]!.children![0]?.value, "\\vert x\\vert");
  assert.doesNotThrow(() => renderKatex(first[0]!.children![0]!.value!));
  assert.equal(first[1]!.children!.map((node) => node.value).join(""), "a | b");
  assert.equal(first[2]!.children![0]?.type, "inlineCode");
  assert.equal(first[2]!.children![0]?.value, "x || y");
  assert.equal(first[3]!.children!.length, 0);
  const second = body[1]!.children!;
  assert.equal(second[0]!.children![0]?.value, "\\Vert v\\Vert");
  assert.doesNotThrow(() => renderKatex(second[0]!.children![0]!.value!));
  assert.equal(second[1]!.children!.length, 0);
  assert.equal(second[2]!.children!.length, 0);
  assert.equal(second[3]!.children!.map((node) => node.value).join(""), "末尾");
});

test("a headerless table uses its first row and keeps br and safe text in cells", () => {
  const html = "<table><tbody>"
    + "<tr><td>名称</td><td>说明</td></tr>"
    + "<tr><td><p>第一行</p><p>第二行</p></td>"
    + "<td><br>x<script>alert(1)</script><img src=x onerror=alert(2)></td></tr>"
    + "</tbody></table>";
  const markdown = annotationPaste("名称 说明\n第一行 第二行 x", html);

  assert.equal(markdown, "| 名称 | 说明 |\n| --- | --- |\n| 第一行<br>第二行 | <br>x |");
  assert.doesNotMatch(markdown, /<script|onerror|<img|onclick/i);
  const cells = walk(parse(markdown), "tableCell");
  assert.equal(cells.length, 4);
});

test("HTML table column alignment becomes a GFM alignment row", () => {
  const html = "<table><tr><th align=\"left\">左</th><th align=\"center\">中</th><th style=\"text-align:right\">右</th></tr>"
    + "<tr><td>1</td><td>2</td><td>3</td></tr></table>";
  assert.equal(annotationPaste("左 中 右 1 2 3", html), "| 左 | 中 | 右 |\n| :--- | :---: | ---: |\n| 1 | 2 | 3 |");
});

test("array column pipes inside a table formula keep one cell and stay valid TeX", () => {
  const tex = "\\begin{array}{c|c} a & b \\end{array}";
  const html = `<table><tr><th>矩阵</th><th>说明</th></tr><tr><td>${katex(tex, "a b")}</td><td>ok</td></tr></table>`;
  const markdown = annotationPaste("矩阵 说明 a b ok", html);

  assert.match(markdown, /\$\\begin\{array\}\{c\\\|c\} a & b \\end\{array\}\$/);
  const rows = walk(parse(markdown), "tableRow");
  assert.equal(walk(rows[1]!, "tableCell").length, 2);
  const restored = parseAnnotation(markdown);
  assert.equal(walk(restored as unknown as Node, "inlineMath")[0]?.value, tex);
  assert.doesNotThrow(() => renderKatex(tex));
});

test("row and column spans leave blank cells instead of shifting formulas left", () => {
  const html = '<table><tr><th rowspan="2">轴</th><th colspan="2">曲线</th></tr>'
    + '<tr><th>原式</th><th>结果</th></tr><tr><td>x</td><td>y</td><td>z</td></tr></table>';
  assert.equal(annotationPaste("", html), "| 轴 | 曲线 |  |\n| --- | --- | --- |\n|  | 原式 | 结果 |\n| x | y | z |");
});

test("AI paste preserves Gemini data-math, single-line display $$, table/quote math, bold spaces and citation sups", () => {
  // Gemini inline and block data-math attributes.
  const geminiHtml = '<p>由 <span class="math-inline" data-math="\\alpha+\\beta">α+β</span> 得</p>'
    + '<div class="math-block" data-math="\\int_0^1 x\\,dx = \\frac{1}{2}">∫</div>';
  const geminiMd = annotationPaste("由 α+β 得\n∫", geminiHtml);
  assert.match(geminiMd, /\$\\alpha\+\\beta\$/);
  assert.match(geminiMd, /^\$\$\\int_0\^1 x\\,dx = \\frac\{1\}\{2\}\$\$$/m);

  // Standalone single-line $$...$$ becomes a display math block.
  const singleLineDisplay = annotationPaste("结论：\n$$E = mc^2$$\n说明", "");
  assert.match(singleLineDisplay, /^\$\$E = mc\^2\$\$$/m);
  assert.equal(walk(parse(singleLineDisplay), "math")[0]?.value, "E = mc^2");

  // Plain-text \(...\) and \[...\] inside Markdown tables keep cells intact and escape pipes.
  const tablePlain = "| 表达式 | 含义 |\n| --- | --- |\n| \\(|x|\\) | 绝对值 |\n| \\[\\|v\\|\\] | 范数 |";
  const tableMd = annotationPaste(tablePlain, "");
  const rows = walk(parse(tableMd), "tableRow");
  assert.equal(rows.length, 3);
  for (const row of rows) assert.equal(walk(row, "tableCell").length, 2);

  // Blockquote and list \[...\] keep their enclosing structure.
  const quoted = annotationPaste("> \\[a^2 + b^2 = c^2\\]", "");
  assert.equal(quoted, "> $$a^2 + b^2 = c^2$$");

  // HTML <strong> preserves trailing space outside markers; citation <sup>[1]</sup> does not turn into math.
  const rich = annotationPaste("Hello world [1]", "<p><strong>Hello </strong>world<sup>[1]</sup></p>");
  assert.equal(rich, "**Hello** world[1]");
});

test("loose display paragraphs compact single lines and keep multiline TeX tight", () => {
  const tex = "2e = k\\lambda";
  assert.equal(annotationPaste("", "<p>$$</p><p>" + tex + "</p><p>$$</p>"), "$$" + tex + "$$");
  assert.equal(annotationPaste("$$\n\n" + tex + "\n\n$$", ""), "$$" + tex + "$$");
  assert.equal(annotationPaste("$$\n\na\nb\n\n$$", ""), "$$\na\nb\n$$");
  assert.equal(annotationPaste("\\[\na\nb\n\\]", ""), "$$\na\nb\n$$");
  assert.equal(annotationPaste("- \\[a+b\\]", ""), "- $$a+b$$");
});

test("copying lines with rendered KaTeX from CodeMirror preserves exact single line breaks", () => {
  const plain = "第一行 $x+1$\n第二行 $y+2$\n\n第三段";
  const cmHtml =
    `<div class="cm-content"><div class="cm-line">第一行 ${katex("x+1", "x+1")}</div>` +
    `<div class="cm-line">第二行 ${katex("y+2", "y+2")}</div><div class="cm-line"><br></div>` +
    `<div class="cm-line">第三段</div></div>`;
  assert.equal(annotationPaste(plain, cmHtml), plain);
});
