"use client";

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  ROW_LABELS,
  ROW_COUNT,
  VARIABLE_COUNT,
  applyReductionChoice,
  canonicalChoice,
  getRowPreset,
  initialReduction,
  ratDiv,
  ratIsZero,
  ratToText,
  reductionChoices,
  reductionStatus,
  rowPresetsFor,
  rowVariableNames,
  type Rat,
  type ReductionOp,
  type ReductionState,
  type ReductionStatus,
  type RowChoice,
  type RowReductionPresetGroup,
} from "./row-reduction-model";
import styles from "./visual-discrete.module.css";

const TITLE = {
  zh: "高斯消元：主元、增广列与同解方程组",
  en: "Gaussian elimination: pivots, the augmented column, and equivalent systems",
};

const PRESET_LABELS: Record<string, { zh: string; en: string }> = {
  lecture: { zh: "本讲主例", en: "Lecture example" },
  "swap-eight": { zh: "把 8 改成 6", en: "Change 8 to 6" },
  singular: { zh: "把 1 改成 -4", en: "Change 1 to -4" },
  "example-1": { zh: "4.1 例 1", en: "Example 1" },
  "example-1-1": { zh: "4.1 例 1.1", en: "Example 1.1" },
  "example-1-3": { zh: "4.1 例 1.3", en: "Example 1.3" },
};

type Session = { presetId: string; trail: ReductionState[]; cursor: number };

function startSession(group: RowReductionPresetGroup, presetId = group.defaultId): Session {
  return { presetId, trail: [initialReduction(getRowPreset(group, presetId))], cursor: 0 };
}

function choiceKey(choice: RowChoice): string {
  return choice.kind === "advance" ? "advance" : `${choice.kind}-${choice.row}`;
}

function Fraction({ value }: { value: Rat }) {
  if (value.d === 1) return <span className={styles.num}>{value.n}</span>;
  const negative = value.n < 0;
  const numerator = Math.abs(value.n);
  return (
    <span className={styles.frac} data-frac="true">
      <span className={styles.srOnly}>{`${value.n}/${value.d}`}</span>
      <span className={styles.fracBody} aria-hidden="true">
        {negative && <span className={styles.fracSign}>-</span>}
        <span className={styles.fracStack}>
          <span className={styles.fracNum}>{numerator}</span>
          <span className={styles.fracBar} />
          <span className={styles.fracDen}>{value.d}</span>
        </span>
      </span>
    </span>
  );
}

function absolute(value: Rat): Rat {
  return { n: Math.abs(value.n), d: value.d };
}

function isUnit(value: Rat): boolean {
  return value.n === 1 && value.d === 1;
}

function EquationView({ row, vars }: { row: readonly Rat[]; vars: readonly string[] }) {
  const pieces: ReactNode[] = [];
  let started = false;
  for (let j = 0; j < VARIABLE_COUNT; j++) {
    const coeff = row[j];
    if (ratIsZero(coeff)) continue;
    const negative = coeff.n < 0;
    const magnitude = absolute(coeff);
    if (!started) {
      if (negative) pieces.push(<span key={`sign-${j}`}>-</span>);
      started = true;
    } else {
      pieces.push(<span key={`sign-${j}`}>{negative ? " - " : " + "}</span>);
    }
    if (!isUnit(magnitude)) pieces.push(<Fraction key={`coeff-${j}`} value={magnitude} />);
    pieces.push(<span key={`var-${j}`}>{vars[j]}</span>);
  }
  if (!started) pieces.push(<span key="zero">0</span>);
  pieces.push(<span key="equals"> = </span>);
  pieces.push(<Fraction key="rhs" value={row[VARIABLE_COUNT]} />);
  return <>{pieces}</>;
}

function OpFormula({
  target,
  pivotRow,
  multiplier,
}: {
  target: number;
  pivotRow: number;
  multiplier: Rat;
}) {
  const negative = multiplier.n < 0;
  const magnitude = absolute(multiplier);
  return (
    <>
      <span>{ROW_LABELS[target]} ← {ROW_LABELS[target]} {negative ? "+" : "−"} </span>
      {!isUnit(magnitude) && <Fraction value={magnitude} />}
      <span>{ROW_LABELS[pivotRow]}</span>
    </>
  );
}

