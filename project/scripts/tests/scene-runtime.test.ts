import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getAllBooks, getBook } from "../../content";
import { createSceneQueue } from "../../components/interactive/scene-queue";
import { directLoader, sceneLoaders } from "../../components/interactive/scene-loaders";
import { getInteractiveScene, listInteractiveScenes } from "../../components/interactive/registry";
import { conduct, rod, backwardChoice } from "../../components/interactive/scenes/local-steps";
import { createCanvasLoop } from "../../lib/motion";
import { buildSceneSnapshots } from "../../lib/scene-snapshots";
import { studyFences } from "../../lib/study-fences";
import { sceneProps } from "../../components/interactive/scene-source";
import { ServerMarkdown } from "../../components/server-markdown";
import { Markdown } from "../../components/markdown";

test("shared imports coalesce, prioritize visible modules, permit retries and cap concurrency", async () => {
  const load = createSceneQueue();
  const order: string[] = [];
  const releases: Array<() => void> = [];
  const component = { default: () => null };
  const request = (id: string, priority = false) => load(id, async () => {
    order.push(id);
    await new Promise<void>(resolve => releases.push(resolve));
    return component;
  },priority);
  const a = request("a");
  assert.equal(request("a"), a);
  const all = Promise.all([a, request("b"), request("c"), request("d"), request("d",true)]);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(order, ["a","b"]);
  for (let i = 0; i < 4; i++) {
    releases.shift()!();
    await new Promise(resolve => setImmediate(resolve));
  }
  await all;
  assert.deepEqual(order, ["a","b","d","c"]);
  assert.equal(request("a"), a);
  await assert.rejects(load("broken", async () => { throw Error("offline"); }));
  assert.equal(await load("broken", async () => component), component);
  assert.equal(directLoader("constructor"), undefined);
  assert.deepEqual(new Set(Object.keys(sceneLoaders)),new Set(listInteractiveScenes().map(d => d.id)));
  for (const id of Object.keys(sceneLoaders)) assert.ok(getInteractiveScene(id),id);
});

test("a canvas notifies only after a real frame, reports initialization and render failures once, then sleeps", async () => {
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0, listeners = 0;
  const mock = {
    window: {devicePixelRatio: 3},
    document: {hidden:false,documentElement:{dataset:{}}, addEventListener(){listeners++;}, removeEventListener(){listeners--;}},
    requestAnimationFrame: (fn: FrameRequestCallback) => { frames.set(++id,fn); return id; },
    cancelAnimationFrame: (n:number) => frames.delete(n),
  };
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis,mock);
  const tick = async () => {
    const pending = [...frames.values()]; frames.clear();
    pending.forEach(fn => fn(24));
    await Promise.resolve();
  };
  try {
    for (const errorAt of ["context","initialize","first","later","never","unmount"]) {
      let width = 0, draws = 0, ready = 0, errors = 0;
      const canvas = {
        clientWidth:0, clientHeight:0,
        getBoundingClientRect: () => ({ width, height:120 }),
        getContext() {
          if (errorAt === "initialize") throw Error("init");
          return errorAt === "context" ? null : { setTransform() {} };
        }
      } as unknown as HTMLCanvasElement;
      const loop = createCanvasLoop(canvas, () => {
        draws++;
        if (errorAt === "first" || (draws > 1 && errorAt === "later")) throw Error("draw");
        return false;
      },{onError:()=>errors++,onFirstFrame:()=>ready++});
      assert.equal(errors,0);
      await tick();
      assert.equal(ready,0);
      assert.equal(draws,0);
      width = 240;
      loop.resize(); loop.kick(); loop.kick();
      if (errorAt === "unmount") loop.destroy();
      await tick();
      loop.kick();
      await tick();
      assert.equal(errors, ["never","unmount"].includes(errorAt) ? 0 : 1, errorAt);
      assert.equal(ready, ["never","later"].includes(errorAt) ? 1 : 0, errorAt);
      assert.equal(loop.isRunning(),false);
      loop.destroy(); loop.destroy();
      assert.equal(listeners,0);
      assert.equal(frames.size,0);
    }
  } finally {
    for (const key of Object.keys(mock)) {
      if (key in previous) Object.defineProperty(globalThis,key,previous[key]);
      else Reflect.deleteProperty(globalThis,key);
    }
  }
});

