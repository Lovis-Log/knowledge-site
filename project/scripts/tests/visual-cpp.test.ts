import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";
import { loadBooks } from "../../lib/notes";
import { studyFences } from "../../lib/study-fences";
import { instanceKey } from "../../components/interactive/scene-source";
import { questionStem } from "../../lib/questions";
import { ServerMarkdown } from "../../components/server-markdown";
import { cppSnapshot } from "../../lib/visual-cpp";
import * as arrayModel from "../../components/interactive/scenes/array-offset-model";
import * as loopModel from "../../components/interactive/scenes/loop-control-model";
import * as mergeModel from "../../components/interactive/scenes/merge-windows-model";

const PROJECT_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CPP_DIR = join(PROJECT_ROOT, "..", "Knowledge Site", "校内课程", "C++程序设计教程");
const SCENES_DIR = join(PROJECT_ROOT, "components", "interactive", "scenes");

const TARGETS = [
  {
    book: "campus-cpp-programming",
    chapter: "03-control-flow",
    scene: "loop-control",
    file: "03 - control-flow.zh.md",
    fallback: "/images/cpp-course-rework/03-break-continue-flow.webp",
    exportName: "LoopControlScene",
  },
  {
    book: "campus-cpp-programming",
    chapter: "05-pointers",
    scene: "array-offset",
    file: "05 - pointers.zh.md",
    fallback: "/images/campus-cpp-programming/array-pointer-address.webp",
    exportName: "ArrayOffsetScene",
  },
  {
    book: "campus-cpp-programming",
    chapter: "24-oj-final-exam-02",
    scene: "merge-windows",
    file: "24 - oj-final-exam-02.zh.md",
    fallback: "/images/campus-cpp-programming/oj24-f-interval-merge-zh.svg",
    exportName: "MergeWindowsScene",
  },
] as const;

function chapterBody(chapter: string) {
  const book = loadBooks().find((item) => item.slug === "campus-cpp-programming");
  const entry = book?.chapters.find((item) => item.slug === chapter);
  assert.ok(entry?.versions.zh, chapter);
  return entry.versions.zh.body;
}

function readSource(relative: string) {
  return readFileSync(join(PROJECT_ROOT, relative), "utf8");
}

/* ---------------- array-offset ---------------- */

test("array-offset: reference addresses, one-past-end formation and dereference boundaries", () => {
  const sample: arrayModel.ArraySample = { values: [1, 3, 5, 7, 9], baseAddress: 0x0065fde4, elementSize: 4 };
  assert.equal(arrayModel.pointerAt(0, sample).hex, "0x0065FDE4");
  assert.equal(arrayModel.pointerAt(1, sample).hex, "0x0065FDE8");
  assert.equal(arrayModel.pointerAt(2, sample).hex, "0x0065FDEC");
  assert.equal(arrayModel.pointerAt(2, sample).offsetBytes, 8);
  assert.equal(arrayModel.pointerAt(2, sample).value, 5);
  assert.equal(arrayModel.pointerAt(2, sample).state, "element");

  const onePast = arrayModel.pointerAt(5, sample);
  assert.equal(onePast.hex, "0x0065FDF8");
  assert.equal(onePast.offsetBytes, 20);
  assert.equal(onePast.state, "one-past-end");
  assert.equal(onePast.dereferenceable, false);
  assert.equal(onePast.value, null);
  assert.deepEqual(arrayModel.dereferenceAt(5, sample), { allowed: false, reason: "one-past-end", index: 5 });

  for (let i = 0; i < 5; i += 1) {
    const result = arrayModel.dereferenceAt(i, sample);
    assert.deepEqual(result, { allowed: true, index: i, value: sample.values[i] });
  }
  assert.deepEqual(arrayModel.dereferenceAt(6, sample), { allowed: false, reason: "out-of-range", index: 6 });
  assert.deepEqual(arrayModel.dereferenceAt(-1, sample), { allowed: false, reason: "out-of-range", index: -1 });

  assert.deepEqual(arrayModel.movePointer(4, 1, sample), { ok: true, index: 5 });
  assert.deepEqual(arrayModel.movePointer(5, 1, sample), { ok: false, index: 5, boundary: "past-one-past-end" });
  assert.deepEqual(arrayModel.movePointer(0, -1, sample), { ok: false, index: 0, boundary: "before-start" });
  assert.deepEqual(arrayModel.movePointer(0, 5, sample), { ok: true, index: 5 });
  assert.deepEqual(arrayModel.movePointer(5, -5, sample), { ok: true, index: 0 });
  assert.deepEqual(arrayModel.movePointer(2, 10, sample), { ok: false, index: 2, boundary: "past-one-past-end" });

  // A single element still has its own one-past-end position.
  const single: arrayModel.ArraySample = { values: [7], baseAddress: 0x1000, elementSize: 4 };
  assert.equal(arrayModel.pointerAt(1, single).hex, "0x00001004");
  assert.equal(arrayModel.pointerAt(1, single).state, "one-past-end");
  assert.equal(arrayModel.dereferenceAt(1, single).allowed, false);
  assert.equal(arrayModel.formatPointerAddress(0xabc), "0x00000ABC");
});

