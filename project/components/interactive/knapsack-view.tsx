import { UiText } from "../ui-text";
import { previousRoundRow, type Comparison, type Job } from "./scenes/knapsack-order-model";

const pair = (zh: string, en: string) => <UiText zh={zh} en={en} />;

function formatItems(ids: readonly string[]) {
  return ids.length ? ids.join("+") : "—";
}

function DependencyArc({
  from,
  to,
  cols,
  itemValue,
  itemId,
  repeated,
}: {
  from: number;
  to: number;
  cols: number;
  itemValue: number;
  itemId: string;
  repeated: boolean;
}) {
  const colW = 100;
  const width = cols * colW;
  const height = 94;
  const x1 = (from + 0.5) * colW;
  const x2 = (to + 0.5) * colW;
  const midX = (x1 + x2) / 2;
  const span = Math.abs(x2 - x1);
  const peakY = Math.max(20, 62 - span * 0.11);
  const baseY = 86;
  const labelW = repeated ? 236 : 164;
  const labelX = Math.min(width - labelW / 2 - 6, Math.max(labelW / 2 + 6, midX));
  const labelY = Math.max(22, peakY + 2);

  return (
    <svg
      className="pack-arc"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <path
        className="pack-arc-path"
        d={`M ${x1} ${baseY} Q ${midX} ${peakY} ${x2} ${baseY - 7}`}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={repeated ? "11 7" : undefined}
      />
      <circle className="pack-arc-dot" cx={x1} cy={baseY - 2} r="7" />
      <path
        className="pack-arc-head"
        d={`M ${x2 - 11} ${baseY - 17} L ${x2} ${baseY - 3} L ${x2 + 11} ${baseY - 17}`}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g transform={`translate(${labelX}, ${labelY})`}>
        <rect
          className="pack-arc-pill"
          x={-labelW / 2}
          y={-18}
          width={labelW}
          height={36}
          rx={18}
        />
        <text className="pack-arc-text" x="0" y="8" textAnchor="middle">
          {repeated ? `+¥${itemValue} (${itemId}×2!)` : `+¥${itemValue} (+${itemId})`}
        </text>
      </g>
    </svg>
  );
}

