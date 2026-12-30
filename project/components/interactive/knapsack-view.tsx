import { UiText } from "../ui-text";
import type { Comparison, Job } from "./scenes/knapsack-order-model";

const pair = (zh: string, en: string) => <UiText zh={zh} en={en} />;

export function KnapsackView({ steps, jobs, select }: {
  steps: Comparison; jobs: Job[]; select?: (j: number) => void;
}) {
  const { j, from } = steps[0];
  const repeated = steps[1].readRound === "current";
  return <div className="pack-pass" data-interactive-scene={select ? "knapsack-order" : undefined}
    onKeyDown={select && (event => {
      if (!select || event.altKey || event.metaKey || event.ctrlKey) return;
      const key = event.key.toLowerCase();
      const next = key === "r" ? 6 : key === "home" ? 3 : key === "end" ? 8 :
        key === "arrowleft" ? Math.max(3, j - 1) : key === "arrowright" ? Math.min(8, j + 1) : null;
      if (next === null) return;
      event.preventDefault();
      select(next);
      event.currentTarget.querySelector<HTMLButtonElement>('[data-capacity="' + next + '"]')?.focus();
    })}>
    <div className="pack-title">
      <strong>{pair("同一格，读的是哪一轮？","Which pass wrote this cell?")}</strong>
      <button type="button" disabled={!select} onClick={select && (() => select(6))}>{pair("回到 6","Reset to 6")}</button>
    </div>
    <div>{pair("上限 8 GB · 只更新 B","8 GB limit · Updating B only")}</div>
    <div>{jobs.map(job => job.id + " (" + job.weight + " GB, ¥" + job.value + ")").join("　")}</div>
    <div className="pack-pick">
      <span>{pair("写到容量 (GB)","Write at (GB)")}</span>
      <div>{[3,4,5,6,7,8].map(k => <button key={k} data-capacity={k} type="button" aria-pressed={k === j}
        disabled={!select} aria-label={k + " GB"} onClick={select && (() => select(k))}>{k}</button>)}</div>
    </div>
    {steps.map((step, i) => {
      const current = step.readRound === "current";
      const mark = (k: number) => k === from ? "read" : k === j ? "write" : undefined;
      const label = i ? pair("正序 →","Ascending →") : pair("← 倒序","← Descending");
      const table = <table aria-label={i ? "正序 / Ascending" : "倒序 / Descending"}>
        <thead><tr>{step.rowAfter.map((_, k) => <th key={k} scope="col" data-cell={mark(k)}>
          {k === from ? pair("读","R") : k === j ? pair("写","W") : null}{k}</th>)}</tr></thead>
        <tbody><tr>{step.rowAfter.map((value,k) => <td key={k} data-cell={mark(k)} data-done={step.written.includes(k) || undefined}>{value}</td>)}</tr></tbody>
      </table>;
      return <section key={step.order} data-repeat={current || undefined}>
        <strong>{label}</strong>
        <span>　{current ? pair("本轮读","Read current ") : pair("上轮读","Read previous ")}[{from}] = {step.read}</span>
        <div className="pack-grid">{table}</div>
        <details><summary>{pair("完整对照表","Full row")}</summary>{table}</details>
        <div>{pair("不选","Skip")} B = {step.before}　{pair("选","Take")} B = {step.read} + {jobs[1].value} = {step.candidate}</div>
        <b>{pair("写","Write ")}[{j}] = {step.after} · {step.selectedIds.join(" + ")} {current && pair("（重复）","(reused)")}</b>
      </section>;
    })}
    <div role={select ? "status" : undefined}>{repeated ?
      pair("正序写到 " + j + " 时，容量 " + from + " 已选过 B。再加一次就违反了每项限选一次的条件。",
        "At " + j + " the ascending pass reads B at " + from + " and takes it twice. Each job is allowed once.") :
      pair("容量 " + from + " 装不下 B，两种顺序都读到上轮的值。试试容量 6。","B cannot fit at " + from + ". Both read the previous pass. Try 6.")}</div>
  </div>;
}
