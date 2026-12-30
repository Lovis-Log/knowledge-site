import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { test } from "node:test";
import { bookEnglish } from "../../lib/content-translations";

const PROJECT_DIR = resolve(process.cwd());
const REPO_ROOT = resolve(PROJECT_DIR, "..");
const KNOWLEDGE_SITE = resolve(process.env.KNOWLEDGE_SITE_DIR || join(REPO_ROOT, "Knowledge Site"));

function walkFiles(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full, ext));
    else if (entry.isFile() && extname(entry.name).toLowerCase() === ext) results.push(full);
  }
  return results;
}

function githubSlug(heading: string): string {
  return heading
    .trim()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s+/g, "-");
}

function collectHeadingSlugs(markdown: string): Set<string> {
  const slugs = new Set<string>();
  const counts = new Map<string, number>();
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^#{1,6}\s+(.+?)\s*#*$/.exec(line);
    if (!match) continue;
    const base = githubSlug(match[1]);
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    slugs.add(seen === 0 ? base : `${base}-${seen}`);
  }
  return slugs;
}

function stripNonProse(markdown: string): string {
  return markdown
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/~~~[\s\S]*?~~~/g, "")
    .replace(/\$\$[\s\S]*?\$\$/g, "")
    .replace(/`[^`\n]+`/g, "")
    .replace(/(?<!\\)\$(?!\s)[^$\n]+?(?<!\s)\$/g, "")
    .replace(/\]\((?:[^()\\]|\\.)*\)/g, "]()")
    .replace(/<[^>]+>/g, "");
}

// D-06: Governance single-source-of-truth budget & live relative link / anchor check.
test("D-06: AGENTS.md stays under 10 KB and all governance doc relative links and anchors resolve", () => {
  const agentsPath = join(REPO_ROOT, "AGENTS.md");
  const agentsBytes = statSync(agentsPath).size;
  assert.ok(agentsBytes < 10_240, `AGENTS.md is ${agentsBytes} bytes (limit < 10240)`);

  const docs = [
    join(REPO_ROOT, "AGENTS.md"),
    join(REPO_ROOT, "README.md"),
    join(PROJECT_DIR, "AGENTS.md"),
    join(KNOWLEDGE_SITE, "README.md"),
    join(PROJECT_DIR, "README.md"),
    join(PROJECT_DIR, "RELEASING.md"),
    join(PROJECT_DIR, "backend", "README.md"),
    join(PROJECT_DIR, "docs", "defect-ledger.md"),
    join(PROJECT_DIR, "docs", "cpp-diagram-template.md"),
    join(PROJECT_DIR, "components", "interactive", "README.md"),
  ];
  for (const doc of docs) {
    assert.ok(existsSync(doc), `Missing governance doc: ${relative(REPO_ROOT, doc)}`);
  }

  const headingCache = new Map<string, Set<string>>();
  const headingsOf = (filePath: string) => {
    let set = headingCache.get(filePath);
    if (!set) {
      set = collectHeadingSlugs(readFileSync(filePath, "utf8"));
      headingCache.set(filePath, set);
    }
    return set;
  };

  const broken: string[] = [];
  for (const doc of docs) {
    const content = readFileSync(doc, "utf8").replace(/```[\s\S]*?```/g, "");
    const relDoc = relative(REPO_ROOT, doc).replaceAll("\\", "/");
    if (content.includes("LovisMind 下一阶段/")) {
      broken.push(`${relDoc} -> references untracked vault path "LovisMind 下一阶段/"`);
    }
    for (const match of content.matchAll(/\[[^\]]+\]\((<[^>]+>|[^)\s]+)\)/g)) {
      const rawTarget = match[1].replace(/^<|>$/g, "");
      if (/^(?:https?:|mailto:|file:|#)/i.test(rawTarget)) continue;
      const [filePart, anchorPart] = rawTarget.split("#");
      const decodedPath = decodeURIComponent(filePart);
      const targetPath = resolve(dirname(doc), decodedPath);
      if (!existsSync(targetPath)) {
        broken.push(`${relDoc} -> missing path: ${rawTarget}`);
        continue;
      }
      if (anchorPart && statSync(targetPath).isFile() && targetPath.endsWith(".md")) {
        const expected = githubSlug(decodeURIComponent(anchorPart));
        if (!headingsOf(targetPath).has(expected)) {
          broken.push(`${relDoc} -> missing anchor #${anchorPart} in ${relative(REPO_ROOT, targetPath)}`);
        }
      }
    }
  }
  assert.deepEqual(broken, [], `Broken governance links:\n${broken.join("\n")}`);
});

