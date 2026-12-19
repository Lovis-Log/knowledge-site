"use client";

import { useEffect } from "react";
import { UI_LANG_STORAGE_KEY, uiLabel } from "@/lib/ui-language";
import { UiText } from "./ui-text";

export function UiLanguageToggle() {
  useEffect(() => {
    const applyToElement = (el: HTMLElement, lang: "zh" | "en") => {
      if (el.hasAttribute("data-ui-aria-en")) {
        el.setAttribute("aria-label", (lang === "en" ? el.dataset.uiAriaEn : el.dataset.uiAriaZh) ?? "");
      }
      if (el instanceof HTMLImageElement && el.hasAttribute("data-ui-alt-en")) {
        el.alt = (lang === "en" ? el.dataset.uiAltEn : el.dataset.uiAltZh) ?? "";
      }
      if ((el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.hasAttribute("data-ui-placeholder-en")) {
        el.placeholder = (lang === "en" ? el.dataset.uiPlaceholderEn : el.dataset.uiPlaceholderZh) ?? "";
      }
    };
    const syncScope = (scope: Document | Element) => {
      const lang = document.documentElement.dataset.uiLang === "en" ? "en" : "zh";
      if (scope instanceof HTMLElement) applyToElement(scope, lang);
      scope.querySelectorAll<HTMLElement>("[data-ui-aria-en]").forEach((node) => {
        node.setAttribute("aria-label", (lang === "en" ? node.dataset.uiAriaEn : node.dataset.uiAriaZh) ?? "");
      });
      scope.querySelectorAll<HTMLImageElement>("[data-ui-alt-en]").forEach((node) => {
        node.alt = (lang === "en" ? node.dataset.uiAltEn : node.dataset.uiAltZh) ?? "";
      });
      scope.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-ui-placeholder-en]").forEach((node) => {
        node.placeholder = (lang === "en" ? node.dataset.uiPlaceholderEn : node.dataset.uiPlaceholderZh) ?? "";
      });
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
        for (const node of record.addedNodes) {
          if (node instanceof Element) syncScope(node);
        }
      }
    });
    contentObserver.observe(document.body, { childList: true, subtree: true });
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
