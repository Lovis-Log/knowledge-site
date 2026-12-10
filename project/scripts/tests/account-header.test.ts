import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";

const hooks = registerHooks({
  load(url, context, next) {
    if (/\.module\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default new Proxy({}, {get: (_, key) => key});" };
    }
    if (/[\\/]node_modules[\\/]next[\\/]navigation\.js$/.test(url)) {
      return {
        format: "module", shortCircuit: true,
        source: "export function usePathname(){ return globalThis.__testPathname ?? '/library/'; }",
      };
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
    if (/[\\/]components[\\/]submission-dialog\.tsx$/.test(url)) {
      return {
        format: "module", shortCircuit: true,
        source: `
          import { createElement } from "react";
          export function SubmissionDialog({ verified }) {
            return createElement("button", {
              type: "button", className: "test-submit", "data-verified": String(verified),
            }, "Submit");
          }
        `,
      };
    }
    if (/[\\/]components[\\/]donate-button\.tsx$/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export function DonateButton(){ return null; }" };
    }
    return next(url, context);
  },
});
const { AccountMenu } = await import("../../components/account-menu");
hooks.deregister();

type Account = { id: string; username: string; nickname: string; role: "user" | "admin"; status: string };
const reader: Account = { id: "u1", username: "reader", nickname: "Reader", role: "user", status: "active" };

function json(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

function meRequests() {
  const pending: Array<(user: Account | null) => void> = [];
  globalThis.fetch = ((input: RequestInfo | URL) => {
    if (String(input) !== "/api/auth/me") return Promise.reject(new Error(`unexpected request ${String(input)}`));
    return new Promise<Response>((resolve) => {
      pending.push((user) => resolve(json({ user })));
    });
  }) as typeof fetch;
  return pending;
}

async function withDom(pathname: string, run: (window: Window, render: (node: ReactNode) => Promise<void>, flush: () => Promise<void>) => Promise<void>) {
  (globalThis as unknown as { __testPathname: string }).__testPathname = pathname;
  const window = new Window({ url: `https://lovismind.example${pathname}` });
  const globals = {
    window, document: window.document, location: window.location, HTMLElement: window.HTMLElement,
    MutationObserver: window.MutationObserver, IS_REACT_ACT_ENVIRONMENT: true,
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
    Reflect.deleteProperty(globalThis, "__testPathname");
  }
}

test("protected pages hold the guestbook and submit slots until identity resolves", async () => {
  await withDom("/library/", async (window, render, flush) => {
    const requests = meRequests();
    await render(createElement(AccountMenu));
    await flush();
    const { document } = window;

    const holds = document.querySelectorAll(".site-nav__pending");
    assert.equal(holds.length, 2);
    const guestbookHold = holds[0];
    assert.equal(guestbookHold.tagName, "A");
    assert.equal(guestbookHold.getAttribute("href"), null);
    assert.equal(guestbookHold.getAttribute("aria-hidden"), "true");
    assert.equal(holds[1].getAttribute("aria-hidden"), "true");
    assert.equal(document.querySelector('a[href="/guestbook/"]'), null);
    assert.equal(document.querySelector(".test-submit"), null);

    assert.equal(requests.length, 1);
    await act(async () => { requests.shift()!(reader); });
    await flush();

    assert.equal(document.querySelectorAll(".site-nav__pending").length, 0);
    const guestbook = document.querySelector('a[href="/guestbook/"]');
    assert.ok(guestbook);
    assert.equal(guestbook.getAttribute("aria-hidden"), null);
    const submit = document.querySelector(".test-submit");
    assert.ok(submit);
    assert.equal(submit.getAttribute("data-verified"), "true");
  });
});

test("login pages never reserve signed-in destinations", async () => {
  await withDom("/login/", async (window, render, flush) => {
    const requests = meRequests();
    await render(createElement(AccountMenu));
    await flush();
    const { document } = window;

    assert.equal(document.querySelectorAll(".site-nav__pending").length, 0);
    await act(async () => { requests.shift()!(null); });
    await flush();
    assert.equal(document.querySelectorAll(".site-nav__pending").length, 0);
    assert.equal(document.querySelector('a[href="/guestbook/"]'), null);
    assert.ok(document.querySelector(".site-nav__account"));
  });
});

test("revalidating on focus swaps identical slots instead of removing the icons", async () => {
  await withDom("/library/", async (window, render, flush) => {
    const requests = meRequests();
    await render(createElement(AccountMenu));
    await flush();
    const { document } = window;
    await act(async () => { requests.shift()!(reader); });
    await flush();
    assert.equal(document.querySelectorAll(".site-nav__pending").length, 0);

    await act(async () => { window.dispatchEvent(new window.Event("focus")); });
    await flush();
    assert.equal(requests.length, 1);
    assert.equal(document.querySelectorAll(".site-nav__pending").length, 2);
    assert.ok(document.querySelector(".site-nav__account"));

    await act(async () => { requests.shift()!(reader); });
    await flush();
    assert.equal(document.querySelectorAll(".site-nav__pending").length, 0);
    assert.ok(document.querySelector('a[href="/guestbook/"]'));
  });
});

test("an authoritative signed-out answer clears the reserved slots", async () => {
  await withDom("/library/", async (window, render, flush) => {
    const requests = meRequests();
    await render(createElement(AccountMenu));
    await flush();
    const { document } = window;
    await act(async () => { requests.shift()!(null); });
    await flush();

    assert.equal(document.querySelectorAll(".site-nav__pending").length, 0);
    assert.equal(document.querySelector('a[href="/guestbook/"]'), null);
    assert.equal(document.querySelector(".test-submit"), null);
    assert.ok(document.querySelector(".site-nav__account"));
  });
});