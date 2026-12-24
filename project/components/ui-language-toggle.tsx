"use client";

import { useEffect } from "react";
import { UI_LANG_STORAGE_KEY, uiLabel } from "@/lib/ui-language";
import { UiText } from "./ui-text";

export function UiLanguageToggle() {
  useEffect(() => {
    const syncScope = (scope: Document | Element, descendants = true) => {
      const lang = document.documentElement.dataset.uiLang === "en" ? "en" : "zh";
      const sync = (el: Element) => {
        for (const key of ["aria", "alt", "placeholder"]) {
          if (el.hasAttribute("data-ui-" + key + "-en"))
            el.setAttribute(key === "aria" ? "aria-label" : key, el.getAttribute("data-ui-" + key + "-" + lang) ?? "");
        }
      };
      if ("hasAttribute" in scope) sync(scope);
      if (descendants) scope.querySelectorAll("[data-ui-aria-en], [data-ui-alt-en], [data-ui-placeholder-en]").forEach(sync);
    };
    const syncAll = () => {
      const lang = document.documentElement.dataset.uiLang === "en" ? "en" : "zh";
      document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
      syncScope(document);
    };
    const rootObserver = new MutationObserver(syncAll);
    rootObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ui-lang"] });
    const contentObserver = new MutationObserver((records) => {
      for (const record of records) {
        // A toggle can change its accessible name without replacing the button.
        if (record.type === "attributes") {
          syncScope(record.target as Element, false);
          continue;
        }
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) syncScope(node as Element);
        }
      }
    });
    contentObserver.observe(document.body, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["data-ui-aria-en", "data-ui-aria-zh"],
    });
    const onStorage = (event: StorageEvent) => {
      if (event.key === UI_LANG_STORAGE_KEY && (event.newValue === "zh" || event.newValue === "en")) {
        document.documentElement.dataset.uiLang = event.newValue;
      }
    };
    window.addEventListener("storage", onStorage);
    syncAll();
    return () => {
      rootObserver.disconnect();
      contentObserver.disconnect();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const root = document.documentElement;
    const lang = root.dataset.uiLang === "en" ? "zh" : "en";
    root.dataset.uiLang = lang;
    root.lang = lang === "en" ? "en" : "zh-CN";
    try { localStorage.setItem(UI_LANG_STORAGE_KEY, lang); } catch { /* Use the current page preference when storage is unavailable. */ }
  };

  return (
    <button type="button" className="ui-language-toggle" {...uiLabel("Switch to English", "切换为中文")} onClick={toggle}>
      <span className="ui-language-toggle__label"><UiText zh="EN" en="中" /></span>
    </button>
  );
}
