import { test } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";

import {
  CARD_FAVORITE_BOOKS,
  CARD_FAVORITE_EXCLUDED_BOOKS,
  isCardFavoriteBook,
  truncateSafeMathText,
} from "../../lib/favorite-cards";
import {
  discoverKnowledgeCards,
  expandFoldProofAncestors,
} from "../../lib/favorite-cards-dom";
import { indexHighlightText } from "../../lib/highlight-anchor";
import { indexAnnotations } from "../../lib/reading-annotation-anchor";
import {
  applyPendingCardOps,
  clearLocalCardCache,
  enqueuePendingCardOp,
  fetchFavoriteCards,
  optimisticCardItem,
  readLocalCardCache,
  readPendingCardOps,
  removePendingCardOp,
  writeLocalCardCache,
} from "../../lib/favorite-cards-client";

function withDom<T>(html: string, fn: (win: Window) => T): T {
  const win = new Window({ url: "https://lovismind.test/books/campus-mathematical-analysis/04-sequences/" });
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    Element: globalThis.Element,
    HTMLElement: globalThis.HTMLElement,
    Text: globalThis.Text,
    localStorage: globalThis.localStorage,
    sessionStorage: globalThis.sessionStorage,
  };
  Object.assign(globalThis, {
    window: win,
    document: win.document,
    Node: win.Node,
    Element: win.Element,
    HTMLElement: win.HTMLElement,
    Text: win.Text,
    localStorage: win.localStorage,
    sessionStorage: win.sessionStorage,
  });
  win.document.body.innerHTML = html;
  try {
    return fn(win);
  } finally {
    Object.assign(globalThis, prev);
    win.happyDOM.close();
  }
}

test("scope enables all study books across four sections and explicitly excludes engineering drawing", () => {
  assert.equal(CARD_FAVORITE_BOOKS.length, 23);
  for (const slug of CARD_FAVORITE_BOOKS) {
    assert.equal(isCardFavoriteBook(slug), true, `${slug} should be enabled`);
  }
  for (const excluded of CARD_FAVORITE_EXCLUDED_BOOKS) {
    assert.equal(isCardFavoriteBook(excluded), false, `${excluded} should be excluded`);
  }
  assert.equal(isCardFavoriteBook("campus-engineering-drawing"), false);
  assert.equal(isCardFavoriteBook("llm-principles"), true);
  assert.equal(isCardFavoriteBook("english-news-reading"), true);
  assert.equal(isCardFavoriteBook("mit-linear-algebra"), true);
  assert.equal(isCardFavoriteBook("unknown-book"), false);
});

test("truncateSafeMathText never slices inside inline LaTeX delimiters", () => {
  const input = "设数列 $x_n = \\dfrac{n^2 - n + 2}{3n^2 + 2n - 4}$，则收敛到 $1/3$。";
  const cut = truncateSafeMathText(input, 20);
  const dollarCount = (cut.match(/\$/g) ?? []).length;
  assert.equal(dollarCount % 2, 0, `Expected balanced $ delimiters, got: ${cut}`);
  assert.ok(cut.length <= 20);
});

test("discoverKnowledgeCards assigns stable deterministic keys/ids and extracts KaTeX-safe titles and excerpts", () => {
  const html = `
    <div class="reading-annotation-content">
      <div class="prose lang-block" data-highlight-view="zh">
        <h2 id="zh-用定义证明收敛">用定义证明收敛</h2>
        <blockquote class="em-key">
          <p><strong>关键结论</strong>：写出 <span class="katex"><span class="katex-mathml"><math><annotation encoding="application/x-tex">|x_n - a|</annotation></math></span><span class="katex-html">|x_n - a|</span></span> 再放大求解。</p>
        </blockquote>
        <div class="math-item-card">
          <div class="math-item-head">
            <span class="math-item-badge">例 1</span>
          </div>
          <p>证明 <span class="katex"><span class="katex-mathml"><math><annotation encoding="application/x-tex">\\lim_{n\\to\\infty} q^n = 0</annotation></math></span><span class="katex-html">lim q^n = 0</span></span>。</p>
          <div class="fold-proof" data-open="false">
            <button class="fold-proof-btn" type="button" aria-expanded="false">证明</button>
            <div class="fold-proof-body"><p>这是隐藏证明正文，不应混入卡片摘要。</p></div>
          </div>
        </div>
        <blockquote data-note-emphasis="key">
          <p><strong>易错点</strong>：严格不等式取极限后会退化为小于等于。</p>
        </blockquote>
      </div>
    </div>
  `;

  withDom(html, (win) => {
    const root = win.document.querySelector(".reading-annotation-content") as unknown as HTMLElement;
    const firstPass = discoverKnowledgeCards(root);
    assert.equal(firstPass.length, 3);

    assert.equal(firstPass[0].kind, "key");
    assert.equal(firstPass[1].kind, "example");
    assert.equal(firstPass[2].kind, "pitfall");

    // Keys are safe ASCII, unique, and mirrored to DOM data-card-key + id.
    const keys = firstPass.map((c) => c.key);
    assert.equal(new Set(keys).size, 3);
    for (const card of firstPass) {
      assert.match(card.key, /^[a-z0-9][a-z0-9_-]*$/);
      assert.equal(card.element.dataset.cardKey, card.key);
      assert.equal(card.element.id, card.key);
    }

    // Excerpt preserves TeX and excludes spoiler proof text.
    assert.ok(firstPass[1].excerpt.includes("$\\lim_{n\\to\\infty} q^n = 0$"));
    assert.equal(firstPass[1].excerpt.includes("隐藏证明正文"), false);

    // Re-running discovery (e.g. after async MutationObserver trigger) produces identical keys.
    const secondPass = discoverKnowledgeCards(root);
    assert.deepEqual(
      secondPass.map((c) => c.key),
      keys,
    );
  });
});