// D-03: Zero prohibited prose labels (教师解答/易错点) or unescaped fill-in-the-blank underscores.
test("D-03: Knowledge Site prose has zero 教师* labels, 易错点 labels, or unescaped blank lines", () => {
  const mdFiles = walkFiles(KNOWLEDGE_SITE, ".md").filter((f) => !f.endsWith("README.md"));
  assert.ok(mdFiles.length > 0, "Expected Knowledge Site markdown files");
  const violations: string[] = [];
  for (const file of mdFiles) {
    const rel = relative(REPO_ROOT, file).replaceAll("\\", "/");
    const prose = stripNonProse(readFileSync(file, "utf8"));
    if (/^>\s*\*\*(?:教师解答|教师解析|教师证明|教师答案)/m.test(prose)) {
      violations.push(`${rel}: prohibited 教师* solution label`);
    }
    if (/^>\s*\*\*(?:易错点|易错提醒)/m.test(prose)) {
      violations.push(`${rel}: prohibited 易错点/易错提醒 label (use 误区)`);
    }
    for (const line of prose.split(/\r?\n/)) {
      if (/^\s*_{3,}\s*$/.test(line)) continue;
      if (/(?<!\\)_{4,}/.test(line)) {
        violations.push(`${rel}: unescaped ____ blank -> ${line.trim().slice(0, 80)}`);
        break;
      }
    }
  }
  assert.deepEqual(violations, [], `D-03 prose violations:\n${violations.join("\n")}`);
});

// D-02: Any new OR modified/redrawn SVG (not in allowlist or hash changed) must pass check-svg-math-layout.py --new-spec.
test("D-02: All new or modified teaching SVGs outside unchanged svg-legacy-allowlist.json pass --new-spec check", () => {
  const allowlistPath = join(PROJECT_DIR, "scripts", "svg-legacy-allowlist.json");
  assert.ok(existsSync(allowlistPath), "Missing scripts/svg-legacy-allowlist.json");
  const parsed = JSON.parse(readFileSync(allowlistPath, "utf8")) as {
    files: string[];
    hashes?: Record<string, string>;
  };
  const allowlist = new Set(parsed.files.map((p) => p.replaceAll("\\", "/")));
  const hashes = parsed.hashes ?? {};
  assert.ok(allowlist.size > 0, "Expected legacy SVG entries in allowlist");
  assert.equal(Object.keys(hashes).length, allowlist.size, "svg-legacy-allowlist.json hashes must cover every allowlisted file");
  for (const rel of allowlist) {
    assert.ok(hashes[rel], `Missing D-02 allowlist hash for ${rel}`);
  }

  const publicDir = join(PROJECT_DIR, "public");
  const svgs = [
    ...walkFiles(join(publicDir, "images"), ".svg"),
    ...walkFiles(join(publicDir, "course-materials"), ".svg"),
  ];
  const toAudit = svgs.filter((file) => {
    const rel = relative(publicDir, file).replaceAll("\\", "/");
    if (!allowlist.has(rel)) return true;
    const expectedHash = hashes[rel];
    if (!expectedHash) return true;
    const normalized = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
    const actualHash = createHash("sha256").update(normalized, "utf8").digest("hex").slice(0, 16);
    return actualHash !== expectedHash;
  });
  if (toAudit.length > 0) {
    const checker = join(PROJECT_DIR, "scripts", "check-svg-math-layout.py");
    assert.ok(existsSync(checker), "Missing scripts/check-svg-math-layout.py");
    for (let i = 0; i < toAudit.length; i += 40) {
      execFileSync("python", ["-X", "utf8", checker, "--new-spec", "--files", ...toAudit.slice(i, i + 40)], {
        cwd: REPO_ROOT,
        stdio: "pipe",
      });
    }
  }
});