test("array-offset: snapshot rows round-trip to the chapter sample and malformed rows fall back", () => {
  for (const lang of ["zh", "en"] as const) {
    const rows = cppSnapshot("array-offset", { book: "campus-cpp-programming", chapter: "05-pointers" }, lang)!.rows!;
    const parsed = arrayModel.parseArraySample(rows);
    assert.deepEqual(parsed, { values: [1, 3, 5, 7, 9], baseAddress: 0x0065fde4, elementSize: 4 });
    assert.equal(arrayModel.pointerAt(2, parsed).hex, "0x0065FDEC");
    assert.equal(arrayModel.pointerAt(5, parsed).state, "one-past-end");
  }
  const fallback = arrayModel.FALLBACK_ARRAY_SAMPLE;
  for (const rows of [
    undefined,
    [],
    [["a + 0", "a[0] = 9", "no address", "x"]],
    [["a + 0", "a[0] = 9", "0x00001000", "x"], ["a + 2", "a[2] = 4", "0x00001008", "x"]],
    [["b + 0", "b[0] = 9", "0x00001000", "x"], ["b + 1", "b[1] = 8", "0x00001004", "x"]],
  ] as Array<Array<Array<string>> | undefined>) {
    assert.deepEqual(arrayModel.parseArraySample(rows), fallback);
  }
});

/* ---------------- loop-control ---------------- */

function referenceLoop(limit: number, divisor: number, mode: loopModel.LoopMode) {
  const iterations: Array<{
    i: number; nBefore: number; nAfter: number; iAfter: number;
    remainder: number; conditionTrue: boolean; skipped: boolean; exited: boolean;
  }> = [];
  let i = 0;
  let n = 0;
  let reason: "break" | "condition" = "condition";
  while (i < limit) {
    const remainder = i % divisor;
    const conditionTrue = remainder !== 0;
    const nBefore = n;
    if (conditionTrue && mode === "break") {
      reason = "break";
      iterations.push({ i, nBefore, nAfter: n, iAfter: i, remainder, conditionTrue, skipped: false, exited: true });
      break;
    }
    if (!conditionTrue) n += 1;
    const iterationI = i;
    i += 1;
    iterations.push({ i: iterationI, nBefore, nAfter: n, iAfter: i, remainder, conditionTrue, skipped: conditionTrue, exited: false });
  }
  return { iterations, output: n, finalI: i, reason };
}

