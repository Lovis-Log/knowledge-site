"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { uiLabel } from "@/lib/ui-language";
import { AnnotationMarkdown } from "./markdown";
import { UiText } from "./ui-text";
import styles from "./reading-annotation-panel.module.css";

export type AnnotationPanelMode = "list" | "read" | "edit";
export type AnnotationPanelStatus = "pending" | "conflict" | "error";
export type AnnotationPanelNotice = "pending" | "conflict" | "error" | "loading" | "limit";

export type AnnotationPanelItem = {
  id: string;
  excerpt: string;
  view: "zh" | "en" | "translation";
  located: boolean;
  status?: AnnotationPanelStatus;
};

export type AnnotationPanelSelection = AnnotationPanelItem & { markdown: string };

type Frame = {
  side: boolean;
  left: number;
  width: number;
  top: number;
  bottom: number;
  sheetBottom: number;
  sheetHeight: number;
};

const MARKDOWN_LIMIT = 6000;
const encoder = typeof TextEncoder === "undefined" ? null : new TextEncoder();

function byteLength(value: string) {
  return encoder ? encoder.encode(value).length : value.length * 3;
}

function sameFrame(a: Frame | null, b: Frame) {
  return !!a && a.side === b.side && a.left === b.left && a.width === b.width &&
    a.top === b.top && a.bottom === b.bottom && a.sheetBottom === b.sheetBottom &&
    a.sheetHeight === b.sheetHeight;
}

const viewText: Record<AnnotationPanelItem["view"], [string, string]> = {
  zh: ["中文原文", "Chinese text"],
  en: ["英文原文", "English text"],
  translation: ["译文", "Translation"],
};

const statusText: Record<AnnotationPanelStatus, [string, string]> = {
  pending: ["同步中", "Syncing"],
  conflict: ["有冲突", "Conflict"],
  error: ["未保存", "Not saved"],
};

const noticeText: Record<AnnotationPanelNotice, [string, string]> = {
  pending: ["标注正在同步…", "Syncing annotations…"],
  conflict: ["这条标注在别处有更新。", "This annotation changed elsewhere."],
  error: ["标注暂时无法保存。", "Annotations can’t be saved right now."],
  loading: ["正在加载标注…", "Loading annotations…"],
  limit: ["同步队列已满，请稍后重试。", "The sync queue is full. Try again shortly."],
};