// D-08: Anti-AI copy, campus book descriptions without hardcoded counts, and pure email auth UI.
test("D-08: Campus descriptions omit hardcoded counts and auth UI omits legacy username/bind flows", () => {
  const zhCountPattern = /[一二三四五六七八九十两百千\d]+\s*(?:章|讲|份作业|份课件|套(?:笔试|期末)?卷|个学年|次期末|组期末|道题)/;
  const enCountPattern = /\b(?:eleven|ten|nine|eight|seven|six|five|four|three|two|\d+)\s+(?:chapters?|sets?|assignments?|problems?|exams?|papers?|years?)\b/i;

  const campusDir = join(KNOWLEDGE_SITE, "校内课程");
  const campusBooks = walkFiles(campusDir, ".md").filter((f) => f.endsWith("_book.md"));
  assert.ok(campusBooks.length >= 6, `Expected >=6 campus _book.md files, got ${campusBooks.length}`);
  for (const file of campusBooks) {
    const content = readFileSync(file, "utf8");
    const rel = relative(REPO_ROOT, file).replaceAll("\\", "/");
    for (const field of ["description", "longDescription"]) {
      const m = new RegExp(`^${field}:\\s*(.+)$`, "m").exec(content);
      if (m) {
        assert.doesNotMatch(m[1], zhCountPattern, `${rel} ${field} should not hardcode counts: ${m[1]}`);
      }
    }
  }
  for (const [slug, entry] of Object.entries(bookEnglish)) {
    if (!slug.startsWith("campus-")) continue;
    assert.doesNotMatch(entry.description, enCountPattern, `bookEnglish.${slug}.description should not hardcode counts`);
    assert.doesNotMatch(entry.longDescription, enCountPattern, `bookEnglish.${slug}.longDescription should not hardcode counts`);
  }

  const authFlow = readFileSync(join(PROJECT_DIR, "components", "landing", "auth-flow.tsx"), "utf8");
  assert.doesNotMatch(authFlow, /使用旧用户名登录|useLegacy|authSub|legacyRow/);

  const settings = readFileSync(join(PROJECT_DIR, "components", "account-settings.tsx"), "utf8");
  assert.doesNotMatch(settings, /bindEmail|绑定邮箱|data-bind-only|EmailCodeFields/);

  const globalsCss = readFileSync(join(PROJECT_DIR, "app", "globals.css"), "utf8");
  assert.doesNotMatch(globalsCss, /data-bind-only/);
  assert.match(globalsCss, /:where\(html\[data-ui-lang="zh"\]\)\s+\.about-section/);
});

