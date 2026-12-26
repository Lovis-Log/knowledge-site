// WAAPI cannot resolve CSS custom properties in timing options. Match :root.
export const enter = { duration: 220, easing: "cubic-bezier(0.19, 1, 0.22, 1)" };
export const exit = { duration: 150, easing: "cubic-bezier(.4, 0, 1, 1)" };

/** Apply live OS changes to imperative transitions, just as CSS media queries do. */
export function animateUi(element: Element, frames: Keyframe[], timing: KeyframeAnimationOptions) {
  if (!element.animate || typeof matchMedia !== "function") return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches) return;
  const animation = element.animate(frames, timing);
  const finish = () => animation.finish();
  const clean = () => motion.removeEventListener("change", finish);
  motion.addEventListener("change", finish);
  void animation.finished.then(clean, clean);
  return animation;
}

/** Unmounted dialogs need to retain their top layer and focus trap through exit. */
export function dismissDialog(dialog: HTMLDialogElement | null, close: () => void) {
  if (!dialog?.open) return close();
  if (dialog.hasAttribute("data-exiting")) return;
  const animation = animateUi(dialog, [{ opacity: 0 }], { ...exit, fill: "forwards" });
  if (!animation) return close();
  dialog.dataset.exiting = "";
  dialog.inert = true;
  const finish = () => {
    dialog.inert = false;
    delete dialog.dataset.exiting;
    animation.cancel();
    if (dialog.isConnected && dialog.open) close();
  };
  void animation.finished.then(finish, finish);
}
