"use client";

import { useState } from "react";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import { backwardChoice } from "./local-steps";
import styles from "../interactive.module.css";
import s from "./local-steps.module.css";

export function BackwardChoiceScene({ sceneId }: SceneComponentProps) {
  const en = useUiLang() === "en";
  const [acceptZero, setAcceptZero] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(0);
  const { branches, best } = backwardChoice(acceptZero);
  const active = branches[selectedOffer] ?? branches[0];

  const reset = () => {
    setSelectedOffer(0);
    setAcceptZero(false);
  };

  const rootX = 310;
  const rootY = 30;
  const offerY = 104;
  const leafY = 196;
  const offerXs = [86, 236, 386, 536];

  const answer = en
    ? `Optimal offer s* = ${best.offer} → (${best.proposer}, ${best.responder})`
    : `最优报价 s* = ${best.offer} → (${best.proposer}, ${best.responder})`;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      inline
      stageHeight="auto"
      title={{ zh: "最后通牒逆向归纳（分 3 元）", en: "Backward Induction: Split 3" }}
      headerControls={
        <button type="button" className={styles.btn} onClick={reset}>
          {en ? "Reset" : "重置"}
        </button>
      }
      toolbar={
        <div className={s.toolbar}>
          <div className={styles.btnGroup} role="group" aria-label={en ? "Response to zero offer" : "对零报价的回应"}>
            <span className={s.barLabel}>{en ? "At s = 0:" : "零报价时回应："}</span>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={!acceptZero}
              onClick={() => {
                setAcceptZero(false);
                setSelectedOffer(0);
              }}
            >
              {en ? "Reject 0" : "拒绝 0"}
            </button>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={acceptZero}
              onClick={() => {
                setAcceptZero(true);
                setSelectedOffer(0);
              }}
            >
              {en ? "Accept 0" : "接受 0"}
            </button>
          </div>
          <div className={styles.btnGroup} role="group" aria-label={en ? "Inspect offer branch" : "查看报价分支"}>
            {branches.map((b) => (
              <button
                key={b.offer}
                type="button"
                className={styles.btn}
                aria-pressed={selectedOffer === b.offer}
                onClick={() => setSelectedOffer(b.offer)}
              >
                s={b.offer}
              </button>
            ))}
          </div>
        </div>
      }
      probe={
        active.offer === 0
          ? en
            ? "s = 0: Accept (3,0) vs Reject (0,0) — responder indifferent"
            : "s = 0：接受(3,0) 与拒绝(0,0) 回应者均得 0，无差异"
          : en
            ? `s = ${active.offer}: Accept (${3 - active.offer},${active.offer}) strictly beats Reject (0,0)`
            : `s = ${active.offer}：接受得 ${active.offer} > 0，回应者必接受`
      }
      readout={<span>{answer}</span>}
      announcement={answer}
    >
      <div
        className={s.stage}
        onKeyDown={(e) => {
          if (e.key === "r" && !e.ctrlKey && !e.metaKey) reset();
        }}
      >
        <svg
          className={s.svg}
          viewBox="0 0 620 236"
          role="img"
          aria-label={en ? "Sequential ultimatum game tree showing backward induction" : "最后通牒序贯博弈树与逆向归纳路径"}
        >
          {/* Proposer edges from root to s=0..3 */}
          {branches.map((b, idx) => {
            const ox = offerXs[idx];
            const isBest = b.offer === best.offer;
            const accX = ox - 34;
            const rejX = ox + 34;
            const accChosen = b.accept;
            const rejChosen = !b.accept;
            const isSelected = selectedOffer === b.offer;
            return (
              <g key={b.offer}>
                {/* Root -> Offer */}
                <path
                  d={`M ${rootX} ${rootY + 18} C ${rootX} 64, ${ox} 64, ${ox} ${offerY - 19}`}
                  fill="none"
                  stroke={isBest ? "var(--accent-ink)" : "var(--line-strong)"}
                  strokeWidth={isBest ? "3.2" : "1.6"}
                  strokeDasharray={isBest ? undefined : "5 4"}
                  opacity={isBest ? 1 : 0.45}
                />

                {/* Offer -> Accept leaf */}
                <line
                  x1={ox - 10}
                  y1={offerY + 18}
                  x2={accX}
                  y2={leafY - 22}
                  stroke={accChosen ? (isBest ? "var(--accent-ink)" : "var(--study-jade-ink)") : "var(--line-strong)"}
                  strokeWidth={accChosen ? "2.6" : "1.4"}
                  strokeDasharray={accChosen ? undefined : "4 4"}
                  opacity={accChosen ? 1 : 0.35}
                />
                {/* Offer -> Reject leaf */}
                <line
                  x1={ox + 10}
                  y1={offerY + 18}
                  x2={rejX}
                  y2={leafY - 22}
                  stroke={rejChosen ? (isBest ? "var(--accent-ink)" : "var(--study-brick-ink)") : "var(--line-strong)"}
                  strokeWidth={rejChosen ? "2.6" : "1.4"}
                  strokeDasharray={rejChosen ? undefined : "4 4"}
                  opacity={rejChosen ? 1 : 0.35}
                />

                {/* Clickable offer node */}
                <g
                  className={s.treeNode}
                  role="button"
                  tabIndex={0}
                  aria-label={`s = ${b.offer}`}
                  onClick={() => setSelectedOffer(b.offer)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedOffer(b.offer);
                    }
                  }}
                >
                  <rect
                    x={ox - 34}
                    y={offerY - 18}
                    width="68"
                    height="36"
                    rx="10"
                    fill={isBest ? "var(--accent-soft)" : "var(--surface)"}
                    stroke={isBest ? "var(--accent-ink)" : isSelected ? "var(--ink)" : "var(--line-strong)"}
                    strokeWidth={isBest || isSelected ? "2.2" : "1.4"}
                  />
                  <text x={ox} y={offerY + 5} textAnchor="middle" className={isBest ? s.svgValAccent : s.svgVal}>
                    s = {b.offer}
                  </text>
                  {b.offer === 0 && (
                    <text x={ox} y={offerY - 25} textAnchor="middle" className={s.svgTie}>
                      {en ? "Tie" : "无差异"}
                    </text>
                  )}
                </g>

                {/* Accept leaf */}
                <g opacity={accChosen ? 1 : 0.42}>
                  <text x={accX} y={leafY - 26} textAnchor="middle" className={s.svgSub}>
                    {en ? "Acc" : "接受"}
                  </text>
                  <rect
                    x={accX - 30}
                    y={leafY - 18}
                    width="60"
                    height="34"
                    rx="8"
                    fill={accChosen && isBest ? "var(--accent-soft)" : "var(--surface)"}
                    stroke={accChosen ? (isBest ? "var(--accent-ink)" : "var(--study-jade-ink)") : "var(--rule)"}
                    strokeWidth={accChosen ? "1.8" : "1.2"}
                  />
                  <text x={accX} y={leafY + 4} textAnchor="middle" className={s.svgLeaf}>
                    ({3 - b.offer}, {b.offer})
                  </text>
                </g>

                {/* Reject leaf */}
                <g opacity={rejChosen ? 1 : 0.42}>
                  <text x={rejX} y={leafY - 26} textAnchor="middle" className={s.svgSub}>
                    {en ? "Rej" : "拒绝"}
                  </text>
                  <rect
                    x={rejX - 28}
                    y={leafY - 18}
                    width="56"
                    height="34"
                    rx="8"
                    fill="var(--surface)"
                    stroke={rejChosen ? "var(--study-brick-ink)" : "var(--rule)"}
                    strokeWidth={rejChosen ? "1.8" : "1.2"}
                  />
                  <text x={rejX} y={leafY + 4} textAnchor="middle" className={s.svgLeaf}>
                    (0, 0)
                  </text>
                </g>
              </g>
            );
          })}

          {/* Root node */}
          <rect
            x={rootX - 66}
            y={rootY - 18}
            width="132"
            height="36"
            rx="18"
            fill="var(--surface)"
            stroke="var(--ink)"
            strokeWidth="1.8"
          />
          <text x={rootX} y={rootY + 5} textAnchor="middle" className={s.svgVal}>
            {en ? "Proposer (P1)" : "提议者出价"}
          </text>
        </svg>
      </div>
    </InteractiveFrame>
  );
}
