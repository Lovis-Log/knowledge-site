# LovisMind Interactive Canvas Registry

## How to Add a New Scene

1. **Extract pure model logic** (optional but recommended) in `scenes/scene-math.ts` or a dedicated pure `.ts` file so formulas/algorithms can be verified in Node without DOM.
2. **Create a scene component** in `scenes/<scene-id>.tsx`:
   - Mark `"use client"`.
   - Accept `{ sceneId }: SceneComponentProps`.
   - Render inside `<InteractiveFrame>` (which handles `data-highlight-ignore="true"`, bilingual `<UiText>` titles, dark/light theme tokens, 390px layout, and `tabular-nums` readouts).
   - Drive the `<canvas>` through `createCanvasLoop()` from `@/lib/motion` so `draw()` returns `false` once settled (0% idle CPU) and automatically redraws on resize, theme switch (`data-theme`), and UI language switch (`data-ui-lang`).
   - Support pointer/touch (`>= 24px` hit radius + `setPointerCapture` for draggable handles) and keyboard (`tabIndex={0}` + arrow keys / Space / `R`).
3. **Register the scene** by appending one `SceneDefinition` entry to `BUILTIN_SCENES` in `registry.ts` (or calling `registerInteractiveScene()`).
4. **Embed in Markdown** with a standard fenced code block:

````markdown
```interactive
scene: <scene-id>
fallback: /images/path/to/static-fallback.svg
```
````

Unknown `scene` values throw synchronously from `InteractiveCanvas` (`index.tsx`) so the outer Markdown error boundary can fall back to the declared static `fallback` image.
