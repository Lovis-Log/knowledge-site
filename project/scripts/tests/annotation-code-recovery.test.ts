import { test } from "node:test";
import assert from "node:assert/strict";
import { unified } from "unified";
import remarkParse from "remark-parse";
import { recoverUnfencedCode } from "../../lib/annotation-code-recovery";

const legacy = [
  "#include <iostream>",
  "using namespace std;",
  "",
  "int main(){int T; cin>>T; while(T--){int price[7]; for(int i = 0; i<7; i++){cin >> price[i];}",
  "",
  "    int minprice = price[0]; // 直接用第 1 天价格初始化，不用哨兵值",
  "    int maxprofit = 0;",
  "",
  "    for (int i = 1; i < 7; i++) {",
  "        if (price[i] < minprice) {",
  "            minprice = price[i]; // 更新此前见过的最低价",
  "        } else if (price[i] - minprice > maxprofit) {",
  "            maxprofit = price[i] - minprice; // 计算今天卖出的利润",
  "        }",
  "    }",
  "",
  "    cout << maxprofit << endl;",
  "}",
  "return 0;",
  "}",
].join("\n");

function parse(markdown: string) {
  return unified().use(remarkParse).parse(markdown) as {
    children: { type: string; lang?: string | null; value?: string }[];
  };
}

test("a legacy pasted C++ program becomes one fenced block", () => {
  const recovered = recoverUnfencedCode(legacy);
  assert.ok(recovered.startsWith("```cpp\n"), recovered.slice(0, 40));
  assert.ok(recovered.endsWith("\n```"), recovered.slice(-40));
  // Every stored character survives: indentation, operators, comments, blanks.
  assert.equal(recovered.slice("```cpp\n".length, -"\n```".length), legacy);

  const blocks = parse(recovered).children;
  assert.deepEqual(blocks.map((node) => node.type), ["code"]);
  assert.equal(blocks[0].lang, "cpp");
  assert.equal(blocks[0].value, legacy);
});

test("a trailing newline survives the fence", () => {
  const recovered = recoverUnfencedCode(`${legacy}\n`);
  assert.equal(recovered, `\`\`\`cpp\n${legacy}\n\`\`\`\n`);
});

test("pasted code preserves URLs and punctuation in string literals alongside existing Markdown", () => {
  const code = ["#include <iostream>", "int main() {", '    std::cout << "见 https://example.com。";', "}"].join("\n");
  const source = ["构建方式如下。", "", code, "", "~~~sh", "g++ main.cpp", "~~~"].join("\n");
  const blocks = parse(recoverUnfencedCode(source)).children;
  assert.deepEqual(blocks.map((node) => node.type), ["paragraph", "code", "code"]);
  assert.equal(blocks[1].value, code);
  assert.equal(blocks[2].lang, "sh");
});

test("ordinary Markdown, fences, math and inline code stay untouched", () => {
  const markdown = [
    "## 思路",
    "",
    "- 先读入数据",
    "- 再计算 `minprice`",
    "",
    "```cpp",
    "int main() { return 0; }",
    "```",
    "",
    "行内公式 $a = b$ 与说明。",
    "",
    "| 项目 | 值 |",
    "| --- | --- |",
    "| 价格 | 7 |",
  ].join("\n");
  assert.equal(recoverUnfencedCode(markdown), markdown);
});

test("prose that merely mentions code is not fenced", () => {
  const markdown = [
    "这里用 `cin >> x;` 读入一个整数。",
    "",
    "int main() 是程序入口。",
  ].join("\n");
  assert.equal(recoverUnfencedCode(markdown), markdown);
});

test("a two-line fragment stays as written", () => {
  const markdown = ["int main() {", "    return 0;"].join("\n");
  assert.equal(recoverUnfencedCode(markdown), markdown);
});

test("an indented code block under a list keeps its nesting", () => {
  const markdown = ["- 示例：", "", "    int main() {", "        return 0;", "    }"].join("\n");
  assert.equal(recoverUnfencedCode(markdown), markdown);
});

test("an existing fenced block keeps its own fence and language", () => {
  const markdown = ["```cpp", "int main() {", "    return 0;", "}", "```"].join("\n");
  assert.equal(recoverUnfencedCode(markdown), markdown);
});