test("loop-control: chapter sample traces continue to n=4 and break to n=1", () => {
  const sample = { limit: 10, divisor: 3 };
  const cont = loopModel.traceLoop(sample, "continue");
  assert.equal(cont.length, 11);
  assert.equal(cont[0]!.kind, "iteration");
  if (cont[0]!.kind === "iteration") {
    assert.equal(cont[0]!.i, 0);
    assert.equal(cont[0]!.nBefore, 0);
    assert.equal(cont[0]!.nAfter, 1);
    assert.equal(cont[0]!.conditionTrue, false);
  }
  const second = cont[1]!;
  assert.equal(second.kind, "iteration");
  if (second.kind === "iteration") {
    assert.equal(second.i, 1);
    assert.equal(second.conditionTrue, true);
    assert.equal(second.skipped, true);
    assert.equal(second.nAfter, 1);
    assert.equal(second.iAfter, 2);
  }
  assert.deepEqual(cont.at(-1), {
    kind: "output", step: 10, i: 10, n: 4, output: 4, reason: "condition",
  });
  assert.equal(loopModel.loopOutput(sample, "continue"), 4);

  const brk = loopModel.traceLoop(sample, "break");
  assert.equal(brk.length, 3);
  const breakStep = brk[1]!;
  assert.equal(breakStep.kind, "iteration");
  if (breakStep.kind === "iteration") {
    assert.equal(breakStep.i, 1);
    assert.equal(breakStep.exited, true);
    assert.equal(breakStep.nAfter, 1);
    assert.equal(breakStep.iAfter, 1);
  }
  assert.deepEqual(brk.at(-1), {
    kind: "output", step: 2, i: 1, n: 1, output: 1, reason: "break",
  });
  assert.equal(loopModel.loopOutput(sample, "break"), 1);
});

test("loop-control: exhaustive small bounds match an independent simulation and closed forms", () => {
  for (let limit = 1; limit <= 16; limit += 1) {
    for (let divisor = 1; divisor <= 8; divisor += 1) {
      for (const mode of ["continue", "break"] as const) {
        const trace = loopModel.traceLoop({ limit, divisor }, mode);
        const expected = referenceLoop(limit, divisor, mode);
        const iterations = trace.filter((step) => step.kind === "iteration");
        assert.deepEqual(
          iterations.map((step) => {
            assert.equal(step.kind, "iteration");
            return {
              i: step.i, nBefore: step.nBefore, nAfter: step.nAfter, iAfter: step.iAfter,
              remainder: step.remainder, conditionTrue: step.conditionTrue,
              skipped: step.skipped, exited: step.exited,
            };
          }),
          expected.iterations,
          `${limit}/${divisor}/${mode}`,
        );
        const output = trace.at(-1)!;
        assert.equal(output.kind, "output");
        if (output.kind === "output") {
          assert.equal(output.output, expected.output);
          assert.equal(output.i, expected.finalI);
          assert.equal(output.reason, expected.reason);
        }
        // Closed forms for the whole program.
        const continueCount = Math.floor((limit - 1) / divisor) + 1;
        const breakCount = divisor === 1 ? limit : 1;
        assert.equal(loopModel.loopOutput({ limit, divisor }, "continue"), continueCount);
        assert.equal(loopModel.loopOutput({ limit, divisor }, "break"), breakCount);
      }
    }
  }
  assert.deepEqual(loopModel.sanitizeLoopSample({ limit: 0, divisor: 3 }), loopModel.FALLBACK_LOOP_SAMPLE);
  assert.deepEqual(loopModel.sanitizeLoopSample({ limit: 10, divisor: 0 }), loopModel.FALLBACK_LOOP_SAMPLE);
  assert.deepEqual(loopModel.sanitizeLoopSample({ limit: 10.5, divisor: 3 }), loopModel.FALLBACK_LOOP_SAMPLE);
});

test("loop-control: snapshot rows carry the chapter bounds and fall back on malformed rows", () => {
  for (const lang of ["zh", "en"] as const) {
    const rows = cppSnapshot("loop-control", { book: "campus-cpp-programming", chapter: "03-control-flow" }, lang)!.rows!;
    assert.deepEqual(loopModel.parseLoopSample(rows), { limit: 10, divisor: 3 });
    const text = rows.map((row) => row.join(" ")).join(" ");
    assert.match(text, /i < 10/);
    assert.match(text, /i % 3/);
  }
  assert.deepEqual(loopModel.parseLoopSample(undefined), loopModel.FALLBACK_LOOP_SAMPLE);
  assert.deepEqual(loopModel.parseLoopSample([["no tokens here"]]), loopModel.FALLBACK_LOOP_SAMPLE);
  assert.deepEqual(loopModel.parseLoopSample([["for (i = 0; i < 0; i++)", "i % 3"]]), loopModel.FALLBACK_LOOP_SAMPLE);
  assert.deepEqual(loopModel.parseLoopSample([["for (i = 0; i < 10; i++)", "i % 0"]]), loopModel.FALLBACK_LOOP_SAMPLE);
});

