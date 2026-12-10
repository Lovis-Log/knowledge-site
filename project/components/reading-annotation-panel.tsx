"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { annotationMarkdownLimit, annotationTitleLimit } from "@/lib/reading-annotation-types";
import type { AnnotationExcerptPart } from "@/lib/reading-annotation-anchor";
import { uiLabel } from "@/lib/ui-language";
import { AnnotationMarkdown, MathFormula } from "./markdown";
import { UiText } from "./ui-text";
import styles from "./reading-annotation-panel.module.css";

export type AnnotationPanelMode = "list" | "edit";
export type AnnotationPanelStatus = "pending" | "conflict" | "error";
export type AnnotationPanelNotice = "pending" | "conflict" | "error" | "loading" | "limit";

export type AnnotationPanelItem = {
  id: string;
  excerpt: string;
  title?: string;
  markdown: string;
  original?: readonly AnnotationExcerptPart[];
  view: "zh" | "en" | "translation";
  createdAt: number;
  located: boolean;
  status?: AnnotationPanelStatus;
};

type Position = { left: number; top: number };
type Size = { width: number; height: number };
type Drag = Size & { id: number; x: number; y: number; position: Position; kind: "sheet" | "move" | "resize"; moved: boolean };
const mobileQuery = "(max-width: 767px), (pointer: coarse)";
const encoder = new TextEncoder();
const dateOptions = { dateStyle: "medium", timeStyle: "short" } as const;
const dateZh = new Intl.DateTimeFormat("zh-CN", dateOptions);
const dateEn = new Intl.DateTimeFormat("en", dateOptions);

function viewportBounds(mobile: boolean) {
  const visual = window.visualViewport;
  const height = window.innerHeight || document.documentElement.clientHeight;
  return {
    mobile,
    width: document.documentElement.clientWidth || window.innerWidth,
    layoutHeight: height,
    visibleHeight: visual?.height ?? height,
    bottomInset: Math.max(0, height - (visual ? visual.height + visual.offsetTop : height)),
  };
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), Math.max(minimum, maximum));
}

const viewText: Record<AnnotationPanelItem["view"], [string, string]> = {
  zh: ["中文原文", "Chinese text"],
  en: ["英文原文", "English text"],
  translation: ["译文", "Translation"],
};
const statusText: Record<AnnotationPanelStatus, [string, string]> = {
  pending: ["待同步", "Pending sync"],
  conflict: ["有冲突", "Conflict"],
  error: ["未保存", "Not saved"],
};
const noticeText: Record<AnnotationPanelNotice, [string, string]> = {
  pending: ["批注待同步。联网后会自动重试。", "Annotation pending. Sync resumes when you’re online."],
  conflict: ["这条批注在别处有更新。你的改动已保留。", "This annotation changed elsewhere. Your edits have been kept."],
  error: ["批注暂时无法保存。", "Annotations can’t be saved right now."],
  loading: ["正在加载批注…", "Loading annotations…"],
  limit: ["请输入批注内容，并注意字节上限。", "Enter an annotation within the byte limit."],
};

function Chevron() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>;
}

function SourceQuote({ parts, excerpt }: { parts?: readonly AnnotationExcerptPart[]; excerpt?: string }) {
  return <blockquote className={styles.quote}>{parts?.length ? parts.map((part, index) => {
    if (part.kind === "math") return <MathFormula key={index} tex={part.text} display={part.display} />;
    if (part.kind === "code") return <pre key={index}><code>{part.text}</code></pre>;
    if (part.kind === "inline-code") return <code key={index}>{part.text}</code>;
    return part.text;
  }) : excerpt?.trim() || "…"}</blockquote>;
}