export function KnapsackView({ steps, jobs, select }: {
  steps: Comparison; jobs: Job[]; select?: (j: number) => void;
}) {
  const { j, from } = steps[0];
  const repeated = steps[1].readRound === "current";
  const currentJob = jobs[jobs.length - 1] ?? jobs[1];
  const prevJob = jobs[0];
  const capacity = steps[0].rowAfter.length - 1;
  const cols = capacity + 1;
  const baseline = previousRoundRow(capacity, jobs);
  const minCap = currentJob.weight;
  const capacities = Array.from({ length: capacity - minCap + 1 }, (_, idx) => minCap + idx);

  const go = (next: number, root?: HTMLElement | null) => {
    if (!select) return;
    select(next);
    root?.querySelector<HTMLButtonElement>(`[data-capacity="${next}"]`)?.focus();
  };

  return (
    <figure
      className="pack-pass"
      data-interactive-scene={select ? "knapsack-order" : undefined}
      data-highlight-ignore="true"
      onKeyDown={select && (event => {
        if (!select || event.altKey || event.metaKey || event.ctrlKey) return;
        const key = event.key.toLowerCase();
        const next = key === "r" ? 6 : key === "home" ? minCap : key === "end" ? capacity :
          key === "arrowleft" ? Math.max(minCap, j - 1) : key === "arrowright" ? Math.min(capacity, j + 1) : null;
        if (next === null) return;
        event.preventDefault();
        go(next, event.currentTarget);
      })}
    >
      <div className="pack-header">
        <div className="pack-heading">
          <span className="study-badge">{pair("交互", "Interactive")}</span>
          <div className="pack-title-text">{pair("0-1 背包：倒序 vs 正序", "0-1 Knapsack: Descending vs Ascending")}</div>
        </div>
        <button type="button" className="pack-btn" disabled={!select} onClick={select && (() => select(6))}>
          {pair("重置", "Reset")}
        </button>
      </div>

      <div className="pack-toolbar">
        <div className="pack-stepper">
          <span className="pack-label">{pair("写入容量 j", "Capacity j")}</span>
          <div className="pack-pick-group">
            <button
              type="button"
              className="pack-btn pack-step-btn"
              disabled={!select || j <= minCap}
              aria-label="上一个容量 / Previous capacity"
              onClick={select && (() => select(Math.max(minCap, j - 1)))}
            >
              ‹
            </button>
            <div className="pack-cap-list">
              {capacities.map(k => (
                <button
                  key={k}
                  data-capacity={k}
                  data-key-step={k === 6 || undefined}
                  type="button"
                  className="pack-btn pack-cap-btn"
                  aria-pressed={k === j}
                  disabled={!select}
                  aria-label={`${k} GB`}
                  onClick={select && (() => select(k))}
                >
                  {k}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="pack-btn pack-step-btn"
              disabled={!select || j >= capacity}
              aria-label="下一个容量 / Next capacity"
              onClick={select && (() => select(Math.min(capacity, j + 1)))}
            >
              ›
            </button>
          </div>
        </div>
        <span className="pack-item-chip">
          {pair(
            `当前放入 ${currentJob.id}（${currentJob.weight} GB, ¥${currentJob.value}）`,
            `Updating ${currentJob.id} (${currentJob.weight} GB, ¥${currentJob.value})`,
          )}
        </span>
      </div>

      <div className="pack-baseline">
        <div className="pack-baseline-head">
          <span>
            {pair(
              `上轮起点（仅放过 ${prevJob.id}：${prevJob.weight} GB, ¥${prevJob.value}）`,
              `Previous pass (after ${prevJob.id}: ${prevJob.weight} GB, ¥${prevJob.value})`,
            )}
          </span>
        </div>
        <div className="pack-baseline-row" role="list" aria-label="上一轮 dp 初值 / Previous round dp">
          {baseline.values.map((val, k) => (
            <div key={k} className="pack-base-cell" role="listitem" data-highlight={k === from || undefined}>
              <span className="pack-base-idx">{k}</span>
              <strong className="pack-base-val">{val}</strong>
              <span className="pack-base-tag">{formatItems(baseline.items[k] ?? [])}</span>
            </div>
          ))}
        </div>
      </div>

      {steps.map((step, i) => {
        const isAscending = i === 1;
        const current = step.readRound === "current";
        const mark = (k: number) => (k === from ? "read" : k === j ? "write" : undefined);
        const itemsByCell = step.cellItems ?? step.rowAfter.map((_, k) => (k === j ? step.selectedIds : baseline.items[k] ?? []));
        return (
          <section
            key={step.order}
            className="pack-track"
            data-order={step.order}
            data-repeat={current || undefined}
          >
            <div className="pack-row-head">
              <strong className="pack-order-badge">
                {isAscending
                  ? current
                    ? pair("✕ 正序 3→8 · 重复选入", "✕ Ascending 3→8 · Reused")
                    : pair("正序 3→8", "Ascending 3→8")
                  : pair("✓ 倒序 8→3 · 0-1 背包", "✓ Descending 8→3 · 0-1")}
              </strong>
              <span className="pack-source-pill">
                {current
                  ? pair(`读 dp[${from}] = ${step.read}（本轮已含 ${currentJob.id}！）`, `Reads current dp[${from}] = ${step.read} (has ${currentJob.id}!)`)
                  : pair(`读 dp[${from}] = ${step.read}（上轮 · 未含 ${currentJob.id}）`, `Reads previous dp[${from}] = ${step.read} (no ${currentJob.id})`)}
              </span>
            </div>

            <div className="pack-visual">
              <DependencyArc
                from={from}
                to={j}
                cols={cols}
                itemValue={currentJob.value}
                itemId={currentJob.id}
                repeated={current}
              />
              <div className="pack-grid">
                <table aria-label={isAscending ? "正序 / Ascending" : "倒序 / Descending"}>
                  <thead>
                    <tr>
                      {step.rowAfter.map((_, k) => {
                        const cellMark = mark(k);
                        return (
                          <th key={k} scope="col" data-cell={cellMark}>
                            <span className="pack-th-tag">
                              {cellMark === "read" ? pair("读", "R") : cellMark === "write" ? pair("写", "W") : "\u00A0"}
                            </span>
                            <span className="pack-th-idx">{k}</span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {step.rowAfter.map((value, k) => {
                        const items = itemsByCell[k] ?? [];
                        const dupCell = items.filter(id => id === currentJob.id).length > 1;
                        return (
                          <td
                            key={k}
                            data-cell={mark(k)}
                            data-done={step.written.includes(k) || undefined}
                            data-dup={dupCell || undefined}
                          >
                            <span className="pack-td-val">{value}</span>
                            <span className="pack-td-items">{formatItems(items)}</span>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pack-calc">
              <span>
                {pair("不选", "Skip")} {currentJob.id}: {step.before} · {pair("选", "Take")} {currentJob.id}: {step.read} + {currentJob.value} = {step.candidate}
              </span>
              <b>
                dp[{j}] = {step.after} · {step.selectedIds.join(" + ")}
                {current && pair("（重复）", " (reused)")}
              </b>
            </div>
          </section>
        );
      })}

      <figcaption className="pack-footer">
        <span className="pack-legend">
          <i className="pack-leg-read" />{pair("虚框=读取", "Dashed=Read")}
          <i className="pack-leg-write" />{pair("实框=写入", "Solid=Write")}
          <i className="pack-leg-done" />{pair("底条=本轮已写", "Bar=Written")}
        </span>
        <span className="pack-status" role={select ? "status" : undefined}>
          {repeated
            ? pair(`正序在容量 ${from} 已写入 ${currentJob.id}，写 ${j} 时重读导致 ${currentJob.id} 选了两次。`, `Ascending already wrote ${currentJob.id} at ${from}, so ${j} counts ${currentJob.id} twice.`)
            : pair(`容量 ${from} 装不下 ${currentJob.id}，两序读值相同；点容量 6 看分歧。`, `${currentJob.id} does not fit at ${from}; try capacity 6.`)}
        </span>
      </figcaption>
    </figure>
  );
}