/* ---------------- merge-windows ---------------- */

test("merge-windows: group 1 keeps three windows, group 2 merges the touch at 4, containment keeps max", () => {
  const group1 = mergeModel.mergeTrace([
    { start: 1, end: 3 },
    { start: 2, end: 6 },
    { start: 8, end: 10 },
    { start: 15, end: 18 },
  ]);
  assert.equal(group1.wasSorted, true);
  assert.equal(group1.steps.length, 4);
  assert.deepEqual(group1.result, [
    { start: 1, end: 6 },
    { start: 8, end: 10 },
    { start: 15, end: 18 },
  ]);
  assert.equal(group1.steps[0]!.relation, "first");
  assert.equal(group1.steps[1]!.relation, "overlap");
  assert.equal(group1.steps[1]!.maxEnd, 6);
  assert.equal(group1.steps[2]!.relation, "disjoint");
  assert.equal(group1.steps[2]!.action, "new");
  assert.equal(group1.steps[3]!.relation, "disjoint");
  assert.equal(group1.steps[3]!.countAfter, 3);

  const group2 = mergeModel.mergeTrace([{ start: 1, end: 4 }, { start: 4, end: 5 }]);
  assert.deepEqual(group2.result, [{ start: 1, end: 5 }]);
  assert.equal(group2.steps[1]!.relation, "touch");
  assert.equal(group2.steps[1]!.action, "merge");
  assert.equal(group2.steps[1]!.maxEnd, 5);
  assert.equal(group2.steps[1]!.looseRuleWouldSplit, true);
  assert.equal(group2.steps[1]!.countAfter, 1);

  const contained = mergeModel.mergeTrace([{ start: 1, end: 10 }, { start: 2, end: 5 }]);
  assert.deepEqual(contained.result, [{ start: 1, end: 10 }]);
  assert.equal(contained.steps[1]!.relation, "contained");
  assert.equal(contained.steps[1]!.maxEnd, 10);
  assert.deepEqual(contained.steps[1]!.lastBefore, { start: 1, end: 10 });
  assert.deepEqual(contained.steps[1]!.current, { start: 2, end: 5 });
});

test("merge-windows: sorting, ties, duplicates, immutability and invalid inputs", () => {
  const input = [
    { start: 5, end: 6 },
    { start: 1, end: 3 },
    { start: 2, end: 4 },
  ];
  const before = JSON.stringify(input);
  const trace = mergeModel.mergeTrace(input);
  assert.equal(JSON.stringify(input), before);
  assert.equal(trace.wasSorted, false);
  assert.deepEqual(trace.sorted, [
    { start: 1, end: 3 },
    { start: 2, end: 4 },
    { start: 5, end: 6 },
  ]);
  assert.deepEqual(trace.result, [
    { start: 1, end: 4 },
    { start: 5, end: 6 },
  ]);
  // Earlier snapshots stay independent of later mutations.
  assert.deepEqual(trace.steps[0]!.ansAfter, [{ start: 1, end: 3 }]);
  trace.steps[0]!.ansAfter[0]!.end = 99;
  assert.deepEqual(trace.steps[1]!.ansBefore, [{ start: 1, end: 3 }]);

  for (const order of [
    [{ start: 1, end: 10 }, { start: 1, end: 3 }],
    [{ start: 1, end: 3 }, { start: 1, end: 10 }],
  ]) {
    assert.deepEqual(mergeModel.mergeTrace(order).result, [{ start: 1, end: 10 }]);
  }
  assert.deepEqual(mergeModel.mergeTrace([{ start: 2, end: 2 }, { start: 2, end: 2 }]).result, [{ start: 2, end: 2 }]);
  assert.deepEqual(mergeModel.mergeTrace([{ start: 4, end: 4 }, { start: 4, end: 4 }]).steps[1]!.relation, "touch");
  assert.deepEqual(mergeModel.mergeTrace([{ start: 0, end: 0 }]).result, [{ start: 0, end: 0 }]);
  assert.deepEqual(mergeModel.mergeTrace([]).result, []);

  assert.throws(() => mergeModel.mergeTrace([{ start: 5, end: 4 }]), RangeError);
  assert.throws(() => mergeModel.mergeTrace([{ start: 1.5, end: 4 }]), RangeError);
});