test("injected star button portal hosts keep highlight and annotation text indexes byte-for-byte identical", () => {
  const html = `
    <div class="reading-annotation-content">
      <div class="prose lang-block" data-highlight-view="zh">
        <h2 id="zh-limit">极限的性质</h2>
        <blockquote class="em-key">
          <p><strong>关键结论</strong>：收敛数列必有界。</p>
        </blockquote>
        <div class="math-item-card">
          <div class="math-item-head"><span class="math-item-badge">性质 1</span></div>
          <p>若数列收敛，则极限唯一。</p>
        </div>
      </div>
    </div>
  `;

  withDom(html, (win) => {
    const root = win.document.querySelector(".reading-annotation-content") as unknown as HTMLElement;
    const view = root.querySelector("[data-highlight-view]") as HTMLElement;

    const beforeVisual = indexHighlightText(view, "visual");
    const beforeRendered = indexHighlightText(view, "rendered");
    const beforeAnnotation = indexAnnotations(view);

    const cards = discoverKnowledgeCards(root);
    assert.equal(cards.length, 2);

    // Simulate portal injection matching CardFavorites: span[data-card-favorite-host][data-highlight-ignore="true"] > button > svg
    for (const card of cards) {
      const host = win.document.createElement("span") as unknown as HTMLSpanElement;
      host.setAttribute("data-card-favorite-host", card.key);
      host.setAttribute("data-highlight-ignore", "true");
      const button = win.document.createElement("button") as unknown as HTMLButtonElement;
      button.type = "button";
      button.setAttribute("aria-label", "Save knowledge card");
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2L15 9L22 10Z" /></svg>';
      host.appendChild(button);
      const head = card.element.querySelector(":scope > .math-item-head");
      (head ?? card.element).appendChild(host);
    }

    const afterVisual = indexHighlightText(view, "visual");
    const afterRendered = indexHighlightText(view, "rendered");
    const afterAnnotation = indexAnnotations(view);

    assert.equal(afterVisual.text, beforeVisual.text);
    assert.equal(afterRendered.text, beforeRendered.text);
    assert.equal(afterAnnotation.index.text, beforeAnnotation.index.text);
    assert.equal(afterAnnotation.version, beforeAnnotation.version);
  });
});

test("expandFoldProofAncestors expands collapsed outer and inner folds without collapsing already-open folds", () => {
  const html = `
    <div class="fold-proof" id="outer-open" data-open="true">
      <button class="fold-proof-btn" type="button" aria-expanded="true">展开外层</button>
      <div class="fold-proof" id="middle-closed" data-open="false">
        <button class="fold-proof-btn" type="button" aria-expanded="false">证明</button>
        <div class="fold-proof" id="inner-closed" data-open="false">
          <button class="fold-proof-btn" type="button" aria-expanded="false">子步骤</button>
          <blockquote class="em-key" id="target-card">
            <p><strong>关键结论</strong>：嵌套卡片定位测试。</p>
          </blockquote>
        </div>
      </div>
    </div>
  `;

  withDom(html, (win) => {
    const clicked: string[] = [];
    for (const fold of win.document.querySelectorAll(".fold-proof")) {
      const btn = fold.querySelector(":scope > .fold-proof-btn") as unknown as HTMLButtonElement;
      btn.addEventListener("click", () => {
        clicked.push(fold.id);
        const next = fold.getAttribute("data-open") !== "true";
        fold.setAttribute("data-open", String(next));
        btn.setAttribute("aria-expanded", String(next));
      });
    }

    const target = win.document.getElementById("target-card") as unknown as Element;
    const expanded = expandFoldProofAncestors(target);
    assert.equal(expanded, true);
    assert.deepEqual(clicked, ["middle-closed", "inner-closed"]);
    assert.equal(win.document.getElementById("outer-open")!.getAttribute("data-open"), "true");
    assert.equal(win.document.getElementById("middle-closed")!.getAttribute("data-open"), "true");
    assert.equal(win.document.getElementById("inner-closed")!.getAttribute("data-open"), "true");

    // Calling again when all ancestors are already open does nothing.
    assert.equal(expandFoldProofAncestors(target), false);
    assert.deepEqual(clicked, ["middle-closed", "inner-closed"]);
  });
});

