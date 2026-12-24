import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

test("the compact header keeps control sizes and moves reading offsets with --header-h", async () => {
  const css = await readFile("app/globals.css", "utf8");
  const campus = await readFile("app/campus-notes.css", "utf8");

  assert.match(css, /:root \{[^}]*--header-h:\s*54px;/s);
  assert.match(css, /@media \(max-width: 767px\) \{\s*:root \{\s*--header-h:\s*52px;/);
  assert.match(css, /--header-h:\s*3\.125rem/);
  assert.doesNotMatch(css, /--header-h:\s*(?:62px|58px|3\.875rem)/);
  assert.match(css, /body \{[^}]*padding-top: var\(--header-h\);/s);
  assert.match(css, /\.site-header \{[^}]*height: var\(--header-h\);/s);

  // Sticky outline and anchor targets keep the same breathing room under the bar.
  assert.match(css, /\.toc-rail \{[^}]*top: calc\(var\(--header-h\) \+ 28px\);[^}]*max-height: calc\(100vh - var\(--header-h\) - 52px\);/s);
  assert.match(css, /\.prose h2 \{[^}]*scroll-margin-top: calc\(var\(--header-h\) \+ 28px\);/s);
  assert.match(css, /\.prose h3 \{[^}]*scroll-margin-top: calc\(var\(--header-h\) \+ 28px\);/s);
  assert.match(campus, /\[data-reading-preset="campus-notes"\] \.prose h4 \{[^}]*scroll-margin-top: calc\(var\(--header-h\) \+ 28px\);/s);
  assert.doesNotMatch(css, /scroll-margin-top: 96px/);
  assert.doesNotMatch(campus, /scroll-margin-top: 96px/);

  // Narrowing only trims vertical whitespace; icons and hit areas keep their size.
  assert.match(css, /\.brand__mark \{[^}]*width: 30px;[^}]*height: 30px;/s);
  assert.match(css, /\.site-nav > a,\s*\.site-nav \.site-nav__destination \{[^}]*padding: 6px 12px;/s);
  assert.match(css, /\.site-nav__account \{[^}]*min-width: 44px;[^}]*min-height: 44px;/s);
  assert.match(css, /\.donate__trigger \{[^}]*width: 28px;[^}]*height: 28px;/s);
});