test("merge-windows: random interval sets match an independent coverage check", () => {
  let seed = 0x5eed1234;
  const random = (max: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % (max + 1);
  };
  const covers = (intervals: readonly mergeModel.Interval[], point: number) =>
    intervals.some(({ start, end }) => point >= start && point <= end);
  for (let trial = 0; trial < 300; trial += 1) {
    const count = random(7);
    const input: mergeModel.Interval[] = [];
    for (let i = 0; i < count; i += 1) {
      const a = random(20);
      const b = random(20);
      input.push({ start: Math.min(a, b), end: Math.max(a, b) });
    }
    const trace = mergeModel.mergeTrace(input);
    const result = trace.result;
    // Strictly separated and sorted.
    for (let i = 0; i < result.length; i += 1) {
      const item = result[i]!;
      assert.ok(item.start <= item.end);
      if (i > 0) assert.ok(item.start > result[i - 1]!.end, `trial ${trial}: ${JSON.stringify(input)}`);
    }
    // Same membership on every integer and half-integer point.
    for (let point = -0.5; point <= 20.5; point += 0.5) {
      assert.equal(covers(result, point), covers(input, point), `trial ${trial} point ${point}: ${JSON.stringify(input)}`);
    }
    // Shuffling the input cannot change the merged windows.
    const reversed = [...input].reverse();
    assert.deepEqual(mergeModel.mergeTrace(reversed).result, result, `trial ${trial}: reversed`);
    const rotated = input.length ? [...input.slice(1), input[0]!] : [];
    assert.deepEqual(mergeModel.mergeTrace(rotated).result, result, `trial ${trial}: rotated`);
  }
});

test("merge-windows: snapshot rows round-trip and malformed rows fall back", () => {
  for (const lang of ["zh", "en"] as const) {
    const rows = cppSnapshot("merge-windows", { book: "campus-cpp-programming", chapter: "24-oj-final-exam-02" }, lang)!.rows!;
    const presets = mergeModel.mergePresetsFromRows(rows);
    assert.equal(presets.length, 3);
    assert.deepEqual(presets[0]!.input, [
      { start: 1, end: 3 }, { start: 2, end: 6 }, { start: 8, end: 10 }, { start: 15, end: 18 },
    ]);
    assert.deepEqual(mergeModel.mergeTrace(presets[0]!.input).result, [
      { start: 1, end: 6 }, { start: 8, end: 10 }, { start: 15, end: 18 },
    ]);
    assert.deepEqual(presets[1]!.input, [{ start: 1, end: 4 }, { start: 4, end: 5 }]);
    assert.deepEqual(mergeModel.mergeTrace(presets[1]!.input).result, [{ start: 1, end: 5 }]);
    assert.deepEqual(presets[2]!.input, [{ start: 1, end: 10 }, { start: 2, end: 5 }]);
    assert.deepEqual(mergeModel.mergeTrace(presets[2]!.input).result, [{ start: 1, end: 10 }]);
    for (const preset of presets) {
      assert.deepEqual(preset.statedOutput, mergeModel.mergeTrace(preset.input).result);
    }
  }
  const fallback = mergeModel.FALLBACK_MERGE_PRESETS.map((preset) => preset.input);
  assert.deepEqual(mergeModel.mergePresetsFromRows(undefined).map((preset) => preset.input), fallback);
  assert.deepEqual(mergeModel.mergePresetsFromRows([]).map((preset) => preset.input), fallback);
  for (const badRows of [
    [
      ["A", "[1,4] [4,5] → wrong [1,4] [4,5]"],
      ["B", "[2,3] → [2,3]"],
      ["C", "[5,6] → [5,6]"],
    ],
    [
      ["A", "[1,4] [4,5] no arrow [1,5]"],
      ["B", "[2,3] → [2,3]"],
      ["C", "[5,6] → [5,6]"],
    ],
    [
      ["A", "[1,4] [4,5] → [1,5]"],
      ["B", "[2,3] → [2,3]"],
    ],
  ]) {
    assert.deepEqual(mergeModel.mergePresetsFromRows(badRows).map((preset) => preset.input), fallback);
  }
});