test("real fences have readable, scoped first frames, and identical Markdown entry points", () => {
  const used = new Set<string>();
  for (const book of getAllBooks()) for (const chapter of book.chapters) {
    for (const [lang, version] of Object.entries(chapter.versions)) {
      if (!version.body.includes("interactive")) continue;
      const sceneContext = { book:book.slug, chapter:chapter.slug };
      const sceneSnapshots = buildSceneSnapshots(sceneContext,lang,version.body);
      for (const {spec,start} of studyFences(version.body.split(/\r?\n/))) {
        if (!spec) continue;
        const props = sceneProps(spec,{sceneContext,sceneSnapshots},lang,start+1);
        assert.ok(props.snapshot?.title && props.snapshot.takeaway,props.instance);
        assert.equal(sceneProps(spec,{sceneSnapshots},lang,start+1).snapshot,undefined);
        used.add(spec.scene);
      }
    }
  }
  assert.deepEqual(used,new Set(listInteractiveScenes().map(s=>s.id)));
  const sceneContext = {book:"campus-cpp-programming",chapter:"23-oj-final-review-02"};
  const version = getBook(sceneContext.book)!.chapters.find(c => c.slug === sceneContext.chapter)!.versions.zh!;
  const markdown = version.body;
  const props = {markdown,lang:"zh" as const,studyProfile:"campus-stem" as const,sceneContext,
    sceneSnapshots:buildSceneSnapshots(sceneContext,"zh",markdown),questions:version.questions};
  const [a,b] = [Markdown,ServerMarkdown].map(C=>{
    const html = renderToStaticMarkup(createElement(C,props));
    const fragment = html.slice(html.indexOf('data-study-scene="knapsack-order"'),html.indexOf("结合样例第一组"));
    assert.match(fragment,/B \+ B/);
    assert.match(fragment,/data-cell="read"/);
    return fragment.split("</details></div>")[0];
  });
  assert.equal(a,b);
});

test("heat updates read a frozen row, fixed boundaries and bounded explicit weights", () => {
  assert.deepEqual(conduct(rod,0.25),[0,20,40,20,0]);
  assert.deepEqual(conduct(rod,0.5),[0,40,0,40,0]);
  assert.deepEqual(conduct([10,20,30],0.4),[10,20,30]);
  assert.deepEqual(conduct(rod,0),[...rod]);
  for (const r of [-1,0.51,NaN]) assert.throws(()=>conduct(rod,r));
  for (let k=0;k<=10;k++) {
    const row = conduct([5,20,10,40,9],k/20);
    assert.equal(row[0],5);
    assert.equal(row[4],9);
    assert.ok(row.every(t=>t>=5 && t<=40));
  }
});

test("backward induction enumerates the two optimal responses to zero", () => {
  for (const accept of [false,true]) {
    const {branches,best} = backwardChoice(accept);
    assert.deepEqual(branches.map(x=>x.responder),[0,1,2,3]);
    assert.deepEqual(branches.map(x=>x.proposer),[accept ? 3:0,2,1,0]);
    assert.equal(best.offer,accept?0:1);
    assert.equal(best.proposer,Math.max(...branches.map(b=>b.proposer)));
  }
});

