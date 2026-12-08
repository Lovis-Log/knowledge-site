"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { annotationMarkdownLimit } from "@/lib/reading-annotation-types";
import { uiLabel } from "@/lib/ui-language";
import { AnnotationMarkdown } from "./markdown";
import { UiText } from "./ui-text";
import styles from "./reading-annotation-panel.module.css";

export type AnnotationPanelMode = "list" | "edit";
export type AnnotationPanelStatus = "pending" | "conflict" | "error";
export type AnnotationPanelNotice = "pending" | "conflict" | "error" | "loading" | "limit";

export type AnnotationPanelItem = {
  id: string;
  excerpt: string;
  view: "zh" | "en" | "translation";
  createdAt: number;
  located: boolean;
  status?: AnnotationPanelStatus;
};
export type AnnotationPanelSelection = AnnotationPanelItem & { markdown: string };

type Position = { left: number; top: number };
type Drag = { id: number; x: number; y: number; position: Position; height: number; moved: boolean };
const mobileQuery = "(max-width: 767px), (pointer: coarse)";
const encoder = new TextEncoder();
const dateOptions = { dateStyle: "medium", timeStyle: "short" } as const;
const dateZh = new Intl.DateTimeFormat("zh-CN", dateOptions);
const dateEn = new Intl.DateTimeFormat("en", dateOptions);