function CombineView({ op }: { op: Extract<ReductionOp, { kind: "eliminate" }> }) {
  const negative = op.multiplier.n < 0;
  const magnitude = absolute(op.multiplier);
  return (
    <>
      <Fraction value={op.beforeB} />
      <span>{negative ? " + " : " − "}</span>
      {!isUnit(magnitude) && (
        <>
          <Fraction value={magnitude} />
          <span>×</span>
        </>
      )}
      <Fraction value={op.pivotRowValues[VARIABLE_COUNT]} />
      <span> = </span>
      <Fraction value={op.afterB} />
    </>
  );
}

export function RowReductionScene({ sceneId, sceneContext, onFirstFrame, onError }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const t = (zh: string, enText: string) => (en ? enText : zh);
  const group = useMemo(() => rowPresetsFor(sceneContext), [sceneContext?.book, sceneContext?.chapter]);
  const [session, setSession] = useState<Session>(() => startSession(group));
  const [announcement, setAnnouncement] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);
  const groupRef = useRef(group.id);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  useEffect(() => {
    if (groupRef.current === group.id) return;
    groupRef.current = group.id;
    setSession(startSession(group));
    setAnnouncement("");
  }, [group]);

  const presetId = session.presetId;
  const cursor = Math.min(Math.max(session.cursor, 0), session.trail.length - 1);
  const state = session.trail[cursor];
  const choices = reductionChoices(state);
  const canonical = canonicalChoice(state);
  const canonicalKey = canonical ? choiceKey(canonical) : "";
  const done = choices.length === 0;
  const status: ReductionStatus = reductionStatus(state, getRowPreset(group, presetId));
  const vars = rowVariableNames(group);
  const isZeroPivot = !done && ratIsZero(state.matrix[state.row][state.col]);
  const valueBelow = useMemo(() => {
    if (done) return [] as number[];
    const rows: number[] = [];
    for (let k = state.row + 1; k < ROW_COUNT; k++) {
      if (!ratIsZero(state.matrix[k][state.col])) rows.push(k);
    }
    return rows;
  }, [state, done]);
  const recentRows = useMemo(() => {
    const rows = new Set<number>();
    const op = state.op;
    if (op?.kind === "eliminate") rows.add(op.target);
    else if (op?.kind === "swap") {
      rows.add(op.a);
      rows.add(op.b);
    }
    return rows;
  }, [state]);

  const rowOpLabelText = (from: ReductionState, choice: RowChoice): string => {
    if (choice.kind !== "eliminate") return "";
    const multiplier = ratDiv(from.matrix[choice.row][from.col], from.matrix[from.row][from.col]);
    return `${ROW_LABELS[choice.row]} ← ${ROW_LABELS[choice.row]} ${multiplier.n < 0 ? "+" : "-"} ${ratToText(absolute(multiplier))}${ROW_LABELS[from.row]}`;
  };

  const describeChoice = (choice: RowChoice, from: ReductionState, to: ReductionState): string => {
    const op = to.op;
    if (!op) return "";
    if (op.kind === "eliminate") {
      return t(
        `${rowOpLabelText(from, choice)}；增广列变为 ${ratToText(op.afterB)}。`,
        `${rowOpLabelText(from, choice)}; b becomes ${ratToText(op.afterB)}.`,
      );
    }
    if (op.kind === "swap") {
      return t(
        `交换 ${ROW_LABELS[op.a]} 与 ${ROW_LABELS[op.b]}，主元位不再为零。`,
        `Swapped ${ROW_LABELS[op.a]} and ${ROW_LABELS[op.b]}.`,
      );
    }
    if (op.pivot) {
      return t(
        `固定主元 ${ratToText(op.pivot.value)}。`,
        `Pivot ${ratToText(op.pivot.value)} fixed.`,
      );
    }
    return t(`第 ${(op.skippedColumn ?? 0) + 1} 列没有主元，跳过。`, `Column ${(op.skippedColumn ?? 0) + 1} has no pivot; skipped.`);
  };

  const apply = (choice: RowChoice) => {
    try {
      const next = applyReductionChoice(state, choice);
      const message = describeChoice(choice, state, next);
      pendingFocus.current = true;
      setSession(current => {
        const currentCursor = Math.min(Math.max(current.cursor, 0), current.trail.length - 1);
        return {
          ...current,
          trail: [...current.trail.slice(0, currentCursor + 1), next],
          cursor: currentCursor + 1,
        };
      });
      setAnnouncement(message);
    } catch (error) {
      onError?.(error);
    }
  };
  const undo = () => {
    pendingFocus.current = true;
    setSession(current => ({
      ...current,
      cursor: Math.max(0, Math.min(current.cursor, current.trail.length - 1) - 1),
    }));
    setAnnouncement(t("已撤销上一步。", "Undid the last step."));
  };
  const reset = () => {
    pendingFocus.current = true;
    setSession(startSession(group));
    setAnnouncement(t("已重置。", "Reset."));
  };
  const pickPreset = (id: string) => {
    setSession(startSession(group, id));
    setAnnouncement("");
  };

  // A clicked choice button disappears with the old matrix; keep keyboard focus inside the scene.
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const root = rootRef.current;
    if (!root) return;
    const active = document.activeElement as HTMLElement | null;
    const usable = active && active !== document.body && root.contains(active) &&
      !(active as HTMLButtonElement).disabled;
    if (usable) return;
    const target =
      root.querySelector<HTMLElement>("[data-choice='true']:not(:disabled)") ??
      root.querySelector<HTMLElement>("[data-undo='true']:not(:disabled)") ??
      root.querySelector<HTMLElement>("[data-reset='true']");
    target?.focus({ preventScroll: true });
  }, [cursor, presetId]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.key;
    if (key === "r" || key === "R") {
      event.preventDefault();
      reset();
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      if (cursor > 0) undo();
    } else if (key === "ArrowRight") {
      event.preventDefault();
      if (canonical) apply(canonical);
    }
  };

  const renderChoiceContent = (choice: RowChoice): ReactNode => {
    if (choice.kind === "eliminate") {
      const multiplier = ratDiv(state.matrix[choice.row][state.col], state.matrix[state.row][state.col]);
      return <OpFormula target={choice.row} pivotRow={state.row} multiplier={multiplier} />;
    }
    if (choice.kind === "swap") {
      return <span>{t(`交换 ${ROW_LABELS[state.row]} ↔ ${ROW_LABELS[choice.row]}`, `Swap ${ROW_LABELS[state.row]} ↔ ${ROW_LABELS[choice.row]}`)}</span>;
    }
    if (ratIsZero(state.matrix[state.row][state.col])) {
      return <span>{t(`跳过 ${vars[state.col]} 列`, `Skip column ${vars[state.col]}`)}</span>;
    }
    return (
      <>
        <span>{t("固定主元", "Keep pivot")} </span>
        <Fraction value={state.matrix[state.row][state.col]} />
        <span>{t("，进入下一列", ", next column")}</span>
      </>
    );
  };

  const renderOpDescription = (op: ReductionOp): ReactNode => {
    if (op.kind === "swap") {
      return (
        <>
          <span>{t(`交换 ${ROW_LABELS[op.a]} ↔ ${ROW_LABELS[op.b]}：整行连同增广列一起交换，增广列 `, `Swap ${ROW_LABELS[op.a]} ↔ ${ROW_LABELS[op.b]}: whole rows swap together with the augmented column, `)}</span>
          <Fraction value={op.rowABefore[VARIABLE_COUNT]} />
          <span>{t(" 与 ", " and ")}</span>
          <Fraction value={op.rowBBefore[VARIABLE_COUNT]} />
          <span>{t(" 互换。", " trade places.")}</span>
        </>
      );
    }
    if (op.kind === "eliminate") {
      return (
        <>
          <span>{t("行变换 ", "Row operation ")}</span>
          <OpFormula target={op.target} pivotRow={op.pivotRow} multiplier={op.multiplier} />
          <span>{t("：乘数 ", ": multiplier ")}</span>
          <Fraction value={op.multiplier} />
          <span>{t("；增广列 ", "; augmented column ")}</span>
          <CombineView op={op} />
          <span>{t("。", ".")}</span>
        </>
      );
    }
    if (op.pivot) {
      return (
        <>
          <span>{t(`固定主元（第 ${op.pivot.row + 1} 行，${vars[op.pivot.col]} 列）= `, `Pivot fixed at row ${op.pivot.row + 1}, column ${vars[op.pivot.col]} = `)}</span>
          <Fraction value={op.pivot.value} />
          <span>{t("：下方已全为 0。", ": everything below is zero.")}</span>
        </>
      );
    }
    const column = op.skippedColumn ?? 0;
    return (
      <span>
        {t(
          `第 ${column + 1} 列（${vars[column]}）主元位为 0，且下方全为 0 → 这一列没有主元，跳过。`,
          `Column ${column + 1} (${vars[column]}) has 0 in the pivot slot and zeros below → no pivot in this column; skip it.`,
        )}
      </span>
    );
  };

  const opHeadline = state.op
    ? renderOpDescription(state.op)
    : t(
        `增广矩阵已就绪：从第 1 行第 1 列的 ${vars[0]} 主元位开始消元。`,
        `Augmented matrix ready: start at the pivot slot in row 1, column ${vars[0]}.`,
      );

  const guidance = done ? null : isZeroPivot ? (
    valueBelow.length ? (
      <span className={styles.badText}>
        {t(
          `主元位（第 ${state.row + 1} 行，${vars[state.col]} 列）为 0，但下方 ${valueBelow.map(k => ROW_LABELS[k]).join("、")} 有非零元 → 零主元先换行，把非零元换到主元位（可挽救，不是奇异）。`,
          `The pivot slot (row ${state.row + 1}, column ${vars[state.col]}) is 0, but ${valueBelow.map(k => ROW_LABELS[k]).join(", ")} below has a nonzero entry → zero pivot: swap a nonzero row up first (rescuable, not yet singular).`,
        )}
      </span>
    ) : (
      <span className={styles.badText}>
        {t(
          `主元位（第 ${state.row + 1} 行，${vars[state.col]} 列）为 0，且下方全为 0 → 这一列没有主元；点「跳过 ${vars[state.col]} 列」继续。`,
          `The pivot slot (row ${state.row + 1}, column ${vars[state.col]}) is 0 and everything below is 0 → no pivot in this column; skip it to continue.`,
        )}
      </span>
    )
  ) : valueBelow.length ? (
    <span>
      {t(
        `当前主元（第 ${state.row + 1} 行，${vars[state.col]} 列）为 ${ratToText(state.matrix[state.row][state.col])}；选下方一行消去非零元，也可先换行改用更小的主元。`,
        `Current pivot (row ${state.row + 1}, column ${vars[state.col]}) is ${ratToText(state.matrix[state.row][state.col])}; eliminate a nonzero row below, or swap first for a smaller pivot.`,
      )}
    </span>
  ) : (
    <span>
      {t(
        `主元（第 ${state.row + 1} 行，${vars[state.col]} 列）为 ${ratToText(state.matrix[state.row][state.col])}，下方全为 0；点「固定主元」进入下一列。`,
        `Pivot (row ${state.row + 1}, column ${vars[state.col]}) is ${ratToText(state.matrix[state.row][state.col])} with zeros below; keep it and move to the next column.`,
      )}
    </span>
  );

  const invariant = (
    <span className={styles.mutedText}>
      {t(
        "每一步都是可逆的初等行变换（交换两行，或把一行的倍数加到另一行），所以当前方程组与原方程组同解，解集始终不变。",
        "Every step is a reversible elementary row operation (swap two rows, or add a multiple of one row to another), so the current system is equivalent to the original one and the solution set never changes.",
      )}
    </span>
  );

  const outcome = (() => {
    if (!done) return null;
    if (status.kind === "unique") {
      const pivots = state.pivots.map(pivot => pivot.value);
      return (
        <>
          <p className={`${styles.line} ${styles.verdict} ${styles.okText}`}>
            {t("消元完成：主元 ", "Elimination finished: pivots ")}
            {pivots.map((value, index) => (
              <Fragment key={index}>
                {index > 0 && "、"}
                <Fraction value={value} />
              </Fragment>
            ))}
            {t(` 全部非零，r(A)=r(Ã)=3 → 唯一解 (${vars.join(",")}) = (`, ` all nonzero, r(A)=r(Ã)=3 → unique solution (${vars.join(",")}) = (`)}
            {status.solution.map((value, index) => (
              <Fragment key={index}>
                {index > 0 && ", "}
                <Fraction value={value} />
              </Fragment>
            ))}
            {t(")。", ").")}
          </p>
          <p className={styles.line}>
            {state.swaps === 0
              ? t("没有换行。", "No row swaps were used. ")
              : t(`换行 ${state.swaps} 次（奇数次使行列式变号）。`, `${state.swaps} row swap${state.swaps === 1 ? "" : "s"} (an odd count flips the sign of the determinant). `)}
            {t("det A = ", "det A = ")}
            {state.swaps % 2 === 1 && "−("}
            {pivots.map((value, index) => (
              <Fragment key={index}>
                {index > 0 && " × "}
                <Fraction value={value} />
              </Fragment>
            ))}
            {state.swaps % 2 === 1 && ")"}
            {" = "}
            <Fraction value={status.det} />
            {t("。", ".")}
          </p>
          <p className={styles.line}>
            {t("代回原方程组检验：三行都成立", "Substituted into the original system: all three rows hold")}
            {status.verified ? " ✓。" : t("（未通过）。", " (check failed).")}
          </p>
          {status.backSub.map(step => (
            <p key={step.col} className={styles.line}>
              {t("由 ", "From ")}
              <EquationView row={state.matrix[step.row]} vars={vars} />
              {t(" 得 ", " get ")}
              {vars[step.col]} = <Fraction value={step.value} />
              {t("。", ".")}
            </p>
          ))}
        </>
      );
    }
    if (status.kind === "none") {
      return (
        <>
          <p className={`${styles.line} ${styles.verdict} ${styles.badText}`}>
            {t(`消元完成：第 ${status.inconsistentRow + 1} 行化为 0 = `, `Elimination finished: row ${status.inconsistentRow + 1} becomes 0 = `)}
            <Fraction value={state.matrix[status.inconsistentRow][VARIABLE_COUNT]} />
            {t("，矛盾 → 原方程组无解。", ", a contradiction → the original system has no solution.")}
          </p>
          <p className={styles.line}>
            {t(
              `r(A) = ${status.rankA}，r(Ã) = ${status.rankAug}：增广列多出一个非零常数，r(Ã) > r(A)，矩阵奇异（不可逆），解集为空。`,
              `r(A) = ${status.rankA}, r(Ã) = ${status.rankAug}: the augmented column adds a nonzero constant, r(Ã) > r(A), so the matrix is singular (not invertible) and the solution set is empty.`,
            )}
          </p>
          <p className={styles.line}>
            {t(
              "若常数项换成使矛盾行右端为 0 的值，同一消元骨架会给出无穷多解；但零主元且下方全 0 本身就说明矩阵奇异。",
              "If the right-hand side made the contradictory row read 0 = 0, the same echelon skeleton would give infinitely many solutions; a zero pivot with only zeros below already means the matrix is singular.",
            )}
          </p>
        </>
      );
    }
    if (status.kind === "infinite") {
      return (
        <>
          <p className={`${styles.line} ${styles.verdict} ${styles.amberText}`}>
            {t(`消元完成：r(A) = r(Ã) = ${status.rankA} < 3，有无穷多解。`, `Elimination finished: r(A) = r(Ã) = ${status.rankA} < 3, so there are infinitely many solutions.`)}
          </p>
          <p className={styles.line}>
            {t("自由变量：", "Free variables: ")}
            {status.freeColumns.map((col, index) => (
              <Fragment key={col}>
                {index > 0 && "、"}
                {vars[col]}
              </Fragment>
            ))}
            {t(`（共 ${status.freeColumns.length} 个）。`, ` (${status.freeColumns.length}).`)}
          </p>
        </>
      );
    }
    return null;
  })();

  const stepLabel = done
    ? t(`已做 ${cursor} 步：消元结束`, `Step ${cursor}: elimination complete`)
    : state.pivots.length === 0
      ? t(`尚未固定主元（已做 ${cursor} 步）`, `No pivots fixed yet (step ${cursor})`)
      : t(
          `已固定主元 ${state.pivots.length} 个（已做 ${cursor} 步）`,
          `${state.pivots.length} pivot${state.pivots.length === 1 ? "" : "s"} fixed (step ${cursor})`,
        );

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={TITLE}
      inline
      stageHeight="auto"
      announcement={announcement}
      toolbar={
        <div
          className={styles.group}
          role="group"
          aria-label={t("选择增广矩阵", "Choose an augmented matrix")}
          onKeyDown={handleKeyDown}
        >
          {group.presets.map(item => (
            <button
              key={item.id}
              type="button"
              className={styles.btn}
              aria-pressed={item.id === presetId}
              onClick={() => pickPreset(item.id)}
            >
              {PRESET_LABELS[item.id]?.[lang] ?? item.id}
            </button>
          ))}
        </div>
      }
    >
      <div className={styles.root} ref={rootRef} onKeyDown={handleKeyDown}>
        <div className={styles.bar}>
          <div className={styles.choiceList} role="group" aria-label={t("可选的行变换", "Available row operations")}>
            {choices.map(choice => (
              <button
                key={choiceKey(choice)}
                type="button"
                data-choice="true"
                data-recommended={choiceKey(choice) === canonicalKey || undefined}
                className={styles.btn}
                onClick={() => apply(choice)}
              >
                {renderChoiceContent(choice)}
              </button>
            ))}
            {done && (
              <p className={`${styles.line} ${styles.verdict} ${status.kind === "unique" ? styles.okText : status.kind === "none" ? styles.badText : styles.amberText}`}>
                {status.kind === "unique"
                  ? t("消元完成，主元齐备。", "Elimination complete.")
                  : status.kind === "none"
                    ? t("消元完成，出现矛盾行。", "Elimination complete: contradiction row.")
                    : t("消元完成，秩不足。", "Elimination complete: rank deficient.")}
              </p>
            )}
          </div>
          <div className={styles.group}>
            <button
              type="button"
              data-undo="true"
              className={styles.btn}
              onClick={undo}
              disabled={cursor === 0}
            >
              {t("上一步", "Undo")}
            </button>
            <button type="button" data-reset="true" className={styles.btn} onClick={reset}>
              {t("重置", "Reset")}
            </button>
          </div>
        </div>

        <div className={`${styles.board} ${styles.boardWide}`}>
          <div className={styles.panel}>
            <div className={styles.panelTitle}>{t(`增广矩阵 · ${stepLabel}`, `Augmented matrix · ${stepLabel}`)}</div>
            <div className={styles.tableWrap}>
              <table
                className={`${styles.table} ${styles.augMatrix}`}
                aria-label={t(
                  "增广矩阵：前三列为未知量系数，带粗竖线的最后一列是增广列 b",
                  "Augmented matrix: the first three columns are variable coefficients; the last column after the thick rule is b",
                )}
              >
                <thead>
                  <tr>
                    <th scope="col" className={`${styles.corner} ${styles.rowHead}`} aria-hidden="true"></th>
                    {vars.map(name => (
                      <th key={name} scope="col">{name}</th>
                    ))}
                    <th scope="col" className={styles.augHead}>b</th>
                  </tr>
                </thead>
                <tbody>
                  {state.matrix.map((line, rowIndex) => (
                    <tr key={rowIndex}>
                      <th scope="row" className={styles.rowHead}>{ROW_LABELS[rowIndex]}</th>
                      {line.map((value, columnIndex) => {
                        const pivotSlot = !done && state.row === rowIndex && state.col === columnIndex;
                        const zeroSlot = pivotSlot && ratIsZero(value);
                        const activePivot = pivotSlot && !zeroSlot;
                        const cellClass = [
                          columnIndex === VARIABLE_COUNT ? styles.augCell : "",
                          activePivot ? styles.pivotCell : "",
                          zeroSlot ? styles.zeroPivotCell : "",
                          recentRows.has(rowIndex) ? styles.recentCell : "",
                        ].filter(Boolean).join(" ");
                        return (
                          <td
                            key={columnIndex}
                            className={cellClass || undefined}
                            data-pivot={activePivot ? "true" : zeroSlot ? "zero" : undefined}
                            data-aug={columnIndex === VARIABLE_COUNT || undefined}
                          >
                            <Fraction value={value} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelTitle}>{t("当前同解方程组", "Equivalent system")}</div>
            <ul className={styles.equations}>
              {state.matrix.map((line, rowIndex) => {
                const zeroCoeffs = line.slice(0, VARIABLE_COUNT).every(ratIsZero);
                const contradiction = done && zeroCoeffs && !ratIsZero(line[VARIABLE_COUNT]);
                return (
                  <li key={rowIndex} className={`${styles.equation} ${contradiction ? styles.equationBad : ""}`}>
                    <span className={styles.mutedText}>{ROW_LABELS[rowIndex]}：</span>
                    <EquationView row={line} vars={vars} />
                    {contradiction && (
                      <span className={styles.equationTag} data-contradiction="true">
                        {t("矛盾行", "Contradiction")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className={`${styles.line} ${styles.mutedText} ${styles.systemNote}`}>
              {t(
                "每一行对应矩阵的一行；增广列 b 始终与系数一起做同样的行变换。",
                "Each line matches one matrix row; the augmented column b always undergoes the same row operations as the coefficients.",
              )}
            </p>
          </div>
        </div>

        <div className={styles.readout} data-readout="true">
          <p className={`${styles.line} ${styles.verdict}`}>{opHeadline}</p>
          {guidance && <p className={styles.line}>{guidance}</p>}
          <p className={styles.line}>{invariant}</p>
          {outcome}
        </div>
      </div>
    </InteractiveFrame>
  );
}
