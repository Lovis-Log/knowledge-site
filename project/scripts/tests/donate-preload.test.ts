import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import {
  Window,
  type HTMLButtonElement as DomButton,
  type HTMLDialogElement as DomDialog,
  type HTMLImageElement as DomImage,
} from "happy-dom";

const hooks = registerHooks({
  load(url, context, next) {
    if (/\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default {};" };
    }
    if (/[\\/]node_modules[\\/]next[\\/]navigation\.js$/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export function usePathname(){ return '/library/'; }" };
    }
    if (/[\\/]node_modules[\\/]next[\\/]link\.js$/.test(url)) {
      return {
        format: "module", shortCircuit: true,
        source: `
          import { createElement } from "react";
          export default function Link({ href, children, prefetch, scroll, replace, onNavigate, ...rest }) {
            return createElement("a", { href, ...rest }, children);
          }
        `,
      };
    }
    return next(url, context);
  },
});
const { DonateButton, warmQrCodes } = await import("../../components/donate-button");
hooks.deregister();

class PreloadImage {
  static created: PreloadImage[] = [];
  src = "";
  decoding = "";
  fetchPriority = "";
  onerror: (() => void) | null = null;
  constructor() { PreloadImage.created.push(this); }
  decode() { return Promise.resolve(); }
}

function replaceGlobals(values: Record<string, unknown>) {
  const previous = Object.entries(values).map(([key]) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  return () => {
    for (const [key, original] of previous) {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    }
  };
}

test("support QR preload warms both original codes on intent and retries a failed preload", () => {
  const window = new Window({ url: "https://lovismind.example/library/" });
  const restore = replaceGlobals({
    window,
    Image: PreloadImage,
    navigator: { connection: { saveData: true } },
  });
  try {
    PreloadImage.created.length = 0;

    // Idle warming respects data saver; pointer/keyboard intent does not wait.
    warmQrCodes();
    assert.equal(PreloadImage.created.length, 0);

    warmQrCodes(true);
    assert.deepEqual(
      PreloadImage.created.map((image) => image.src),
      ["/images/wechat-pay.png", "/images/alipay.jpg"],
    );
    assert.ok(PreloadImage.created.every((image) => image.decoding === "async" && image.fetchPriority === "high"));

    warmQrCodes(true);
    assert.equal(PreloadImage.created.length, 2);

    PreloadImage.created[0].onerror?.();
    warmQrCodes(true);
    assert.equal(PreloadImage.created.length, 3);
    assert.equal(PreloadImage.created[2].src, "/images/wechat-pay.png");
  } finally {
    restore();
    void window.close();
  }
});

test("the support dialog keeps both original QR images eager and high priority", async () => {
  const window = new Window({ url: "https://lovismind.example/library/" });
  Object.defineProperty(window, "requestIdleCallback", { configurable: true, value: () => 1 });
  Object.defineProperty(window, "cancelIdleCallback", { configurable: true, value: () => {} });
  const restore = replaceGlobals({
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    Image: PreloadImage,
    navigator: { connection: {} },
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const container = window.document.createElement("main");
  window.document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  try {
    await act(async () => root.render(createElement(DonateButton)));
    const trigger = window.document.querySelector<DomButton>(".donate__trigger");
    assert.ok(trigger);
    assert.equal(window.document.querySelector("dialog.donate-modal"), null);

    await act(async () => { trigger.click(); });
    const dialog = window.document.body.querySelector<DomDialog>("dialog.donate-modal");
    assert.ok(dialog);
    const images = [...dialog.querySelectorAll<DomImage>(".donate-modal__qr img")];
    assert.deepEqual(images.map((image) => image.getAttribute("src")), [
      "/images/wechat-pay.png",
      "/images/alipay.jpg",
    ]);
    for (const image of images) {
      assert.equal(image.getAttribute("loading"), "eager");
      assert.equal(image.getAttribute("decoding"), "async");
      assert.equal(image.getAttribute("fetchpriority"), "high");
    }
    assert.deepEqual(images.map((image) => [image.getAttribute("width"), image.getAttribute("height")]), [
      ["876", "985"],
      ["1024", "1164"],
    ]);
  } finally {
    await act(async () => root.unmount());
    restore();
    await window.close();
  }
});