function viewportBounds(mobile: boolean) {
  const visual = window.visualViewport;
  const height = document.documentElement.clientHeight || window.innerHeight;
  return {
    mobile,
    width: document.documentElement.clientWidth || window.innerWidth,
    layoutHeight: height,
    visibleHeight: visual?.height ?? height,
    top: visual?.offsetTop ?? 0,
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

export function ReadingAnnotationPanel({
  mode, items, selected, draft, notice, reveal, onSelect, onEdit, onDelete, onGoTo,
  onChange, onSave, onCancel, onClose, onRetry,
}: {
  mode: AnnotationPanelMode;
  items: readonly AnnotationPanelItem[];
  selected?: AnnotationPanelSelection;
  draft?: { excerpt: string; markdown: string; editing: boolean };
  notice?: AnnotationPanelNotice;
  reveal: number;
  onSelect: (id: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onGoTo: (mobile: boolean) => void;
  onChange: (markdown: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onClose: () => void;
  onRetry?: () => void;
}) {
  const [viewport, setViewport] = useState<ReturnType<typeof viewportBounds>>();
  const [position, setPosition] = useState<Position>();
  const [expanded, setExpanded] = useState(false);
  const [dragHeight, setDragHeight] = useState<number>();
  const [confirming, setConfirming] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag>(undefined);
  const ignoreClick = useRef(false);
  const unoccludedHeight = useRef(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();
  const markdownId = useId();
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
  const half = Math.min(visibleHeight - 8, Math.max(248, Math.round(visibleHeight * 0.54)));
  const full = Math.round(visibleHeight * 0.94);
  const height = mobile ? keyboard ? visibleHeight : dragHeight ?? (expanded ? full : Math.min(half, full))
    : Math.min(540, (viewport?.layoutHeight ?? 0) - 32);
  const width = Math.min(430, (viewport?.width ?? 0) - 24);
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

  useEffect(() => { setConfirming(false); }, [reveal, selected?.id]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const active = activeRef.current;
    if (!body || isEdit) return;
    if (!active) {
      body.scrollTop = 0;
      return;
    }
    const bounds = body.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (row.top < bounds.top || row.bottom > bounds.bottom)
      body.scrollTop += row.top - bounds.top - 8;
  }, [ready, isEdit, reveal]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus({ preventScroll: true });
  }, [confirming]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const field = textareaRef.current;
    if (!keyboard || !body || document.activeElement !== field || !field) return;
    const bounds = body.getBoundingClientRect();
    const rect = field.getBoundingClientRect();
    if (rect.bottom > bounds.bottom - 8 || rect.top < bounds.top + 8) {
      body.scrollTop += rect.top - bounds.top - 12;
    }
  }, [keyboard, visibleHeight]);

  function startDrag(event: ReactPointerEvent<HTMLElement>, sheet: boolean) {
    if (!event.isPrimary || event.button !== 0 || (sheet ? keyboard : (event.target as Element).closest("button"))) return;
    const frame = panelRef.current?.getBoundingClientRect();
    if (!frame) return;
    ignoreClick.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY,
      position: { left: frame.left, top: frame.top }, height: frame.height, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!sheet) event.preventDefault();
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start.moved ||= Math.hypot(dx, dy) > 4;
    if (!start.moved) return;
    if (mobile) setDragHeight(clamp(start.height - dy, Math.min(half, full), full));
    else setPosition({
      left: clamp(start.position.left + dx, 12, (viewport?.width ?? 0) - width - 12),
      top: clamp(start.position.top + dy, 12, (viewport?.layoutHeight ?? 0) - height - 12),
    });
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = undefined;
    if (mobile && start.moved) {
      ignoreClick.current = event.type === "pointerup";
      if (event.type === "pointerup") {
        const dy = event.clientY - start.y;
        if (Math.abs(dy) >= 18) setExpanded(dy < 0);
      }
      setDragHeight(undefined);
    }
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

  if (!viewport) return null;
  return createPortal(
    <div ref={panelRef} className={`${styles.panel} ${mobile ? styles.sheet : styles.floating}`}
      role="dialog" aria-labelledby={titleId} tabIndex={-1} data-reading-annotation-panel=""
      data-mode={mode} data-keyboard={keyboard || undefined}
      style={mobile ? { height, top: viewport.top + visibleHeight - height } : { left, top, width, height }}>
      {mobile && (
        <button type="button" className={styles.handle} aria-expanded={expanded} disabled={keyboard}
          {...uiLabel(expanded ? "缩小批注面板" : "展开批注面板", expanded ? "Shrink annotation panel" : "Expand annotation panel")}
          onPointerDown={(event) => startDrag(event, true)} {...dragEvents}
          onClick={(event) => {
            if (!ignoreClick.current || !event.detail) setExpanded((value) => !value);
            ignoreClick.current = false;
          }}><span /></button>
      )}
      <header className={styles.header} onPointerDown={mobile ? undefined : (event) => startDrag(event, false)} {...dragEvents}>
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
              const active = selected?.id === item.id;
              const [zhView, enView] = viewText[item.view];
              const date = item.createdAt > 0 ? new Date(item.createdAt) : undefined;
              return (
                <li key={item.id}>
                  <button type="button" className={styles.item} ref={active ? activeRef : undefined}
                    aria-expanded={active} aria-controls={active ? detailsId : undefined}
                    onClick={() => { setConfirming(false); onSelect(item.id); }}>
                    <span className={styles.excerpt}>{item.excerpt.trim() || "…"}</span>
                    <span className={styles.meta}>
                      {date && <time dateTime={date.toISOString()}><UiText zh={dateZh.format(date)} en={dateEn.format(date)} /></time>}
                      {showView && <UiText zh={zhView} en={enView} />}
                      {item.status && <span data-tone={item.status}><UiText zh={statusText[item.status][0]} en={statusText[item.status][1]} /></span>}
                      {!item.located && <UiText zh="未定位" en="Source not found" />}
                    </span>
                    <Chevron />
                  </button>
                  {active && (
                    <div id={detailsId} className={styles.details}>
                      <blockquote className={styles.quote}>{selected.excerpt.trim() || "…"}</blockquote>
                      <div className={styles.markdownBody}><AnnotationMarkdown markdown={selected.markdown} /></div>
                      {confirming ? (
                        <div className={styles.confirm} role="group">
                          <p><UiText zh="删除这条批注？删除后无法恢复。" en="Delete this annotation? It can’t be restored." /></p>
                          <div className={styles.confirmActions}>
                            <button type="button" className={styles.button} onClick={() => {
                              setConfirming(false);
                              requestAnimationFrame(() => deleteRef.current?.focus({ preventScroll: true }));
                            }}><UiText zh="取消" en="Cancel" /></button>
                            <button ref={confirmRef} type="button" className={`${styles.button} ${styles.dangerSolid}`}
                              onClick={() => { setConfirming(false); onDelete(); }}>
                              <UiText zh="确认删除" en="Delete" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className={styles.noteActions}>
                          <button ref={deleteRef} type="button" className={`${styles.button} ${styles.danger}`}
                            disabled={selected.status === "pending"} onClick={() => setConfirming(true)}><UiText zh="删除" en="Delete" /></button>
                          <button type="button" className={styles.button} disabled={selected.status === "pending"}
                            onClick={() => { setPreviewing(false); onEdit(); }}><UiText zh="编辑" en="Edit" /></button>
                          <button type="button" className={`${styles.button} ${styles.primary}`} disabled={!selected.located}
                            onClick={() => onGoTo(mobile)}><UiText zh="前往" en="Go to source" /></button>
                        </div>
                      )}
                    </div>
                  )}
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
              <blockquote className={styles.quote}>{draft?.excerpt.trim() || "…"}</blockquote>
            </details>
            <div className={styles.editorBar}>
              <div className={styles.segmented} role="group" {...uiLabel("编辑或预览批注", "Edit or preview annotation")}>
                <button type="button" aria-pressed={!previewing} onClick={() => setPreviewing(false)}><UiText zh="编辑" en="Edit" /></button>
                <button type="button" aria-pressed={previewing} onClick={() => setPreviewing(true)}><UiText zh="预览" en="Preview" /></button>
              </div>
            </div>
            <div className={styles.editor}>
              {previewing ? (markdown.trim() ? (
                <div className={styles.markdownBody}><AnnotationMarkdown markdown={markdown} /></div>
              ) : (
                <p className={styles.empty}><UiText zh="还没有内容可预览。" en="Nothing to preview yet." /></p>
              )) : (
                <>
                  <label className={styles.label} htmlFor={markdownId}>
                    <UiText zh="批注内容（支持 Markdown 与公式）" en="Annotation (Markdown and math supported)" />
                  </label>
                  <textarea ref={textareaRef} id={markdownId} className={styles.textarea} value={markdown}
                    rows={5} spellCheck aria-describedby={counterId} aria-invalid={overLimit}
                    onFocus={() => { if (!keyboard) unoccludedHeight.current = visibleHeight; }}
                    onChange={(event) => onChange(event.target.value)} onKeyDown={saveShortcut} />
                </>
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
    </div>,
    document.body,
  );
}