/* ---------------- cppSnapshot contract ---------------- */

test("cppSnapshot: exact shape, bilingual rows, <= 4 columns and strict chapter ownership", () => {
  for (const { book, chapter, scene } of TARGETS) {
    for (const lang of ["zh", "en"] as const) {
      const snapshot = cppSnapshot(scene, { book, chapter }, lang);
      assert.ok(snapshot, `${scene}/${lang}`);
      assert.deepEqual(Object.keys(snapshot).sort(), ["rows", "scene", "takeaway", "title"]);
      assert.equal(snapshot.scene, scene);
      assert.ok(snapshot.title.length > 0 && snapshot.takeaway.length > 0);
      assert.ok(Array.isArray(snapshot.rows) && snapshot.rows.length > 0);
      for (const row of snapshot.rows!) {
        assert.ok(Array.isArray(row));
        assert.ok(row.length >= 2 && row.length <= 4, `${scene}: ${JSON.stringify(row)}`);
        assert.ok(row[0]!.trim().length > 0);
        assert.ok(row.every((cell) => typeof cell === "string" && cell.length > 0));
      }
      assert.deepEqual(cppSnapshot(scene, { book, chapter }, lang), snapshot);
    }
    const zh = cppSnapshot(scene, { book, chapter }, "zh")!;
    const en = cppSnapshot(scene, { book, chapter }, "en")!;
    assert.notEqual(zh.title, en.title);
    assert.notEqual(zh.takeaway, en.takeaway);
    assert.notDeepEqual(zh.rows, en.rows);
    // Unknown language strings fall back to the chapter's Chinese text.
    assert.deepEqual(cppSnapshot(scene, { book, chapter }, "fr"), zh);
  }
  assert.equal(cppSnapshot("array-offset", { book: "campus-cpp-programming", chapter: "03-control-flow" }, "zh"), undefined);
  assert.equal(cppSnapshot("loop-control", { book: "campus-cpp-programming", chapter: "05-pointers" }, "zh"), undefined);
  assert.equal(cppSnapshot("merge-windows", { book: "campus-cpp-programming", chapter: "23-oj-final-review-02" }, "zh"), undefined);
  assert.equal(cppSnapshot("knapsack-order", { book: "campus-cpp-programming", chapter: "23-oj-final-review-02" }, "zh"), undefined);
  assert.equal(cppSnapshot("array-offset", { book: "mit-linear-algebra", chapter: "05-pointers" }, "zh"), undefined);
  assert.equal(cppSnapshot("array-offset", undefined as never, "zh"), undefined);
});