function pasteCodeBlocks(plain: string, html: string) {
  if (!html || !/<pre\b/i.test(html) || /^[ \t]*(?:```|~~~)/m.test(plain)) return plain;
  const document = new DOMParser().parseFromString(html, "text/html");
  let start = 0;
  let result = "";
  for (const pre of document.querySelectorAll("pre")) {
    const code = pre.querySelector("code");
    const source = (code ?? pre).textContent?.replace(/\r\n/g, "\n").trimEnd();
    if (!source) continue;
    const offset = plain.indexOf(source, start);
    if (offset < 0) continue;
    const lang = code?.className.match(/(?:^|\s)language-([\w+-]+)/)?.[1] ?? "";
    const fence = "`".repeat(Math.max(3, ...[...(source.matchAll(/`+/g))].map(([ticks]) => ticks.length + 1)));
    result += plain.slice(start, offset) + `\n\n${fence}${lang}\n${source}\n${fence}\n\n`;
    start = offset + source.length;
  }
  return result + plain.slice(start);
}

export function ReadingAnnotationPanel({
  mode, items, openIds, activeId, draft, notice, reveal, onSelect, onEdit, onDelete, onGoTo,
  onChange, onTitleChange, onSave, onCancel, onClose, onRetry, original,
}: {
  mode: AnnotationPanelMode;
  items: readonly AnnotationPanelItem[];
  openIds: readonly string[];
  activeId?: string;
  draft?: { excerpt: string; markdown: string; title: string; editing: boolean };
  original?: readonly AnnotationExcerptPart[];
  notice?: AnnotationPanelNotice;
  reveal: number;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onGoTo: (id: string, mobile: boolean) => void;
  onChange: (markdown: string) => void;
  onTitleChange: (title: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onClose: () => void;
  onRetry?: () => void;
}) {
  const [viewport, setViewport] = useState<ReturnType<typeof viewportBounds>>();
  const [position, setPosition] = useState<Position>();
  const [sheetHeight, setSheetHeight] = useState<number>();
  const [size, setSize] = useState<Size>();
  const [confirming, setConfirming] = useState<string>();
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [previewing, setPreviewing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag>(undefined);
  const ignoreClick = useRef(false);
  const unoccludedHeight = useRef(0);
  const lastReveal = useRef(-1);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();
  const markdownId = useId();
  const inputTitleId = useId();
  const counterId = useId();
  const detailsId = useId();

  const markdown = draft?.markdown ?? "";
  const bytes = encoder.encode(markdown).length;
  const overLimit = bytes > annotationMarkdownLimit;
  const canSave = !overLimit && Boolean(markdown.trim());
  const isEdit = mode === "edit";
  const mobile = viewport?.mobile ?? false;
  const visibleHeight = viewport?.visibleHeight ?? 0;
  const keyboard = mobile && isEdit && unoccludedHeight.current > 0 &&
    visibleHeight + 90 < Math.max(viewport?.layoutHeight ?? 0, unoccludedHeight.current);
  const minHeight = mobile ? Math.min(visibleHeight * 0.94, Math.max(248, Math.round(visibleHeight * 0.54)))
    : Math.min(540, (viewport?.layoutHeight ?? 0) - 32);
  const maxHeight = mobile ? Math.round(visibleHeight * 0.94) : (viewport?.layoutHeight ?? 0) - 24;
  const maxWidth = (viewport?.width ?? 0) - 24;
  const minWidth = Math.min(430, maxWidth);
  const height = keyboard ? visibleHeight : clamp((mobile ? sheetHeight : size?.height) ?? minHeight, minHeight, maxHeight);
  const width = clamp(size?.width ?? minWidth, minWidth, maxWidth);
  const expanded = height > minHeight + 1;
  const left = clamp(position?.left ?? (viewport?.width ?? 0) - width - 20, 12, (viewport?.width ?? 0) - width - 12);
  const top = clamp(position?.top ?? 86, 12, (viewport?.layoutHeight ?? 0) - height - 12);
  const showView = new Set(items.map((item) => item.view)).size > 1;
  const heading = !isEdit ? ["查看批注", "View annotations"]
    : draft?.editing ? ["编辑批注", "Edit annotation"] : ["新建批注", "New annotation"];
  const noticeCopy = notice ? noticeText[notice] : null;

  useLayoutEffect(() => {
    const media = window.matchMedia(mobileQuery);
    const visual = window.visualViewport;
    const update = () => setViewport(viewportBounds(media.matches));
    update();
    media.addEventListener("change", update);
    window.addEventListener("resize", update);
    visual?.addEventListener("resize", update);
    visual?.addEventListener("scroll", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("resize", update);
      visual?.removeEventListener("resize", update);
      visual?.removeEventListener("scroll", update);
    };
  }, []);

  const ready = Boolean(viewport);
  useLayoutEffect(() => {
    if (!ready) return;
    const panel = panelRef.current;
    if (isEdit && !mobile) textareaRef.current?.focus({ preventScroll: true });
    else if (!panel?.contains(document.activeElement)) panel?.focus({ preventScroll: true });
  }, [ready, isEdit, mobile]);

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      closeRef.current();
    }
    document.addEventListener("keydown", keyDown);
    return () => document.removeEventListener("keydown", keyDown);
  }, []);

  useLayoutEffect(() => {
    if (isEdit && bodyRef.current) bodyRef.current.scrollTop = 0;
    else unoccludedHeight.current = 0;
  }, [isEdit]);

  useEffect(() => {
    if (confirming && !openIds.includes(confirming)) setConfirming(undefined);
  }, [confirming, openIds]);

  useLayoutEffect(() => {
    setRevealedIds((previous) => openIds.some((id) => !previous.has(id))
      ? new Set([...previous, ...openIds]) : previous);
  }, [openIds]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const active = activeRef.current;
    if (!body || isEdit) return;
    const fresh = lastReveal.current !== reveal;
    lastReveal.current = reveal;
    if (!active) {
      if (fresh) body.scrollTop = 0;
      return;
    }
    const bounds = body.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (row.top < bounds.top || row.bottom > bounds.bottom)
      body.scrollTop += row.top - bounds.top - 8;
  }, [ready, isEdit, reveal, activeId]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus({ preventScroll: true });
  }, [confirming]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const field = document.activeElement;
    if (!keyboard || !body || !field?.matches("textarea, input") || !body.contains(field)) return;
    const bounds = body.getBoundingClientRect();
    const rect = field.getBoundingClientRect();
    if (rect.bottom > bounds.bottom - 8 || rect.top < bounds.top + 8) {
      body.scrollTop += rect.top - bounds.top - 12;
    }
  }, [keyboard, visibleHeight]);

  function resize(width: number, height: number, right: number) {
    const nextWidth = clamp(width, minWidth, maxWidth);
    setSize({ width: nextWidth, height: clamp(height, minHeight, maxHeight) });
    setPosition({ left: clamp(right - nextWidth, 12, maxWidth + 12 - nextWidth), top });
  }

  function startDrag(event: ReactPointerEvent<HTMLElement>, kind: Drag["kind"]) {
    if (!event.isPrimary || event.button !== 0 || (kind === "sheet" && keyboard) ||
        (kind === "move" && (event.target as Element).closest("button"))) return;
    const frame = panelRef.current?.getBoundingClientRect();
    if (!frame) return;
    ignoreClick.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY,
      position: { left: frame.left, top: frame.top }, width: frame.width, height: frame.height, kind, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (kind === "move") event.preventDefault();
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start.moved ||= Math.hypot(dx, dy) > 4;
    if (!start.moved) return;
    if (start.kind === "sheet") setSheetHeight(clamp(start.height - dy, minHeight, maxHeight));
    else if (start.kind === "resize") resize(start.width - dx, start.height + dy, start.position.left + start.width);
    else setPosition({
      left: clamp(start.position.left + dx, 12, (viewport?.width ?? 0) - width - 12),
      top: clamp(start.position.top + dy, 12, (viewport?.layoutHeight ?? 0) - height - 12),
    });
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = undefined;
    ignoreClick.current = start.kind === "sheet" && start.moved && event.type === "pointerup";
  }

  const dragEvents = {
    onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag, onLostPointerCapture: endDrag,
  };

  function listKeys(event: ReactKeyboardEvent<HTMLUListElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("li > button[aria-expanded]"));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
      : clamp(index + (event.key === "ArrowDown" ? 1 : -1), 0, buttons.length - 1);
    buttons[next]?.focus();
  }

  function saveShortcut(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.metaKey || event.ctrlKey) || event.key !== "Enter" ||
      event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (canSave) { onSave(); setPreviewing(false); }
  }

  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const plain = event.clipboardData.getData("text/plain").replace(/\r\n/g, "\n");
    const formatted = pasteCodeBlocks(plain, event.clipboardData.getData("text/html"));
    if (formatted === plain) return;
    event.preventDefault();
    const field = event.currentTarget;
    const caret = field.selectionStart + formatted.length;
    onChange(markdown.slice(0, field.selectionStart) + formatted + markdown.slice(field.selectionEnd));
    requestAnimationFrame(() => field.setSelectionRange(caret, caret));
  }

  function recordUnoccludedHeight() {
    if (!keyboard) unoccludedHeight.current = Math.max(unoccludedHeight.current, visibleHeight);
  }

  function cancelDelete(id: string) {
    setConfirming(undefined);
    requestAnimationFrame(() => panelRef.current
      ?.querySelector<HTMLButtonElement>(`[data-delete="${id}"]`)?.focus({ preventScroll: true }));
  }

  if (!viewport) return null;
  return createPortal(
    <div ref={panelRef} className={`${styles.panel} ${mobile ? styles.sheet : styles.floating}`}
      role="dialog" aria-labelledby={titleId} tabIndex={-1} data-reading-annotation-panel=""
      data-mode={mode} data-keyboard={keyboard || undefined}
      style={mobile ? { height, bottom: viewport.bottomInset } : { left, top, width, height }}>
      {mobile && (
        <button type="button" className={styles.handle} aria-expanded={expanded} disabled={keyboard}
          {...uiLabel(expanded ? "缩小批注面板" : "展开批注面板", expanded ? "Shrink annotation panel" : "Expand annotation panel")}
          onPointerDown={(event) => startDrag(event, "sheet")} {...dragEvents}
          onClick={(event) => {
            if (!ignoreClick.current || !event.detail) setSheetHeight(expanded ? undefined : maxHeight);
            ignoreClick.current = false;
          }}><span /></button>
      )}
      <header className={styles.header} onPointerDown={mobile ? undefined : (event) => startDrag(event, "move")} {...dragEvents}>
        <h2 className={styles.title} id={titleId}><UiText zh={heading[0]} en={heading[1]} /></h2>
        <button type="button" className={styles.close} onClick={onClose} {...uiLabel("关闭批注面板", "Close annotations")}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <div ref={bodyRef} className={styles.body}>
        {noticeCopy && (
          <div className={styles.notice} data-tone={notice}
            role={notice === "error" || notice === "conflict" ? "alert" : "status"}>
            <span className={styles.noticeText}><UiText zh={noticeCopy[0]} en={noticeCopy[1]} /></span>
            {onRetry && (notice === "conflict" || notice === "error") && (
              <button type="button" className={styles.noticeRetry} onClick={onRetry}><UiText zh="重试" en="Retry" /></button>
            )}
          </div>
        )}
        {!isEdit && (items.length ? (
          <ul className={styles.list} onKeyDown={listKeys}>
            {items.map((item) => {
              const open = openIds.includes(item.id);
              const [zhView, enView] = viewText[item.view];
              const date = item.createdAt > 0 ? new Date(item.createdAt) : undefined;
              const itemDetailsId = `${detailsId}-${item.id}`;
              return (
                <li key={item.id}>
                  <button type="button" className={styles.item} ref={item.id === activeId ? activeRef : undefined}
                    aria-expanded={open} aria-controls={itemDetailsId}
                    onClick={() => { if (confirming !== item.id) setConfirming(undefined); onSelect(item.id); }}>
                    <span className={styles.excerpt}>{item.title || item.excerpt.trim() || "…"}</span>
                    <span className={styles.meta}>
                      {date && <time dateTime={date.toISOString()}><UiText zh={dateZh.format(date)} en={dateEn.format(date)} /></time>}
                      {showView && <UiText zh={zhView} en={enView} />}
                      {item.status && <span data-tone={item.status}><UiText zh={statusText[item.status][0]} en={statusText[item.status][1]} /></span>}
                      {!item.located && <UiText zh="未定位" en="Source not found" />}
                    </span>
                    <Chevron />
                  </button>
                  <div id={itemDetailsId} className={styles.detailsReveal} data-open={open || undefined}
                    inert={!open || undefined} aria-hidden={!open || undefined}>
                    {(open || revealedIds.has(item.id)) && <div className={styles.details}>
                      <SourceQuote parts={item.original} excerpt={item.excerpt} />
                      <div className={styles.markdownBody}><AnnotationMarkdown markdown={item.markdown} /></div>
                      {confirming === item.id ? (
                        <div className={styles.confirm} role="group">
                          <p><UiText zh="删除这条批注？删除后无法恢复。" en="Delete this annotation? It can’t be restored." /></p>
                          <div className={styles.confirmActions}>
                            <button type="button" className={styles.button} onClick={() => cancelDelete(item.id)}>
                              <UiText zh="取消" en="Cancel" />
                            </button>
                            <button ref={confirmRef} type="button" className={`${styles.button} ${styles.dangerSolid}`}
                              onClick={() => { setConfirming(undefined); onDelete(item.id); }}>
                              <UiText zh="确认删除" en="Delete" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className={styles.noteActions}>
                          <button type="button" data-delete={item.id} className={`${styles.button} ${styles.danger}`}
                            disabled={item.status === "pending"} onClick={() => setConfirming(item.id)}><UiText zh="删除" en="Delete" /></button>
                          <button type="button" className={styles.button} disabled={item.status === "pending"}
                            onClick={() => { setPreviewing(false); onEdit(item.id); }}><UiText zh="编辑" en="Edit" /></button>
                          <button type="button" className={`${styles.button} ${styles.primary}`} disabled={!item.located}
                            onClick={() => onGoTo(item.id, mobile)}><UiText zh="前往" en="Go to source" /></button>
                        </div>
                      )}
                    </div>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : !noticeCopy && (
          <p className={styles.empty}><UiText zh="还没有批注。选中正文即可添加。" en="No annotations yet. Select text in the article to add one." /></p>
        ))}
        {isEdit && (
          <>
            <details className={styles.excerptBlock} open={!mobile}>
              <summary className={styles.quoteLabel}><UiText zh="原文" en="Source text" /></summary>
              <SourceQuote parts={original} excerpt={draft?.excerpt} />
            </details>
            <label className={styles.label} htmlFor={inputTitleId}>
              <UiText zh="批注标题（选填）" en="Annotation title (optional)" />
            </label>
            <input id={inputTitleId} className={styles.titleInput} type="text" value={draft?.title ?? ""}
              maxLength={annotationTitleLimit} onFocus={recordUnoccludedHeight} onChange={(event) => onTitleChange(event.target.value)} />
            <div className={styles.editorBar}>
              <div className={styles.segmented} role="group" {...uiLabel("编辑或预览批注", "Edit or preview annotation")}>
                <button type="button" aria-pressed={!previewing} onClick={() => setPreviewing(false)}><UiText zh="编辑" en="Edit" /></button>
                <button type="button" aria-pressed={previewing} onClick={() => setPreviewing(true)}><UiText zh="预览" en="Preview" /></button>
              </div>
            </div>
            <div className={styles.editor}>
              {previewing ? (markdown.trim() ? (
                <div className={`${styles.markdownBody} ${styles.previewBody}`}><AnnotationMarkdown markdown={markdown} /></div>
              ) : (
                <p className={styles.empty}><UiText zh="还没有内容可预览。" en="Nothing to preview yet." /></p>
              )) : (
                <div className={styles.field}>
                  <label className={styles.label} htmlFor={markdownId}>
                    <UiText zh="批注内容（支持 Markdown 与公式）" en="Annotation (Markdown and math supported)" />
                  </label>
                  <textarea ref={textareaRef} id={markdownId} className={styles.textarea} value={markdown}
                    rows={5} spellCheck aria-describedby={counterId} aria-invalid={overLimit}
                    onFocus={recordUnoccludedHeight} onPaste={paste}
                    onChange={(event) => onChange(event.target.value)} onKeyDown={saveShortcut} />
                </div>
              )}
              <div className={overLimit ? styles.counterOver : styles.counter} id={counterId} aria-live={overLimit ? "polite" : undefined}>
                <UiText zh={`${bytes} / ${annotationMarkdownLimit} 字节`} en={`${bytes} / ${annotationMarkdownLimit} bytes`} />
              </div>
            </div>
          </>
        )}
      </div>
      {isEdit && (
        <footer className={styles.actions}>
          <button type="button" className={styles.button} onClick={onCancel}><UiText zh="取消" en="Cancel" /></button>
          <button type="button" className={`${styles.button} ${styles.primary}`} onClick={() => {
            if (canSave) { onSave(); setPreviewing(false); }
          }} disabled={!canSave}><UiText zh="保存" en="Save" /></button>
        </footer>
      )}
      {!mobile && <button type="button" className={styles.resize}
        {...uiLabel("调整批注面板大小", "Resize annotation panel")}
        onPointerDown={(event) => startDrag(event, "resize")} {...dragEvents}
        onKeyDown={(event) => {
          const change = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
          if (!change) return;
          event.preventDefault();
          resize(width + change[0], height + change[1], left + width);
        }}>
        <svg width="14" height="14" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round">
          <path d="m3 13 10-10M3 8l5-5" />
        </svg>
      </button>}
    </div>,
    document.body,
  );
}
