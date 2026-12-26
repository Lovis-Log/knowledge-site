// WAAPI cannot resolve CSS custom properties in timing options. Match :root.
export const enter = { duration: 220, easing: "cubic-bezier(0.19, 1, 0.22, 1)" };
export const exit = { duration: 150, easing: "cubic-bezier(.4, 0, 1, 1)" };
export const sheetExit = { duration: 210, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

/** Apply live OS changes to imperative transitions, just as CSS media queries do. */
export function animateUi(element: Element, frames: Keyframe[], timing: KeyframeAnimationOptions) {
  if (!element.animate || typeof matchMedia !== "function") return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches) return;
  const animation = element.animate(frames, timing);
  const finish = () => {
    if (motion.matches && animation.playState === "running") animation.finish();
  };
  const clean = () => motion.removeEventListener("change", finish);
  motion.addEventListener("change", finish);
  void animation.finished.then(clean, clean);
  return animation;
}

/** Unmounted dialogs need to retain their top layer and focus trap through exit. */
export function dismissDialog(dialog: HTMLDialogElement | null, close: () => void) {
  if (!dialog?.open) return close();
  if (dialog.hasAttribute("data-exiting")) return;
  const animation = animateUi(dialog, [{ opacity: 1 }, { opacity: 0 }], { ...exit, fill: "forwards" });
  if (!animation) return close();
  dialog.dataset.exiting = "";
  dialog.inert = true;
  const finish = () => {
    const stillOpen = dialog.isConnected && dialog.open;
    // Close the top-layer dialog while opacity is still held at 0 so React's
    // asynchronous unmount never exposes a 1-frame flash after cancel().
    if (stillOpen) dialog.close();
    dialog.inert = false;
    delete dialog.dataset.exiting;
    animation.cancel();
    if (stillOpen) close();
  };
  void animation.finished.then(finish, finish);
}
