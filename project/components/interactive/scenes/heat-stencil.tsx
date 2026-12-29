"use client";

import { useState } from "react";
import { InteractiveFrame } from "../interactive-frame";
import type { SceneComponentProps } from "../types";
import { useUiLang } from "../use-ui-lang";
import { conduct, rod, temperature } from "./local-steps";
import s from "./local-steps.module.css";

export function HeatStencilScene({ sceneId }: SceneComponentProps) {
  const en = useUiLang() === "en";
  const [middle, setMiddle] = useState(rod[2] as number);
  const [ratio, setRatio] = useState(0.25);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");
  let row: number[] = rod.map((t, i) => i === 2 ? middle : t);
  for (let i = 0; i < step; i++) row = conduct(row, ratio);
  const next = conduct(row, ratio);
  const reset = () => { setStep(0); setMiddle(80); setRatio(0.25); setStatus(""); };
  const move = (by: number) => {
    setStep(step + by);
    setStatus((en ? "Step " : "步数 ") + (step + by));
  };
  return <InteractiveFrame sceneId={sceneId} inline stageHeight="auto"
    title={{ zh: "热量一步能传到哪一格？", en: "How far can heat travel in one step?" }}
    headerControls={<button type="button" className={s.action} onClick={reset}>{en ? "Reset" : "复位"}</button>}
    announcement={status}>
    <div className={s.body} onKeyDown={e => { if (e.key === "r" && !e.ctrlKey && !e.metaKey) reset(); }}>
      <label>{en ? "Initial centre" : "中心初温"} · {middle} °C
        <input type="range" min={0} max={100} step={5} value={middle} aria-valuetext={middle+" °C"}
          onChange={e => { setMiddle(e.currentTarget.valueAsNumber); setStep(0); }} />
      </label>
      <label>{en ? "Step ratio" : "步长系数"} r = {ratio.toFixed(2)}
        <input type="range" min={0} max={0.5} step={0.05} value={ratio} aria-valuetext={ratio.toFixed(2)}
          onChange={e => { setRatio(e.currentTarget.valueAsNumber); setStep(0); }} />
      </label>
      {[row, next].map((values, k) => <div key={k}>
        <strong>{en ? "Step " + (step + k) : "第 " + (step + k) + " 步"} · °C</strong>
        <div className={s.rod}>{values.map((t, i) =>
          <span key={i} data-fixed={i === 0 || i === 4 || undefined}
            style={{ backgroundColor: "color-mix(in srgb, var(--gold) " + 0.55*t + "%, var(--page-sheet))" }}>
            {temperature(t)}
          </span>)}</div>
      </div>)}
      <div className={s.controls}>
        <button type="button" className={s.action} disabled={!step} onClick={() => move(-1)}>{en ? "Back" : "上一步"}</button>
        <button type="button" className={s.action} disabled={step >= 30} onClick={() => move(1)}>{en ? "Advance" : "下一步"}</button>
      </div>
      <div>{en ? "Ends fixed at 0 °C. All three inner nodes read the upper row. Centre update" :
        "两端固定为 0 °C，三个内点同时读取上排。中心的下一步"}</div>
      <strong>{temperature(row[2])} + {ratio.toFixed(2)} × ({temperature(row[1])} − 2 × {temperature(row[2])} + {temperature(row[3])}) ≈ {temperature(next[2])} °C</strong>
      <div>{en ? "0 ≤ r ≤ 0.5. Changing a slider restarts the rod. Values rounded for display." :
        "0 ≤ r ≤ 0.5。调节滑杆会回到初态，显示值最多保留两位小数。"}</div>
    </div>
  </InteractiveFrame>;
}
