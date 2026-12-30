# LovisMind Interactive Canvas Registry

## How to Add a New Scene

1. **Extract pure model logic** in `scenes/scene-math.ts` or a dedicated pure `.ts` file so formulas/algorithms can be verified in Node without DOM.
2. **Create a scene component** in `scenes/<scene-id>.tsx`:
   - Mark `"use client"`.
   - Accept `{ sceneId }: SceneComponentProps`.
   - Render inside `<InteractiveFrame>` (which handles `data-highlight-ignore="true"`, bilingual `<UiText>` titles, dark/light theme tokens, 390px layout, and `tabular-nums` readouts).
   - Drive the `<canvas>` through `createCanvasLoop()` from `@/lib/motion` so `draw()` returns `false` once settled (no further frames requested by that loop) and automatically redraws on resize, theme switch (`data-theme`), and UI language switch (`data-ui-lang`).
   - Support pointer/touch (`>= 24px` hit radius + `setPointerCapture` for draggable handles) and keyboard (`tabIndex={0}` + arrow keys / Space / `R`).
3. **Register the scene** in `registry.ts`. Declare a literal import in `scene-loaders.ts`, reuse it for the registry lazy component and append a `SceneDefinition` to `BUILTIN_SCENES`. Use a unique kebab-case ID and the exact course slug. Runtime registrations are for temporary extensions only.
4. **Embed in Markdown** with a standard fenced code block:

````markdown
```interactive
scene: <scene-id>
fallback: /images/path/to/static-fallback.svg
```
````

Unknown `scene` values throw synchronously from `InteractiveCanvas` (`index.tsx`) so the outer Markdown error boundary can fall back to the declared static `fallback` image.

Use an existing local image under `/images/` or `/course-materials/`. Keep the access policy of the original asset. From `project/`, run `node --import tsx --test scripts/tests/study-blocks.test.ts` to check the actual lesson declarations, scene ownership, fallback files, prerequisites and reference values. Add a numerical or algorithmic boundary case for each new model.

## First frame and recovery

- Choose a specific question. Use a static figure for a fixed relationship, a reversible table for discrete writes, or a local handle for continuous input. Keep a visible explanation of the result beside the figure. A second copy of a preceding illustration belongs only in recovery.
- The chapter page supplies authorized data through `buildSceneSnapshots`. Key each instance by book, chapter, content language, scene and source line. Both Markdown paths share `sceneProps` and `StudyScene`. Never infer a preset from the URL or UI language. Keep chapter answers out of client bundles.
- Add a localized worked example to a server snapshot builder and an independent reference case to `scripts/tests`. A snapshot must carry the key relationship even when the image fails. Check the static row labels, numerical values, screen reader order and printed result. Calibrate `scene-heights.ts` from the rendered reader in both languages. Allow zoom to increase height.
- `SceneHost` loads the runtime only in chapters with scenes. Warm modules near the viewport, mount visible instances and keep a single accessible layer. Stop at eight seconds until explicit retry. Late results cannot replace the fallback. Canvas readiness requires a successful visible, nonzero frame. Report failures locally and clean up observers on disposal.
- Use `inline` and `stageHeight="auto"` for variable-height diagrams. Keep blank space scrollable, reserve at least a 48 px diameter for a two-dimensional handle, coalesce movement per frame, restore on Escape or cancellation and support keyboard adjustment. Verify sleep offscreen and while idle.
- Check `scene-runtime.test.ts`, `study-blocks.test.ts`, the course-specific models and the real chapter in both themes. For a question, confirm that the next solution paragraph stays folded and favorite text contains neither the fence nor its guide. Roll back a single example by restoring its Markdown and rebuilding the question and image indexes.

### Exact readouts

Keep the numeric model separate from display. In algebra scenes, render rational values with `mathReadout` for both the initial table and updated DOM. Use aligned text and a horizontal rule inside SVG. Leave program syntax, units and counters alone. Check negative signs, narrow rows, print output and the slider's accessible value.
