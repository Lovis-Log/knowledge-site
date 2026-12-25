"use client";

import { useEffect, useState } from "react";
import { readUiLang, type UiLang } from "@/lib/motion";

export function useUiLang(): UiLang {
  const [lang, setLang] = useState<UiLang>(() => readUiLang());

  useEffect(() => {
    const sync = () => setLang(readUiLang());
    sync();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-ui-lang"],
    });
    return () => observer.disconnect();
  }, []);

  return lang;
}
