"use client";

import { useState } from "react";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import { backwardChoice } from "./local-steps";
import s from "./local-steps.module.css";

export function BackwardChoiceScene({ sceneId }: SceneComponentProps) {
  const en = useUiLang() === "en";
  const [acceptZero, choose] = useState(false);
  const [offer, inspect] = useState(0);
  const { branches, best } = backwardChoice(acceptZero);
  const answer = (en ? "Best offer " : "最优报价 ") + best.offer + " → (" + best.proposer + ", " + best.responder + ")";
  const reset = () => { inspect(0); choose(false); };
  return <InteractiveFrame sceneId={sceneId} inline stageHeight="auto"
    title={{ zh: "报价为零时，哪条分支最优？", en: "Which branch is optimal at zero?" }}
    headerControls={<button type="button" className={s.action} onClick={reset}>{en ? "Reset" : "复位"}</button>}
    announcement={answer}>
    <div className={s.body} onKeyDown={e => { if (e.key === "r" && !e.ctrlKey && !e.metaKey) reset(); }}>
      <strong>{en ? "1 · Inspect a leaf (proposer, responder)" : "1 · 查看叶子（提议者，回应者）"}</strong>
      <div className={s.branches}>{branches.map(b =>
        <button type="button" key={b.offer} className={s.action} aria-pressed={offer === b.offer}
          onClick={() => inspect(b.offer)}>s = {b.offer}</button>)}</div>
      <div className={s.controls}>
        <span>{en ? "Accept" : "接受"} ({3-offer}, <b>{offer}</b>)</span>
        <span>{en ? "Reject" : "拒绝"} (0, <b>0</b>)</span>
      </div>
      <div>{offer === 0 ? (en ? "Both pay the responder zero." : "两条分支都给回应者 0。") :
        (en ? "Accepting strictly beats zero." : "接受可得正数，严格优于拒绝。")}</div>
      <strong>{en ? "2 · Resolve the tie at zero" : "2 · 选定零报价时的回应"}</strong>
      <div className={s.controls}>{[false,true].map(v => <button type="button" key={String(v)} className={s.action}
        aria-pressed={v === acceptZero} onClick={() => { choose(v); inspect(0); }}>
        {v ? (en ? "Accept 0" : "接受 0") : (en ? "Reject 0" : "拒绝 0")}
      </button>)}</div>
      <strong>{en ? "3 · Compare the proposer’s payoffs" : "3 · 比较提议者的收益"}</strong>
      <div className={s.branches}>{branches.map(b => <div key={b.offer} data-best={best === b || undefined}>
        <span>s = {b.offer}</span>
        <span>{b.accept ? (en ? "Accept" : "接受") : (en ? "Reject" : "拒绝")}</span>
        <strong>{b.proposer}{best === b && " ✓"}</strong>
      </div>)}</div>
      <strong>{answer}</strong>
    </div>
  </InteractiveFrame>;
}
