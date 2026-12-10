import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";

const css = registerHooks({
  load(url, context, next) {
    if (/\.module\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default new Proxy({}, {get: (_, key) => key});" };
    }
    return next(url, context);
  },
});
const { AccountSettings } = await import("../../components/account-settings");
css.deregister();

const settings = {
  username: "reader",
  role: "user",
  features: { changePassword: true, deleteAccount: true },
};

function json(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

async function withDom(run: (window: Window, render: (node: ReactNode) => Promise<void>, flush: () => Promise<void>) => Promise<void>) {
  const window = new Window({ url: "https://lovismind.example/settings/" });
  const globals = {
    window, document: window.document, location: window.location, HTMLElement: window.HTMLElement,
    MutationObserver: window.MutationObserver, FormData: window.FormData, IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  const container = window.document.createElement("main");
  window.document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  const flush = async () => {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  };
  try {
    await run(window, (node) => act(async () => root.render(node)), flush);
  } finally {
    await act(async () => root.unmount());
    await window.close();
    for (const [key, original] of previous) {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

function trigger(document: Window["document"], id: string) {
  const element = document.querySelector(`#account-trigger-${id}`);
  assert.ok(element, `missing ${id} trigger`);
  return element as unknown as HTMLButtonElement;
}

function disclosure(document: Window["document"], id: string) {
  const element = document.querySelector(`#account-panel-${id}`);
  assert.ok(element, `missing ${id} panel`);
  return element as unknown as HTMLElement;
}

test("the first account section is open without a lateral entrance", async () => {
  await withDom(async (window, render, flush) => {
    globalThis.fetch = (async () => json(settings)) as typeof fetch;
    await render(createElement(AccountSettings));
    await flush();

    const { document } = window;
    assert.equal(disclosure(document, "profile").hasAttribute("hidden"), false);
    assert.equal(disclosure(document, "profile").getAttribute("data-panel-slide"), null);
    assert.equal(disclosure(document, "password").hasAttribute("hidden"), true);
    assert.equal(trigger(document, "profile").getAttribute("aria-expanded"), "true");
  });
});

test("switching sections slides in from the target's side and unmounts the old form", async () => {
  await withDom(async (window, render, flush) => {
    globalThis.fetch = (async () => json(settings)) as typeof fetch;
    await render(createElement(AccountSettings));
    await flush();
    const { document } = window;

    await act(async () => { trigger(document, "password").click(); });
    assert.equal(disclosure(document, "password").getAttribute("data-panel-slide"), "forward");
    assert.equal(disclosure(document, "password").hasAttribute("hidden"), false);
    assert.equal(disclosure(document, "profile").hasAttribute("hidden"), true);
    // The renamed-username field leaves the DOM with its panel; no hidden form
    // keeps stale credentials around.
    assert.equal(document.querySelector('#account-panel-profile input'), null);
    assert.ok(document.querySelector('#account-panel-password input[name="password"]'));

    await act(async () => { trigger(document, "delete").click(); });
    assert.equal(disclosure(document, "delete").getAttribute("data-panel-slide"), "forward");
    assert.equal(document.querySelector('#account-panel-password input'), null);

    await act(async () => { trigger(document, "profile").click(); });
    assert.equal(disclosure(document, "profile").getAttribute("data-panel-slide"), "back");
    assert.equal(disclosure(document, "delete").hasAttribute("hidden"), true);
    assert.ok(document.querySelector('#account-panel-profile input[name="username"]'));
  });
});

test("closing a section returns focus to its trigger and resets the transition", async () => {
  await withDom(async (window, render, flush) => {
    globalThis.fetch = (async () => json(settings)) as typeof fetch;
    await render(createElement(AccountSettings));
    await flush();
    const { document } = window;

    await act(async () => { trigger(document, "password").click(); });
    const cancel = document.querySelector('#account-panel-password .account-settings__actions button[type="button"]');
    assert.ok(cancel);
    await act(async () => { (cancel as unknown as HTMLButtonElement).click(); });

    assert.equal(disclosure(document, "password").hasAttribute("hidden"), true);
    assert.equal(disclosure(document, "password").getAttribute("data-panel-slide"), null);
    assert.equal(document.activeElement, trigger(document, "password"));
  });
});

test("a busy section keeps its panel and blocks switching", async () => {
  await withDom(async (window, render, flush) => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/account/settings") return json(settings);
      if (url === "/api/auth/csrf") return json({ token: "a".repeat(64) });
      if (url === "/api/account/profile") return new Promise<Response>(() => {});
      throw new Error(`unexpected request ${url}`);
    }) as typeof fetch;
    await render(createElement(AccountSettings));
    await flush();
    const { document } = window;

    const form = document.querySelector("#account-panel-profile form") as unknown as HTMLFormElement;
    assert.ok(form);
    const password = document.querySelector("#rename-password") as unknown as HTMLInputElement;
    assert.ok(password);
    password.value = "current-secret";
    await act(async () => { form.requestSubmit(); });

    assert.equal(trigger(document, "profile").getAttribute("aria-disabled"), "true");
    assert.equal(trigger(document, "password").getAttribute("aria-disabled"), "true");
    await act(async () => { trigger(document, "password").click(); });
    assert.equal(disclosure(document, "profile").hasAttribute("hidden"), false);
    assert.equal(disclosure(document, "password").hasAttribute("hidden"), true);
  });
});