const BackIcon = () => (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const CloseIcon = () => (
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

/**
 * Annotation side panel / bottom sheet. The parent owns visibility, trigger
 * buttons, close confirmation and focus restoration; this component only
 * renders the surface, moves its own focus and keeps the article in place.
 */
export function ReadingAnnotationPanel({
  root,
  mode,
  items,
  selected,
  draft,
  notice,
  onSelect,
  onEdit,
  onDelete,
  onChange,
  onSave,
  onList,
  onClose,
  onRetry,
}: {
  root: RefObject<HTMLElement | null>;
  mode: AnnotationPanelMode;
  items: readonly AnnotationPanelItem[];
  selected?: AnnotationPanelSelection;
  draft?: { excerpt: string; markdown: string; editing: boolean };
  notice?: AnnotationPanelNotice;
  onSelect: (id: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onChange: (markdown: string) => void;
  onSave: () => void;
  onList: () => void;
  onClose: () => void;
  onRetry?: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  const previousMode = useRef<AnnotationPanelMode>(mode);
  const titleId = useId();
  const markdownId = useId();
  const counterId = useId();
  const limitId = useId();
  const confirmId = useId();

  const markdown = draft?.markdown ?? selected?.markdown ?? "";
  const excerpt = draft?.excerpt ?? selected?.excerpt ?? "";
  const isNew = mode === "edit" && !selected;
  const bytes = byteLength(markdown);
  const overLimit = bytes > MARKDOWN_LIMIT;
  const showView = new Set(items.map((item) => item.view)).size > 1;

  useEffect(() => { setMounted(true); }, []);

  const measure = useCallback(() => {
    const host = root.current;
    const main = host?.closest<HTMLElement>(".reading-main") ?? host;
    const rect = main?.getBoundingClientRect() ?? null;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const free = Math.round(viewportWidth - (rect?.right ?? viewportWidth));
    const header = document.querySelector<HTMLElement>(".site-header")?.getBoundingClientRect().height ?? 62;
    const visual = window.visualViewport;
    const visualBottom = visual ? visual.offsetTop + visual.height : viewportHeight;
    const sheetBottom = Math.max(0, Math.round(viewportHeight - visualBottom));
    const sheetHeight = Math.min(720, Math.max(200, Math.round((visual?.height ?? viewportHeight) * 0.84)));
    // A side panel is only safe when the rail space is genuinely empty.
    const side = free >= 376 && viewportHeight >= 460;
    const width = Math.min(420, Math.max(360, free - 16));
    const left = Math.max(0, Math.round(viewportWidth - 8 - width));
    const top = Math.max(12, Math.round(header + 14));
    const next: Frame = { side, left, width, top, bottom: 14, sheetBottom, sheetHeight };
    setFrame((current) => (sameFrame(current, next) ? current : next));
  }, [root]);

  useEffect(() => {
    if (!mounted) return;
    measure();
    const host = root.current;
    const main = host?.closest<HTMLElement>(".reading-main") ?? host;
    const grid = main?.parentElement;
    let frameRequest = 0;
    const update = () => {
      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(measure);
    };
    const observer = main ? new ResizeObserver(update) : null;
    if (main) observer?.observe(main);
    const mutations = new MutationObserver(update);
    mutations.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-toc", "data-theme", "data-lang", "data-reading-view", "data-font-size"],
    });
    if (grid) mutations.observe(grid, { attributes: true, attributeFilter: ["class", "style"] });
    if (main) mutations.observe(main, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(frameRequest);
      observer?.disconnect();
      mutations.disconnect();
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [mounted, measure, root]);

  useEffect(() => {
    if (!mounted || !frame) return;
    const panel = panelRef.current;
    if (!panel) return;
    const finePointer = window.matchMedia?.("(pointer: fine)")?.matches ?? false;
    const editor = textareaRef.current;
    const focusEditor = mode === "edit" && finePointer && Boolean(editor);
    if (!opened.current) {
      opened.current = true;
      if (focusEditor) textareaRef.current?.focus({ preventScroll: true });
      else panel.focus({ preventScroll: true });
    } else if (mode !== previousMode.current) {
      if (focusEditor) textareaRef.current?.focus({ preventScroll: true });
      else if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    }
    previousMode.current = mode;
  }, [mounted, frame, mode]);

  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mounted, onClose]);

  useEffect(() => {
    setConfirming(false);
    setPreviewing(false);
  }, [mode, selected?.id]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus({ preventScroll: true });
  }, [confirming]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [mode, selected?.id]);

  function listKeys(event: ReactKeyboardEvent<HTMLUListElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("li > button"));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0 || !buttons.length) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0
      : event.key === "End" ? buttons.length - 1
        : event.key === "ArrowDown" ? Math.min(index + 1, buttons.length - 1)
          : Math.max(index - 1, 0);
    buttons[next]?.focus();
  }

  function cancelConfirm() {
    setConfirming(false);
    requestAnimationFrame(() => deleteRef.current?.focus({ preventScroll: true }));
  }

  function cancelEditing() {
    // Leaving the editor goes back to the list for an existing annotation and
    // simply dismisses the panel for a new, unsaved one.
    if (selected) onList();
    else onClose();
  }

  function saveShortcut(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.metaKey || event.ctrlKey) || event.key !== "Enter") return;
    event.preventDefault();
    if (!overLimit) onSave();
  }

  const heading = mode === "list" ? ["标注", "Annotations"]
    : mode === "read" ? ["标注详情", "Annotation"]
      : isNew ? ["新建标注", "New annotation"] : ["编辑标注", "Edit annotation"];

  const noticeCopy = notice ? noticeText[notice] : null;
  const emptyMarkdown = !markdown.trim();

  const panel = (
    <div
      ref={panelRef}
      className={`${styles.panel} ${frame?.side ? styles.side : styles.sheet}`}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-mode={mode}
      style={frame?.side
        ? { left: frame.left, width: frame.width, top: frame.top, bottom: frame.bottom }
        : frame ? { bottom: frame.sheetBottom, maxHeight: frame.sheetHeight } : undefined}
    >
      {!frame?.side && <span className={styles.handle} aria-hidden="true" />}
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.overline}><UiText zh="阅读标注" en="Reading annotations" /></span>
          <h2 className={styles.title} id={titleId}><UiText zh={heading[0]} en={heading[1]} /></h2>
        </div>
        <button type="button" className={styles.close} onClick={onClose} {...uiLabel("关闭标注面板", "Close annotations")}>
          <CloseIcon />
        </button>
      </header>

      <div ref={bodyRef} className={styles.body}>
        {noticeCopy && (
          <div
            className={styles.notice}
            data-tone={notice}
            role={notice === "error" || notice === "conflict" ? "alert" : "status"}
          >
            <span className={styles.noticeText}><UiText zh={noticeCopy[0]} en={noticeCopy[1]} /></span>
            {onRetry && (notice === "conflict" || notice === "error" || notice === "limit") && (
              <button type="button" className={styles.noticeRetry} onClick={onRetry}>
                <UiText zh="重试" en="Retry" />
              </button>
            )}
          </div>
        )}

        {mode === "list" && (
          items.length ? (
            <ul className={styles.list} onKeyDown={listKeys}>
              {items.map((item) => {
                const active = selected?.id === item.id;
                const [zhView, enView] = viewText[item.view];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={styles.item}
                      aria-current={active ? "true" : undefined}
                      onClick={() => onSelect(item.id)}
                    >
                      <span className={styles.excerpt}>{item.excerpt.trim() || "…"}</span>
                      <span className={styles.meta}>
                        {showView && <span className={styles.chip}><UiText zh={zhView} en={enView} /></span>}
                        {item.status && (
                          <span className={styles.chip} data-tone={item.status}>
                            <UiText zh={statusText[item.status][0]} en={statusText[item.status][1]} />
                          </span>
                        )}
                        {!item.located && (
                          <span className={`${styles.chip} ${styles.chipMuted}`}>
                            <UiText zh="未定位" en="Not located" />
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles.empty}>
              <UiText zh="还没有标注。选中正文即可添加。" en="No annotations yet. Select text in the article to add one." />
            </p>
          )
        )}

        {mode === "read" && selected && (
          <>
            <button type="button" className={styles.back} onClick={onList}>
              <BackIcon />
              <UiText zh="全部标注" en="All annotations" />
            </button>
            <figure className={styles.excerptBlock}>
              <blockquote className={styles.quote}>{selected.excerpt.trim() || "…"}</blockquote>
              <figcaption className={styles.meta}>
                <span className={styles.chip}>
                  <UiText zh={viewText[selected.view][0]} en={viewText[selected.view][1]} />
                </span>
                {selected.status && (
                  <span className={styles.chip} data-tone={selected.status}>
                    <UiText zh={statusText[selected.status][0]} en={statusText[selected.status][1]} />
                  </span>
                )}
                {!selected.located && (
                  <span className={`${styles.chip} ${styles.chipMuted}`}>
                    <UiText zh="未定位" en="Not located" />
                  </span>
                )}
              </figcaption>
            </figure>
            {!selected.located && (
              <p className={styles.warning}>
                <UiText
                  zh="这条标注暂时无法对应到正文位置，内容仍保留在下方。"
                  en="This annotation can’t be matched to its place in the article right now. Its note is kept below."
                />
              </p>
            )}
            {emptyMarkdown ? (
              <p className={styles.empty}><UiText zh="这条标注没有附注。" en="This annotation has no note." /></p>
            ) : (
              <div className={styles.markdownBody}>
                <AnnotationMarkdown markdown={selected.markdown} />
              </div>
            )}
          </>
        )}

        {mode === "read" && !selected && (
          <p className={styles.empty}><UiText zh="请选择一条标注。" en="Choose an annotation to read." /></p>
        )}

        {mode === "edit" && (
          <>
            {!isNew && (
              <button type="button" className={styles.back} onClick={onList}>
                <BackIcon />
                <UiText zh="全部标注" en="All annotations" />
              </button>
            )}
            <div className={styles.excerptBlock}>
              <span className={styles.quoteLabel}><UiText zh="原文" en="Source text" /></span>
              <blockquote className={`${styles.quote} ${styles.quoteCompact}`}>{excerpt.trim() || "…"}</blockquote>
            </div>

            <div className={styles.editorBar}>
              <div className={styles.segmented} role="group" {...uiLabel("编辑或预览标注", "Edit or preview annotation")}>
                <button type="button" aria-pressed={!previewing} onClick={() => setPreviewing(false)}>
                  <UiText zh="编辑" en="Edit" />
                </button>
                <button type="button" aria-pressed={previewing} onClick={() => setPreviewing(true)}>
                  <UiText zh="预览" en="Preview" />
                </button>
              </div>
            </div>

            <div className={styles.editor}>
              {previewing ? (
                emptyMarkdown ? (
                  <p className={styles.empty}><UiText zh="还没有内容可预览。" en="Nothing to preview yet." /></p>
                ) : (
                  <div className={styles.markdownBody}>
                    <AnnotationMarkdown markdown={markdown} />
                  </div>
                )
              ) : (
                <>
                  <label className={styles.label} htmlFor={markdownId}>
                    <UiText zh="标注内容（支持 Markdown 与公式）" en="Annotation (Markdown and math supported)" />
                  </label>
                  <textarea
                    ref={textareaRef}
                    id={markdownId}
                    className={styles.textarea}
                    value={markdown}
                    rows={8}
                    spellCheck
                    aria-describedby={overLimit ? `${counterId} ${limitId}` : counterId}
                    aria-invalid={overLimit}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={saveShortcut}
                  />
                </>
              )}
              <div className={styles.counterRow}>
                <span id={counterId} className={overLimit ? styles.counterOver : styles.counter}>
                  <UiText
                    zh={`${bytes} / ${MARKDOWN_LIMIT} 字节`}
                    en={`${bytes} / ${MARKDOWN_LIMIT} bytes`}
                  />
                </span>
                {overLimit && (
                  <span id={limitId} className={styles.counterOver} role="status">
                    <UiText zh="超出上限，请精简后再保存。" en="Over the limit. Shorten it before saving." />
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {mode === "read" && selected && !confirming && (
        <footer className={styles.actions}>
          <button ref={deleteRef} type="button" className={`${styles.button} ${styles.danger}`} onClick={() => setConfirming(true)}>
            <UiText zh="删除" en="Delete" />
          </button>
          <button type="button" className={`${styles.button} ${styles.primary}`} onClick={onEdit}>
            <UiText zh="编辑" en="Edit" />
          </button>
        </footer>
      )}

      {mode === "edit" && !confirming && (
        <footer className={styles.actions}>
          <button type="button" className={styles.button} onClick={cancelEditing}>
            <UiText zh="取消" en="Cancel" />
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.primary}`}
            onClick={onSave}
            disabled={overLimit}
          >
            <UiText zh="保存" en="Save" />
          </button>
        </footer>
      )}

      {confirming && (mode === "read" || mode === "edit") && (
        <div className={styles.confirm} role="alertdialog" aria-modal="false" aria-labelledby={confirmId}>
          <p id={confirmId}><UiText zh="删除这条标注？删除后无法恢复。" en="Delete this annotation? It can’t be restored." /></p>
          <div className={styles.confirmActions}>
            <button
              ref={confirmRef}
              type="button"
              className={`${styles.button} ${styles.dangerSolid}`}
              onClick={() => { setConfirming(false); onDelete(); }}
            >
              <UiText zh="确认删除" en="Delete" />
            </button>
            <button type="button" className={styles.button} onClick={cancelConfirm}>
              <UiText zh="取消" en="Cancel" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (!mounted || !frame) return null;
  return createPortal(panel, document.body);
}
