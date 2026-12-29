import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";

const css = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/font/local")
      return { shortCircuit: true, url: "data:text/javascript,export default () => ({variable:'test-font'})" };
    return next(specifier, context);
  },
  load(url, context, next) {
    if (/\.module\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default new Proxy({}, {get: (_, key) => key});" };
    }
    return next(url, context);
  },
});
const [{ AuthScreen }, { AuthModal }, { LandingPage }] = await Promise.all([
  import("../../components/landing/auth-screen"),
  import("../../components/landing/auth-modal"),
  import("../../components/landing/landing-page"),
]);
const { EmailCodeFields } = await import("../../components/email-code-fields");
css.deregister();

async function withDom(run: (window: Window, render: (node: ReactNode) => Promise<void>) => Promise<void>) {
  const window = new Window({ url: "https://lovismind.example/login/?next=%2Flibrary%2F" });
  const globals = {
    window, document: window.document, location: window.location, HTMLElement: window.HTMLElement, FormData: window.FormData,
    MutationObserver: window.MutationObserver, IS_REACT_ACT_ENVIRONMENT: true,
    self: window, matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  };
  const previous = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  const container = window.document.createElement("main");
  window.document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  try {
    await run(window, (node) => act(async () => root.render(node)));
  } finally {
    await act(async () => root.unmount());
    await window.close();
    for (const [key, original] of previous) {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

test("the same registration link stays available when the landing session resolves", async (t) => {
  const session = Promise.withResolvers<Response>();
  t.mock.method(globalThis, "fetch", () => session.promise);
  await withDom(async ({ document }, render) => {
    Object.defineProperty(document, "fonts", { value: { ready: Promise.resolve() } });
    await render(createElement(LandingPage));
    const link = document.querySelector('#top a[href^="/register"]');
    assert.ok(link);
    assert.match(link.textContent!, /创建账号/);
    assert.match(document.querySelector("#landing-account-entry")!.textContent!, /登录/);
    await act(async () => session.resolve(Response.json({ user: { username: "reader" } })));
    assert.match(document.querySelector("#landing-account-entry")!.textContent!, /书库/);
    assert.equal(document.querySelector('#top a[href^="/register"]'), link);
    assert.match(document.querySelector("#entrance")!.textContent!, /邮箱注册/);
  });
});

test("registration and recovery offer to send the first code before an address is entered", async () => {
  for (const view of ["register", "reset-password"] as const) {
    await withDom(async ({ document }, render) => {
      await render(createElement(AuthScreen, { view }));
      const button = document.querySelector(".codeRow button");
      assert.match(button!.textContent!, /发送验证码/);
      assert.match(button!.textContent!, /Send code/);
      if (view === "reset-password") {
        assert.doesNotMatch(document.body.textContent!, /凭据|credential/i);
        assert.equal(document.querySelector('input[name="token"]'), null);
      }
    });
  }
});

test("the standalone login page reuses the modal form and keeps registration and reset routes", async () => {
  await withDom(async (window, render) => {
    await render(createElement(AuthScreen, { view: "login" }));

    const { document } = window;
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.ok(document.querySelector("form"));
    assert.equal(
      document.querySelector('input[name="email"]')!.getAttribute("autocomplete"),
      "username",
    );
    assert.equal(
      document.querySelector('input[name="password"]')!.getAttribute("autocomplete"),
      "current-password",
    );
    assert.match(document.querySelector("#authHeading")!.textContent!, /欢迎回来/);
    assert.match(document.querySelector("#authHeading")!.textContent!, /Welcome back/);

    const hrefs = [...document.querySelectorAll(".authPane a")].map((link) => link.getAttribute("href"));
    assert.deepEqual(hrefs.map(href => href?.split("?")[0]), ["/register/", "/reset-password/"]);
    assert.match(document.querySelector(".authPane")!.textContent!, /注册账号/);
    assert.match(document.querySelector(".authPane")!.textContent!, /Forgot password/);
    assert.equal(document.querySelector(".authSub"), null, "filler auth subtitle should stay removed");
    const legacy = [...document.querySelectorAll('button[type="button"]')].find(button => button.textContent?.includes("使用旧用户名登录"));
    assert.equal(legacy, undefined, "legacy username sign-in button should stay removed");
    assert.equal(document.querySelector('input[name="username"]'), null);
  });
});

test("the landing dialog still owns the dialog semantics and close control", async () => {
  await withDom(async (window, render) => {
    const trigger = window.document.createElement("button");
    window.document.body.append(trigger);
    await render(createElement(AuthModal, {
      view: "login",
      returnFocusTo: trigger as unknown as HTMLElement,
      onClose: () => {},
    }));

    const dialog = window.document.querySelector('[role="dialog"]');
    assert.ok(dialog);
    assert.equal(dialog.getAttribute("aria-modal"), "true");
    assert.ok(dialog.querySelector(".authClose"));
    assert.ok(dialog.querySelector("form"));
    assert.match(dialog.textContent!, /Welcome back/);
  });
});

test("login suppresses duplicate submissions and shows the server retry interval", async t => {
  let posts = 0;
  t.mock.method(globalThis, "fetch", async (path: string) => {
    if (path.endsWith("csrf")) return Response.json({ token: "a".repeat(64) });
    posts++;
    return Response.json({ code: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": "42" } });
  });
  await withDom(async (window, render) => {
    await render(createElement(AuthScreen, { view: "login" }));
    const form = window.document.querySelector("form")!;
    await act(async () => {
      for (let i = 0; i < 2; i++) form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
    });
    assert.equal(posts, 1);
    assert.match(window.document.body.textContent, /42 秒后重试/);
    assert.match(window.document.body.textContent, /Try again in 42s/);
    assert.ok(form.querySelector('button[type="submit"]')!.hasAttribute("disabled"));
  });
});

test("email cooldown follows the normalized address and recovery keeps its account condition", async t => {
  t.mock.method(globalThis, "fetch", async (path: string) => path.endsWith("csrf")
    ? Response.json({ token: "a".repeat(64) }) : Response.json({ ok: true }, { status: 202 }));
  await withDom(async (window, render) => {
    await render(createElement(EmailCodeFields, { purpose: "reset", defaultEmail: "a@example.org" }));
    const button = window.document.querySelector("button")!;
    const input = window.document.querySelector("input")!;
    await act(async () => { button.click(); });
    assert.match(window.document.body.textContent, /If an active account/);
    assert.match(window.document.body.textContent, /spam folder/);
    assert.ok(button.disabled);
    const edit = (email: string) => act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(input, email);
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await edit("b@example.org");
    assert.equal(button.disabled, false);
    await edit("A@example.org");
    assert.equal(button.disabled, true);
  });
});