test("card fallback checks the current account and fails closed when offline", async () => {
  const previous = globalThis.fetch;
  const oldWindow = globalThis.window;
  const win = new Window();
  Object.assign(globalThis, { window: win });
  try {
    win.sessionStorage.setItem("shufang:favorite-cards-session-account", "alice");
    writeLocalCardCache("alice", [optimisticCardItem({
      book: "campus-mathematical-analysis", chapter: "04-sequences",
      cardKey: "card-ex-1", cardKind: "example", cardTitle: "Private", excerpt: "Private",
    }, 1000)]);
    globalThis.fetch = async path => path === "/api/auth/me"
      ? Response.json({ user: { id: "bob" } })
      : Response.json({}, { status: 503 });
    const result = await fetchFavoriteCards();
    assert.equal(result.account, "bob");
    assert.deepEqual(result.items, []);
    globalThis.fetch = async () => { throw new Error("offline"); };
    await assert.rejects(fetchFavoriteCards(), /offline/);
  } finally {
    globalThis.fetch = previous;
    Object.assign(globalThis, { window: oldWindow });
    await win.happyDOM.close();
  }
});

test("local card cache and pending offline queue isolate accounts and apply optimistic merges", () => {
  withDom("", () => {
    const payload = {
      book: "campus-mathematical-analysis",
      chapter: "04-sequences",
      cardKey: "card-ex-1",
      cardTitle: "例 1",
      cardKind: "example" as const,
      excerpt: "有理分式收敛",
    };

    const serverItem = optimisticCardItem(payload, 1000);
    writeLocalCardCache("alice", [serverItem]);
    assert.equal(readLocalCardCache("alice").length, 1);
    assert.equal(readLocalCardCache("bob").length, 0);

    // Offline delete queued for alice removes it when merged over server snapshot.
    enqueuePendingCardOp("alice", {
      action: "delete",
      book: payload.book,
      chapter: payload.chapter,
      cardKey: payload.cardKey,
      queuedAt: 2000,
    });
    assert.equal(readPendingCardOps("alice").length, 1);
    assert.equal(readPendingCardOps("bob").length, 0);

    const mergedAfterDelete = applyPendingCardOps([serverItem], readPendingCardOps("alice"));
    assert.equal(mergedAfterDelete.length, 0);

    // Re-starring replaces the queued delete with a queued put.
    enqueuePendingCardOp("alice", {
      action: "put",
      payload: { ...payload, cardTitle: "例 1（新）" },
      queuedAt: 3000,
    });
    const mergedAfterPut = applyPendingCardOps([], readPendingCardOps("alice"));
    assert.equal(mergedAfterPut.length, 1);
    assert.equal(mergedAfterPut[0].cardTitle, "例 1（新）");

    removePendingCardOp("alice", payload.book, payload.chapter, payload.cardKey);
    assert.equal(readPendingCardOps("alice").length, 0);
    clearLocalCardCache("alice");
    assert.equal(readLocalCardCache("alice").length, 0);
  });
});

test("card section numbering advances independently per language and skips explicit keys", () => {
  const card = '<blockquote class="em-key"><p>Example</p></blockquote>';
  withDom(`<main>
    <section data-highlight-view="zh">${card}<h2 id="zh-first">First</h2>${card}${card}
      <h3 id="zh-next">Next</h3><blockquote class="em-key" data-card-key="kept">Explicit</blockquote>${card}</section>
    <section data-highlight-view="en">${card}<h2 id="en-first">First</h2>${card}</section>
  </main>`, win => {
    const root = win.document.querySelector("main") as unknown as HTMLElement;
    assert.deepEqual(discoverKnowledgeCards(root).map(card => card.key), [
      "card-top-key-1", "card-first-key-1", "card-first-key-2", "kept", "card-next-key-1",
      "card-en-top-key-1", "card-en-first-key-1",
    ]);
  });
});

test("rapid toggles on exercise 6(1) preserve only the final intent for that account", () => {
  withDom("", () => {
    const payload = {
      book: "campus-mathematical-analysis", chapter: "44-chapter-04-exercises",
      cardKey: "card-q-2a749178-0176", cardTitle: "第 6（1）题", cardKind: "question" as const,
      excerpt: "求下列函数的导数",
    };
    const { book, chapter, cardKey } = payload;
    for (let i = 1; i <= 9; i++) {
      const queuedAt = 1000 + i;
      enqueuePendingCardOp("alice", i % 2 ? { action: "put", payload, queuedAt }
        : { action: "delete", book, chapter, cardKey, queuedAt });
      const queue = readPendingCardOps("alice");
      assert.equal(queue.length, 1);
      assert.equal(applyPendingCardOps([], queue).length, i % 2);
      assert.equal(readPendingCardOps("bob").length, 0);
    }
  });
});