// D-09: Static module boundaries & post-build route payload guardrails.
test("D-09: Heavy modules stay decoupled from Library, Book, Chapter, Annotations, and About routes", () => {
  const read = (...parts: string[]) => readFileSync(join(PROJECT_DIR, ...parts), "utf8");
  for (const file of ["book-spread-dialog.tsx", "book-view.tsx", "chapter-view.tsx"]) {
    const src = read("components", file);
    assert.doesNotMatch(src, /from\s+["'](?:\.\/|@\/components\/)favorites["']/, `${file} must import FavoriteButton from favorite-button.tsx, not favorites.tsx`);
    assert.doesNotMatch(src, /from\s+["'](?:\.\/|@\/components\/)markdown["']/, `${file} must not eagerly import client markdown.tsx`);
  }
  const annotationsSrc = read("components", "annotations.tsx");
  assert.doesNotMatch(
    annotationsSrc,
    /^\s*import\s+[^;]*from\s+["'](?:\.\/|@\/components\/)reading-annotation-panel["']/m,
    "annotations.tsx must dynamically import reading-annotation-panel.tsx so CodeMirror stays off initial load",
  );
  const chapterPageSrc = read("app", "books", "[book]", "[chapter]", "page.tsx");
  assert.doesNotMatch(chapterPageSrc, /from\s+["'](?:\.\/|@\/components\/)markdown["']/, "chapter page.tsx must use server-markdown.tsx, not client markdown.tsx");
  const aboutSrc = read("app", "about", "page.tsx");
  assert.doesNotMatch(aboutSrc, /updates\.json/, "app/about/page.tsx must not statically bundle updates.json");

  // Post-build payload budgets (checked whenever out/ exists, e.g., during release:check).
  const outAbout = join(PROJECT_DIR, "out", "about", "index.html");
  if (existsSync(outAbout)) {
    const aboutSize = statSync(outAbout).size;
    assert.ok(aboutSize < 60_000, `out/about/index.html is ${aboutSize} bytes (budget < 60 KB; updates.json must stay lazy)`);
  }
  const routeJsBytes = (htmlPath: string) => {
    const html = readFileSync(htmlPath, "utf8");
    const scripts = [...new Set([...html.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)].map((m) => m[1]))];
    return scripts.reduce((sum, script) => {
      const full = join(PROJECT_DIR, "out", script.replace(/^\//, ""));
      return sum + (existsSync(full) ? statSync(full).size : 0);
    }, 0);
  };
  for (const [label, rel, maxBytes] of [
    ["/library/", join("library", "index.html"), 850_000],
    ["/favorites/", join("favorites", "index.html"), 800_000],
    ["/annotations/", join("annotations", "index.html"), 800_000],
  ] as const) {
    const full = join(PROJECT_DIR, "out", rel);
    if (existsSync(full)) {
      const bytes = routeJsBytes(full);
      assert.ok(bytes < maxBytes, `${label} initial JS bundle is ${bytes} bytes (budget < ${maxBytes})`);
    }
  }
});

// D-10: Interactive diagram reading guides stay concise, SVGs stay clipped, and V2 controls stay unified.
test("D-10: Interactive diagram reading guides stay concise and V2 interactive visual guardrails hold", () => {
  const mdFiles = walkFiles(KNOWLEDGE_SITE, ".md").filter((f) => !f.endsWith("README.md"));
  const violations: string[] = [];
  for (const file of mdFiles) {
    const rel = relative(REPO_ROOT, file).replaceAll("\\", "/");
    const lines = readFileSync(file, "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() !== "```interactive") continue;
      let end = i + 1;
      while (end < lines.length && lines[end].trim() !== "```") end++;
      let nextIdx = end + 1;
      while (nextIdx < lines.length && !lines[nextIdx].trim()) nextIdx++;
      const next = lines[nextIdx]?.trim() ?? "";
      if (/^\*(?:读图说明|Figure|How to read|Reading guide)[：:]/i.test(next) && next.endsWith("*")) {
        if (next.length > 130) {
          violations.push(`${rel}:${nextIdx + 1}: interactive guide too verbose (${next.length} > 130 chars): ${next.slice(0, 72)}…`);
        }
        let afterIdx = nextIdx + 1;
        while (afterIdx < lines.length && !lines[afterIdx].trim()) afterIdx++;
        const after = lines[afterIdx]?.trim() ?? "";
        if (/^\*换条件[：:]|^\*\*迁移题\*\*/.test(after)) {
          violations.push(`${rel}:${afterIdx + 1}: redundant extra interactive prompt (${after.slice(0, 40)}…)`);
        }
      }
      i = end;
    }
  }
  assert.deepEqual(violations, [], `D-10 interactive guide conciseness violations:\n${violations.join("\n")}`);

  // No scene SVG CSS may allow plotted vectors/guides to overflow outside the SVG canvas.
  const sceneCssFiles = walkFiles(join(PROJECT_DIR, "components", "interactive", "scenes"), ".css");
  for (const file of sceneCssFiles) {
    const rel = relative(PROJECT_DIR, file).replaceAll("\\", "/");
    const css = readFileSync(file, "utf8");
    assert.doesNotMatch(css, /\.svg\s*\{[^}]*overflow:\s*visible/s, `${rel}: .svg must clip overflow (never overflow: visible)`);
  }

  // Unified V2 interactive shell: underline tabs for preset groups and sleek 3px/14px hairline sliders.
  const frameCss = readFileSync(join(PROJECT_DIR, "components", "interactive", "interactive.module.css"), "utf8");
  assert.match(frameCss, /\.btnGroup:has\(>\s*\[aria-pressed\]\)/);
  assert.match(frameCss, /\.slider::-webkit-slider-runnable-track\s*\{[^}]*height:\s*3px/s);
  assert.match(frameCss, /\.slider::-webkit-slider-thumb\s*\{[^}]*width:\s*14px;\s*height:\s*14px/s);

  // Visual geometry scenes stay free of legacy 3-column prose tables and oversized r=7.5 handle blobs.
  const geomCss = readFileSync(join(PROJECT_DIR, "components", "interactive", "scenes", "visual-geometry.module.css"), "utf8");
  assert.doesNotMatch(geomCss, /\.panel\s+\.table/);
  for (const file of ["basis-coordinates.tsx", "dot-projection.tsx"]) {
    const src = readFileSync(join(PROJECT_DIR, "components", "interactive", "scenes", file), "utf8");
    assert.doesNotMatch(src, /handleDot[^>]*r=\{7\.5\}/, `${file} must use sleek compact ring-dot handles, not r=7.5 blobs`);
  }

  // D-04: Floating annotation search box stays width-capped on desktop while mobile sheet remains flexible.
  const panelCss = readFileSync(join(PROJECT_DIR, "components", "reading-annotation-panel.module.css"), "utf8");
  assert.match(panelCss, /\.floating\s+\.searchBox\s*\{[^}]*max-width:\s*200px/s);
  assert.match(panelCss, /\.sheet\s+\.searchBox\s*\{[^}]*flex:\s*1/s);
});

// D-11: Brand custom cursors cover sliders, drag handles, and custom search clear buttons without OS cursor leaks.
test("D-11: Brand custom cursors cover range sliders, interactive handles, and all search inputs", () => {
  for (const file of [
    "cursor-arrow.svg",
    "cursor-ring.svg",
    "cursor-text.svg",
    "cursor-grab.svg",
    "cursor-grabbing.svg",
    "cursor-resize-ew.svg",
    "cursor-resize-ns.svg",
    "cursor-resize-nesw.svg",
    "cursor-resize-nwse.svg",
  ]) {
    const full = join(PROJECT_DIR, "public", "brand", file);
    assert.ok(existsSync(full), `Missing brand cursor SVG: ${file}`);
    assert.match(readFileSync(full, "utf8"), /<svg\b[^>]*viewBox=/, `Invalid SVG: ${file}`);
  }

  const refinementsCss = readFileSync(join(PROJECT_DIR, "app", "reader-refinements.css"), "utf8");
  assert.match(refinementsCss, /input\[type="search"\]::-webkit-search-cancel-button[\s\S]*?display:\s*none/);
  assert.match(refinementsCss, /:not\(\[type="range"\]\)/, "range inputs must be excluded from text I-beam cursor");
  assert.match(refinementsCss, /input\[type="range"\][^{]*\{[^}]*cursor-ring\.svg/);
  assert.match(refinementsCss, /input\[type="range"\]::-webkit-slider-thumb[^{]*\{[^}]*cursor-grab\.svg/);
  assert.match(refinementsCss, /input\[type="range"\]:active::-webkit-slider-thumb[^{]*\{[^}]*cursor-grabbing\.svg/);
  assert.doesNotMatch(refinementsCss, /cursor:\s*(?:grab|grabbing)\s*(?:!important)?\s*;/, "reader-refinements.css must pair grab/grabbing with brand SVG");

  // Search inputs across favorites, annotations, annotation panel, and mobile contents must provide custom clear buttons.
  for (const rel of [
    "components/favorites.tsx",
    "components/annotations.tsx",
    "components/reading-annotation-panel.tsx",
    "components/mobile-contents.tsx",
  ]) {
    const src = readFileSync(join(PROJECT_DIR, rel), "utf8");
    assert.match(src, /清空搜索|Clear search/, `${rel} must provide a custom search clear button`);
  }

  // Interactive scene CSS/TSX must never leak bare OS grab/grabbing/ew-resize cursors without a brand SVG URL.
  const interactiveDir = join(PROJECT_DIR, "components", "interactive");
  const interactiveFiles = [...walkFiles(interactiveDir, ".css"), ...walkFiles(interactiveDir, ".tsx")];
  const cursorLeaks: string[] = [];
  for (const file of interactiveFiles) {
    const rel = relative(PROJECT_DIR, file).replaceAll("\\", "/");
    const src = readFileSync(file, "utf8");
    if (/cursor:\s*(?:grab|grabbing|ew-resize)\s*(?:!important)?\s*;/.test(src)) {
      cursorLeaks.push(`${rel}: raw CSS grab/grabbing/ew-resize cursor without /brand/cursor-*.svg`);
    }
    if (/cursor:\s*["'](?:grab|grabbing|pointer|ew-resize)["']/.test(src)) {
      cursorLeaks.push(`${rel}: raw inline cursor style without /brand/cursor-*.svg`);
    }
  }
  assert.deepEqual(cursorLeaks, [], `D-11 interactive cursor leaks:\n${cursorLeaks.join("\n")}`);
});

// D-12: Release pipeline guardrails: pre-push hook, GitHub Actions CI, and root whitelist.
test("D-12: Pre-push hook blocks direct main pushes, CI runs release:check, and root .gitignore whitelists pipeline files", () => {
  const hookPath = join(REPO_ROOT, ".githooks", "pre-push");
  assert.ok(existsSync(hookPath), "Missing .githooks/pre-push");
  const hook = readFileSync(hookPath, "utf8");
  assert.equal(hook.includes("\r"), false, ".githooks/pre-push must use LF line endings");
  assert.match(hook, /^#!\/bin\/sh/, ".githooks/pre-push must be POSIX sh");
  assert.match(hook, /refs\/heads\/main/);
  assert.match(hook, /LOVISMIND_RELEASE_PIPELINE/);

  const ciPath = join(REPO_ROOT, ".github", "workflows", "ci.yml");
  assert.ok(existsSync(ciPath), "Missing .github/workflows/ci.yml");
  const ci = readFileSync(ciPath, "utf8");
  assert.equal(ci.includes("\r"), false, ".github/workflows/ci.yml must use LF line endings");
  assert.match(ci, /npm run release:check/);

  const gitignore = readFileSync(join(REPO_ROOT, ".gitignore"), "utf8");
  const gitignoreLines = gitignore.split(/\r?\n/);
  for (const entry of ["!/.gitattributes", "!/.githooks/", "!/.github/"]) {
    assert.ok(gitignoreLines.includes(entry), `Root .gitignore must whitelist ${entry}`);
  }
});