test("the mathematical hit radius fits inside the touch handle before dragging", async () => {
  const { readFile } = await import("node:fs/promises");
  const { ODE_HIT_RADIUS_PX, ODE_HANDLE_SIZE_PX } = await import("../../components/interactive/scenes/ode-phase-model");
  const css = await readFile("components/interactive/scenes/ode-phase-field.module.css", "utf8");
  const handle = css.match(/\.handle\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.ok(ODE_HANDLE_SIZE_PX >= ODE_HIT_RADIUS_PX * 2);
  for (const side of ["width","height"]) assert.ok(handle.includes(side + ": " + ODE_HANDLE_SIZE_PX + "px"));
});

test("streamed chapters retain a script-free reading path and print only the static layer", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile("out/books/campus-cpp-programming/23-oj-final-review-02/index.html", "utf8");
  assert.match(html, /data-study-scene="knapsack-order"[^>]*data-scene-state="static"/);
  assert.match(html, /data-cell="read"/);
  if (/<div hidden id="S:\d+"><div class="shell shell--reading/.test(html)) {
    assert.match(html, /<noscript><style>[\s\S]*?shell--reading[\s\S]*?route-loading[\s\S]*?<\/style><\/noscript>/);
  }
  const css = await readFile("app/reader-refinements.css", "utf8");
  assert.match(css, /@media print\s*\{[^@]*\.study-live[^@]*display: none !important[^@]*\.study-static[^@]*visibility: visible !important/);
});

test("worked algebra examples render exact fractions in static and printable markup", async () => {
  const { mathReadout } = await import("../../components/interactive/scene-math-text");
  const { StudyScene } = await import("../../components/study-scene");
  const example = renderToStaticMarkup(createElement("span", null, mathReadout("−1/6, 1/3, t/2.")));
  assert.match(example, /−<math[^>]*><mfrac><mn>1<\/mn><mn>6<\/mn>/);
  assert.match(example, /<mfrac><mi>t<\/mi><mn>2<\/mn>/);
  assert.equal(mathReadout("m/s · 3.14 · x²"), "m/s · 3.14 · x²");
  for (const [book,chapter,scene] of [
    ["mit-linear-algebra","16-least-squares","least-squares"],
    ["3b1b-essence-of-linear-algebra","13-change-of-basis","basis-coordinates"],
    ["3b1b-essence-of-linear-algebra","09-dot-products-and-duality","dot-projection"],
  ]) {
    const sceneContext = {book,chapter};
    const versions = getBook(book)!.chapters.find(c=>c.slug === chapter)!.versions;
    for (const [lang,v] of Object.entries(versions)) {
      const snapshots = buildSceneSnapshots(sceneContext,lang,v.body)!;
      const snapshot = Object.values(snapshots).find(s=>s.scene === scene);
      assert.ok(snapshot, chapter);
      const html = renderToStaticMarkup(createElement(StudyScene,{scene,sceneContext,snapshot}));
      assert.match(html, /<mfrac>/);
      assert.doesNotMatch(html.replace(/<[^>]+>/g,""), /(?:\d|t)\/\d/);
    }
  }
});

test("all interactive frames share frameless chrome, top-left 交互 pill badge, anti-jump footer and full-row mobile knapsack", async () => {
  const { readFile } = await import("node:fs/promises");
  const { registerHooks } = await import("node:module");
  const cssHook = registerHooks({
    load(url, context, next) {
      if (/\.module\.css(?:\?|$)/.test(url)) {
        return { format: "module", shortCircuit: true, source: "export default new Proxy({}, { get: (_, key) => String(key) });" };
      }
      return next(url, context);
    },
  });
  let frameHtml = "";
  try {
    const { InteractiveFrame } = await import("../../components/interactive/interactive-frame");
    frameHtml = renderToStaticMarkup(
      createElement(InteractiveFrame, {
        sceneId: "sample",
        title: { zh: "示例", en: "Sample" },
        inline: true,
        children: createElement("div", null, "stage"),
      }),
    );
  } finally {
    cssHook.deregister();
  }
  const { KnapsackView } = await import("../../components/interactive/knapsack-view");
  const { comparePasses } = await import("../../components/interactive/scenes/knapsack-order-model");

  assert.match(frameHtml, />交互</);
  assert.match(frameHtml, />Interactive</);
  assert.doesNotMatch(frameHtml, /<p[^>]*class="[^"]*title/, "title must not be <p> so .prose p margins never misalign badge");

  const interactiveCss = await readFile("components/interactive/interactive.module.css", "utf8");
  assert.doesNotMatch(interactiveCss, /\.frame\[data-inline\]\s+\.badge\s*\{[^}]*display:\s*none/s);
  assert.match(interactiveCss, /\.probe\s*\{[^}]*white-space:\s*nowrap/s);

  const jobs = [{ id: "A", weight: 2, value: 3 }, { id: "B", weight: 3, value: 4 }];
  const packHtml = renderToStaticMarkup(createElement(KnapsackView, { jobs, steps: comparePasses(6, jobs) }));
  assert.match(packHtml, /study-badge[^>]*>.*交互/);
  assert.match(packHtml, /pack-baseline/, "knapsack shows Round 1 baseline row before item B");
  assert.match(packHtml, /pack-arc/, "knapsack renders curved SVG dependency arc between dp[j-w] and dp[j]");
  assert.match(packHtml, /B \+ B/, "knapsack flags duplicated item B on ascending pass");
  assert.doesNotMatch(packHtml, /<details>/, "knapsack renders all 9 cells inline without a clipped details fallback");
  const refinementsCss = await readFile("app/reader-refinements.css", "utf8");
  assert.doesNotMatch(refinementsCss, /\.pack-grid\s*\{\s*display:\s*none/);
  assert.doesNotMatch(refinementsCss, /\.pack-pass details table\s*\{\s*min-width:\s*21rem/);
});