test("client scene bundle does not embed private chapter samples or answers", () => {
  const clientFiles = [
    "array-offset.tsx", "array-offset-model.ts",
    "loop-control.tsx", "loop-control-model.ts",
    "merge-windows.tsx", "merge-windows-model.ts",
    "visual-cpp.module.css",
  ].map((name) => readSource(join("components", "interactive", "scenes", name)));
  const joined = clientFiles.join("\n");
  for (const secret of ["0065FDE4", "0065FDEC", "0065FDF8", "1, 3, 5, 7, 9", "15, 18", "[1, 10] [2, 5]", "[1, 4] [4, 5]", "limit: 10", "divisor: 3"]) {
    assert.ok(!joined.includes(secret), `client scene code must not embed ${secret}`);
  }
  // The snapshot builder is server-only and holds the private samples.
  const builder = readSource("lib/visual-cpp.ts");
  assert.ok(builder.includes("0065fde4"));
  assert.ok(builder.includes("limit: 10"));
  assert.ok(builder.includes("start: 15, end: 18"));
  assert.ok(!/from\s+["']react["']|from\s+["']@\/components\/ui-text["']|use client/.test(builder));
  // Scene entry points follow the shared naming and frame contract.
  for (const { scene, exportName } of TARGETS) {
    const source = readSource(join("components", "interactive", "scenes", `${scene}.tsx`));
    assert.match(source, new RegExp(`export function ${exportName}\\(\\{ snapshot, onFirstFrame \\}: SceneComponentProps\\)`));
    assert.match(source, /^"use client";/);
    assert.ok(source.includes("InteractiveFrame"));
    assert.match(source, /inline[\s\S]*stageHeight="auto"|stageHeight="auto"[\s\S]*inline/);
    assert.ok(source.includes("useLayoutEffect"));
    assert.ok(source.includes("onFirstFrame?.()"));
    assert.ok(source.includes('sceneId="' + scene + '"'));
    assert.ok(source.includes("onKeyDown"));
    for (const key of ["ArrowLeft", "ArrowRight", "Home", "End", '"r"', "UiText", "uiLabel"]) {
      assert.ok(source.includes(key), `${scene}: missing ${key}`);
    }
    for (const forbidden of ["setInterval", "setTimeout", "requestAnimationFrame", "autoPlay", "autoPlay"]) {
      assert.ok(!source.includes(forbidden), `${scene}: must not autoplay (${forbidden})`);
    }
  }
  const css = readSource(join("components", "interactive", "scenes", "visual-cpp.module.css"));
  assert.ok(css.includes("font-size: 1rem"));
  assert.ok(css.includes(".probeText"));
  assert.ok(css.includes(".root .code code"));
  assert.ok(css.includes(':global(html[data-theme="dark"]) .root'));
  assert.ok(css.includes("min-width: 0"));
  assert.ok(css.includes("flex-wrap: wrap"));
  assert.ok(css.includes("overflow-wrap: anywhere"));
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"));
  assert.ok(!/\.btn:hover\s*\{[^}]*(transform|box-shadow)/.test(css));
});

/* ---------------- chapter content ---------------- */

test("three C++ chapters add a top-level fence, italic reading guide, migration question and real fallback", () => {
  for (const target of TARGETS) {
    const body = chapterBody(target.chapter);
    const lines = body.split(/\r?\n/);
    const matches = [...studyFences(lines)].filter((block) => block.spec?.scene === target.scene);
    assert.equal(matches.length, 1, target.chapter);
    const fence = matches[0]!;
    assert.equal(fence.interactive, true);
    assert.deepEqual(fence.spec, { scene: target.scene, fallback: target.fallback });
    assert.equal(lines[fence.start], "```interactive", "fence must start at column 0");
    assert.equal(lines[fence.start - 1], "", "blank line before fence");
    assert.equal(lines[fence.end], "", "blank line after fence");
    const after = lines.slice(fence.end).find((line) => line.trim()) ?? "";
    assert.match(after, /^\*读图说明：.*\*$/);
    assert.doesNotMatch(after, /^>\s*\*/, "reading guide stays outside blockquotes");
    const migration = lines.slice(fence.end).find((line) => line.startsWith("**迁移题**"));
    assert.ok(migration && migration.length > 20, `${target.chapter}: migration question`);
    assert.ok(existsSync(resolve(PROJECT_ROOT, "public" + target.fallback)), target.fallback);
  }
});

test("OJ 24 F keeps its original question, solution, figure and keys while the scene stays outside the fold", () => {
  const body = chapterBody("24-oj-final-exam-02");
  const lines = body.split(/\r?\n/);
  const fence = [...studyFences(lines)].find((block) => block.spec?.scene === "merge-windows")!;
  assert.ok(fence);
  const fenceLine = fence.start + 1;
  const understandLine = lines.findIndex((line) => line.startsWith("> **理解关键**：按左端点排序后"));
  const summaryLine = lines.findIndex((line) => line.trim() === "## 总结");
  assert.ok(understandLine > 0 && summaryLine > understandLine);
  assert.ok(fence.start > understandLine && fence.start < summaryLine, "fence sits after 理解关键 and before 总结");

  // Original wording, solution code and figure remain untouched.
  assert.ok(body.includes("![区间合并过程。先将 [1, 3] 和 [2, 6] 合并为 [1, 6]，再与 [5, 8] 合并为 [1, 8]。](/images/campus-cpp-programming/oj24-f-interval-merge-zh.svg)"));
  assert.ok(body.includes("ans[count - 1].end = max(ans[count - 1].end, a[i].end);"));
  assert.ok(body.includes("**解答**") && body.includes("**解析**"));
  assert.ok(body.includes("> **误区**："));
  assert.ok(body.includes("> **理解关键**：按左端点排序后"));

  // Existing question keys and fingerprints stay identical (offsets after F may shift).
  const index = JSON.parse(readFileSync(join(PROJECT_ROOT, "content", "question-index.json"), "utf8"));
  const stored = index["campus-cpp-programming/24-oj-final-exam-02/zh"].questions as Array<{
    key: string; fingerprint: string; start: number; answer: number; end: number; title?: string;
  }>;
  assert.deepEqual(
    stored.map((q) => q.key),
    ["card-s435c93-ex-1", "card-s405c8e-ex-1", "card-s415c90-ex-1", "card-s3e5c8b-ex-1", "card-s3f5c8d-ex-1", "card-s3c5c88-ex-1"],
  );
  const hash = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 24);
  for (const question of stored) {
    const prompt = questionStem(body, question);
    const normalized = prompt
      .replace(/<!--.*?-->/g, "")
      .replace(/^(?:#+\s*|\*\*)?(?:第\s*\d+\s*题|[（(]\d+[）)]|[A-Z]\b)/gm, "")
      .replace(/\s/g, "");
    assert.equal(hash(normalized), question.fingerprint, question.key);
  }

  const context = { book: "campus-cpp-programming", chapter: "24-oj-final-exam-02" };
  const snapshot = cppSnapshot("merge-windows", context, "zh")!;
  const key = instanceKey(context, "zh", "merge-windows", fenceLine);
  const win = new Window();
  try {
    const root = win.document.createElement("div");
    root.innerHTML = renderToStaticMarkup(
      createElement(ServerMarkdown, {
        markdown: body,
        lang: "zh",
        studyProfile: "campus-stem",
        questions: stored,
        sceneContext: context,
        sceneSnapshots: { [key]: snapshot },
      }),
    );
    const scene = root.querySelector('[data-study-scene="merge-windows"]');
    assert.ok(scene);
    assert.equal(root.querySelectorAll('[data-study-scene="merge-windows"]').length, 1);
    assert.equal(scene.closest('[data-fold-kind],[data-card-kind="question"]'), null, "scene must stay outside folds/cards");
    assert.equal(root.querySelectorAll(".fold-proof [data-study-scene]").length, 0);
    assert.equal(root.querySelectorAll(".fold-proof .study-live, .fold-proof .study-static").length, 0);
    // Authorized static frame is readable without scripts.
    const still = scene.querySelector(".study-still");
    assert.ok(still);
    assert.ok(still.textContent?.includes(snapshot.title));
    assert.ok(still.textContent?.includes(snapshot.takeaway));
    assert.equal(still.querySelectorAll("table tr").length, snapshot.rows!.length);
    assert.ok(still.querySelectorAll("img").length >= 1);
    // Original figure and question card still render; the fold still holds the solution.
    assert.equal(root.querySelectorAll('[data-question-key="card-s3c5c88-ex-1"]').length, 1);
    assert.ok(root.querySelectorAll("img").length >= 2, "original F figure must remain");
    const fold = root.querySelector(".fold-proof");
    assert.ok(fold && fold.textContent?.includes("#include"));
    assert.doesNotMatch(fold?.textContent ?? "", /读图说明|迁移题|区间合并：逐个并入有序窗口/);
    // Reading guide and migration question stay visible outside the fold.
    const paragraphs = [...root.querySelectorAll("p")];
    const guide = paragraphs.find((p) => p.textContent?.includes("读图说明：三组窗口"));
    const migration = paragraphs.find((p) => p.textContent?.includes("迁移题"));
    assert.ok(guide && !guide.closest("[data-fold-kind]"));
    assert.ok(migration && !migration.closest("[data-fold-kind]"));
  } finally {
    win.close();
  }
});
