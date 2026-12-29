"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import type { SceneComponentProps } from "../types";
import styles from "./visual-cpp.module.css";
import {
  ARRAY_OFFSET_TITLE,
  dereferenceAt,
  movePointer,
  parseArraySample,
  pointerAt,
} from "./array-offset-model";

const pair = (zh: string, en: string) => <UiText zh={zh} en={en} />;
const cx = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(" ");

interface Feedback {
  zh: string;
  en: string;
  warn?: boolean;
}

const INITIAL_FEEDBACK: Feedback = {
  zh: "p 指向首元素 a[0]。用「前进 / 后退」或方向键移动指针。",
  en: "p points to a[0]. Move it with Forward / Back or the arrow keys.",
};

export function ArrayOffsetScene({ snapshot, onFirstFrame }: SceneComponentProps) {
  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const sample = parseArraySample(snapshot?.rows);
  const length = sample.values.length;
  const [rawIndex, setRawIndex] = useState(0);
  const index = Math.min(length, Math.max(0, rawIndex));
  const [feedback, setFeedback] = useState<Feedback>(INITIAL_FEEDBACK);
  const rootRef = useRef<HTMLDivElement>(null);
  const pointer = pointerAt(index, sample);
  const dereference = dereferenceAt(index, sample);
  const positions = Array.from({ length: length + 1 }, (_, i) => pointerAt(i, sample));

  const focusOffset = (target: number) => {
    rootRef.current?.querySelector<HTMLButtonElement>(`[data-offset="${target}"]`)?.focus();
  };

  const move = (delta: number): number => {
    const result = movePointer(index, delta, sample);
    if (!result.ok) {
      if (result.boundary === "before-start") {
        setFeedback({
          warn: true,
          zh: "已到首元素 a[0]，不能再后退。",
          en: "Already at the first element a[0]; cannot move back.",
        });
      } else {
        setFeedback({
          warn: true,
          zh: `p 已在一过尾位置 a + ${length}，不能再前进（a + ${length + 1} 越界）。`,
          en: `p is already one past the end at a + ${length}; a + ${length + 1} is out of range.`,
        });
      }
      return index;
    }
    setRawIndex(result.index);
    const next = pointerAt(result.index, sample);
    if (next.state === "one-past-end") {
      setFeedback({
        warn: true,
        zh: `p 移到 a + ${next.index}：一过尾位置可以形成、可以比较，但不能解引用。`,
        en: `p moves to a + ${next.index}: one past the end can be formed and compared, but not dereferenced.`,
      });
    } else {
      setFeedback({
        zh: `p 移到 a + ${next.index}（下标 ${next.index}），示例地址偏移 +${next.offsetBytes} B。`,
        en: `p moves to a + ${next.index} (subscript ${next.index}), example address offset +${next.offsetBytes} B.`,
      });
    }
    return result.index;
  };

  const jump = (target: number): number => {
    const next = pointerAt(target, sample);
    setRawIndex(next.index);
    if (next.state === "one-past-end") {
      setFeedback({
        warn: true,
        zh: `p = a + ${next.index} 是一过尾位置：可以形成、可以比较，不能解引用。`,
        en: `p = a + ${next.index} is one past the end: it can be formed and compared, but not dereferenced.`,
      });
    } else {
      setFeedback({
        zh: `p 跳到 a + ${next.index}，对应 a[${next.index}] = ${next.value}。`,
        en: `p jumps to a + ${next.index}, which is a[${next.index}] = ${next.value}.`,
      });
    }
    return next.index;
  };

  const read = () => {
    const result = dereferenceAt(index, sample);
    if (!result.allowed) {
      setFeedback({
        warn: true,
        zh:
          result.reason === "one-past-end"
            ? `不能解引用 *p：a + ${index} 是一过尾指针，解引用属于未定义行为。`
            : `不能解引用 *p：a + ${index} 已越界，属于未定义行为。`,
        en:
          result.reason === "one-past-end"
            ? `Cannot dereference *p: a + ${index} is one past the end, so *p is undefined behavior.`
            : `Cannot dereference *p: a + ${index} is out of range, so *p is undefined behavior.`,
      });
      return;
    }
    setFeedback({
      zh: `解引用成功：*p 就是 a[${result.index}] = ${result.value}。`,
      en: `Dereferenced: *p is a[${result.index}] = ${result.value}.`,
    });
  };

  const reset = () => {
    setRawIndex(0);
    setFeedback({
      zh: "已复位：p = a，重新指向 a[0]。",
      en: "Reset: p = a again, pointing to a[0].",
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.key;
    if (key === "ArrowLeft") {
      event.preventDefault();
      focusOffset(move(-1));
    } else if (key === "ArrowRight") {
      event.preventDefault();
      focusOffset(move(1));
    } else if (key === "Home") {
      event.preventDefault();
      focusOffset(jump(0));
    } else if (key === "End") {
      event.preventDefault();
      focusOffset(jump(length));
    } else if (key === "r" || key === "R") {
      event.preventDefault();
      reset();
      focusOffset(0);
    }
  };

  const toolbar = (
    <div className={styles.controls} onKeyDown={onKeyDown}>
      <div className={styles.row}>
        <div className={styles.group} role="group" {...uiLabel("移动指针 p", "Move pointer p")}>
          <button type="button" className={styles.btn} onClick={() => move(-1)}>
            ← {pair("后退", "Back")}
          </button>
          <button type="button" className={styles.btn} onClick={() => move(1)}>
            {pair("前进", "Forward")} →
          </button>
          <button type="button" className={styles.btn} onClick={reset}>
            {pair("复位", "Reset")}
          </button>
        </div>
        <button type="button" className={styles.btn} onClick={read}>
          {pair("解引用 *p", "Dereference *p")}
        </button>
      </div>
      <div className={styles.jumpRow} role="group" {...uiLabel("跳到指定位置", "Jump to a position")}>
        {positions.map((position) => (
          <button
            key={position.index}
            type="button"
            data-offset={position.index}
            className={cx(styles.btn, styles.jumpBtn)}
            aria-pressed={position.index === index}
            onClick={() => jump(position.index)}
          >
            {`a+${position.index}`}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <InteractiveFrame
      sceneId="array-offset"
      title={ARRAY_OFFSET_TITLE}
      inline
      stageHeight="auto"
      toolbar={toolbar}
      probe={<span className={cx(styles.probeText, feedback.warn && styles.warn)}>{pair(feedback.zh, feedback.en)}</span>}
      readout={<span className={styles.footerReadout}>{`p = a + ${index}`}</span>}
      announcement={pair(feedback.zh, feedback.en)}
    >
      <div
        ref={rootRef}
        className={styles.root}
        data-cpp-scene="array-offset"
        onKeyDown={onKeyDown}
      >
        <pre className={styles.code}>
          <code>{`int a[${length}] = {${sample.values.join(", ")}};\nint *p = a;`}</code>
        </pre>
        <div
          className={styles.arrayGrid}
          style={{ gridTemplateColumns: `repeat(${length + 1}, minmax(0, 1fr))` }}
          role="group"
          {...uiLabel("数组元素与指针位置", "Array elements and pointer positions")}
        >
          {positions.map((position) => {
            const active = position.index === index;
            return (
              <div
                key={position.index}
                className={cx(
                  styles.arrayCell,
                  active && styles.arrayCellActive,
                  position.state === "one-past-end" && styles.arrayOnePast,
                )}
                aria-current={active ? "true" : undefined}
              >
                <span className={styles.arrayMarker} aria-hidden="true">
                  {active ? "p" : "\u00a0"}
                </span>
                <span className={styles.arrayIndex}>
                  {position.state === "element" ? `a[${position.index}]` : `a+${position.index}`}
                </span>
                <strong className={styles.arrayValue}>{position.state === "element" ? position.value : "—"}</strong>
                <span className={styles.arrayOffset}>{`+${position.offsetBytes}B`}</span>
                {position.state === "one-past-end" && (
                  <span className={styles.arrayTag}>{pair("一过尾", "end")}</span>
                )}
              </div>
            );
          })}
        </div>
        <dl className={styles.readout}>
          <dt>{pair("指针 p", "Pointer p")}</dt>
          <dd className={styles.mono}>{`a + ${index}`}</dd>
          <dt>{pair("下标", "Subscript")}</dt>
          <dd>
            {pointer.state === "element" ? (
              <span className={styles.mono}>{`i = ${index} · a[${index}]`}</span>
            ) : (
              <>{pair(`一过尾：不存在 a[${length}] 元素`, `One past the end: a[${length}] is not an element`)}</>
            )}
          </dd>
          <dt>{pair("示例地址", "Example address")}</dt>
          <dd className={styles.mono}>{`${pointer.hex} (+${pointer.offsetBytes} B)`}</dd>
          <dt>{pair("解引用 *p", "Dereference *p")}</dt>
          <dd>
            {pointer.dereferenceable ? (
              <span className={styles.mono}>{`*p = a[${index}] = ${pointer.value}`}</span>
            ) : (
              <span className={styles.warn}>
                {pair("不可解引用（未定义行为）", "Not allowed (undefined behavior)")}
              </span>
            )}
          </dd>
        </dl>
      </div>
    </InteractiveFrame>
  );
}
