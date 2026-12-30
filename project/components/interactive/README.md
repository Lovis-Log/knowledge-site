# LovisMind Interactive Visuals Spec & Registry

## Visual & UX Baseline (All 47+ Scenes: Canvas, SVG, and DOM)

- **Unified frameless chrome**: Every interactive visual uses `<InteractiveFrame>` (or SSR-safe matching `.pack-pass` chrome for pure server-rendered tables) with top/bottom `1px solid var(--line-strong)` dividers, top-left `交互 / Interactive` pill badge, non-`<p>` title (prevents `.prose p` margin drift), and consistent `34px / 9px` controls (`38px` touch targets).
- **Brand custom cursors (zero OS leaks)**: Never write bare `cursor: grab`, `cursor: grabbing`, `cursor: ew-resize`, or inline `cursor: "pointer"`. Always pair with LovisMind brand SVG cursors:
  - Clickable controls / SVG nodes / slider track: `url("/brand/cursor-ring.svg") 16 16, pointer`
  - Draggable handles / canvas drag / slider thumb: `url("/brand/cursor-grab.svg") 14 14, grab` (active: `url("/brand/cursor-grabbing.svg") 14 14, grabbing`)
  - Horizontal scrub strips: `url("/brand/cursor-resize-ew.svg") 14 14, ew-resize`
- **Visual clarity over text walls**: Show state visually (e.g., baseline row + curved dependency arcs in `knapsack-order`, thermal rod + stencil arrows in `heat-stencil`, sequential game tree in `backward-choice`). Keep Canvas labels `>= 11.5–12px` (never `9–10.5px`). Never put multi-paragraph tutorials inside components.
- **Anti-jump footer**: Desktop `.footer` stays single-line (`white-space: nowrap` with ellipsis on `.probe` and concise tabular `.readout`) so hover/drag never shifts page height.
- **Concise surrounding copy**: Controls must be self-explanatory. Do not add a pre-fence UI-tutorial paragraph above ```` ```interactive ````. Below the fence, keep at most **one** crisp italic sentence (`*读图说明：...*` ≤ 35–45 Chinese chars / `*Figure: ...*` ≤ 20 English words) pointing to the key observation; never append extra `*换条件：*` or `**迁移题**` paragraphs.

## How to Add a New Scene

1. **Decide first**: Follow `Knowledge Site/README.md` and `deepnotes/references/visuals.md` — use a static SVG for fixed relationships, reuse an existing scene when the math matches, and build a new scene only when manipulating a parameter or stepping reveals causality a static figure cannot.
2. **Extract pure model logic** in `scenes/<scene-id>-model.ts` (or `scenes/scene-math.ts`) so formulas/algorithms can be tested in Node without DOM.
3. **Create the scene component** in `scenes/<scene-id>.tsx`:
   - Mark `"use client"` and accept `{ sceneId, sceneContext, snapshot, onFirstFrame, onError }: SceneComponentProps`.
   - Render inside `<InteractiveFrame>` (use `inline` + `stageHeight="auto"` for responsive SVG/DOM diagrams).
   - For `<canvas>` scenes, drive via `createCanvasLoop()` from `@/lib/motion` so `draw()` returns `false` once settled and redraws on resize, `data-theme`, and `data-ui-lang`.
   - Support pointer/touch (`>= 24px` hit radius / `48px` handle diameter, `setPointerCapture`, blank-area `touch-action: pan-y pinch-zoom`, Escape/cancel restore) and keyboard (`tabIndex={0}`, arrow keys, `R` reset).
4. **Register the scene** in `scene-loaders.ts` and `registry.ts` (unique kebab-case ID, exact allowed `courses`).
5. **Add SSR first frame & heights**: Add a localized worked snapshot in `lib/scene-snapshots.ts` (or domain builder) and calibrate `lib/scene-heights.ts` in both UI languages so the static first frame, no-JS mode, and print view remain complete.
6. **Embed in Markdown** with a top-level fenced block:

````markdown
```interactive
scene: <scene-id>
fallback: /images/path/to/static-fallback.svg
```

*读图说明：一句点明核心观察焦点（≤ 45 字）。*
````

## Runtime, Exact Readouts & Verification

- `SceneHost` loads the runtime only in chapters containing scenes, warms modules near the viewport, stops at 8 seconds until explicit retry, and prints only the static layer.
- Keep numeric models separate from display; in algebra scenes render rational values with `mathReadout` (horizontal fraction bars).
- Before shipping, run `npx tsx --test scripts/tests/scene-runtime.test.ts scripts/tests/study-blocks.test.ts scripts/tests/repo-guardrails.test.ts` plus course-specific tests, and visually inspect desktop (1280px) and mobile (390px / 320px) in light & dark themes.
