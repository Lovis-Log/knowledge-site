"use client";

import { useLayoutEffect, useMemo, useState, type KeyboardEvent } from "react";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  buildLogicAnalysis,
  logicPresetsFor,
  toggleLogicBit,
  type LogicAnalysis,
  type LogicClass,
  type LogicPreset,
  type LogicRow,
} from "./logic-counterexample-model";
import styles from "./visual-discrete.module.css";

const TITLE = {
  zh: "蕴含式的反例与逆命题",
  en: "Counterexamples and converses of conditionals",
};

function classText(kind: LogicClass, zh: boolean): string {
  if (kind === "tautology") return zh ? "重言式（永真式）" : "tautology";
  if (kind === "contradiction") return zh ? "矛盾式（永假式）" : "contradiction";
  return zh ? "可满足的非重言式" : "satisfiable, not a tautology";
}

function tuple(bits: readonly number[]): string {
  return `(${bits.join(",")})`;
}

export function LogicCounterexampleScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const t = (zh: string, enText: string) => (en ? enText : zh);
  const group = useMemo(() => logicPresetsFor(sceneContext), [sceneContext?.book, sceneContext?.chapter]);
  const [presetId, setPresetId] = useState(group.defaultId);
  const [rowIndex, setRowIndex] = useState(0);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const analysis: LogicAnalysis = useMemo(() => buildLogicAnalysis(presetId), [presetId]);
  const preset: LogicPreset = analysis.preset;
  const row: LogicRow = analysis.rows[Math.min(Math.max(rowIndex, 0), analysis.rows.length - 1)];
  const total = analysis.rows.length;
  const mainFalse = total - analysis.mainTrue;
  const converseTrue = analysis.rows.filter(item => item.converse === 1).length;
  const converseFalse = total - converseTrue;
  const variableText = preset.vars.map((name, index) => `${name}=${row.bits[index]}`).join(en ? ", " : "，");
  const counterexampleText = analysis.counterexamples.map(index => tuple(analysis.rows[index].bits)).join(en ? ", " : "、");
  const converseCounterexampleText = analysis.converseCounterexamples
    .map(index => tuple(analysis.rows[index].bits))
    .join(en ? ", " : "、");

  const pickPreset = (id: string) => {
    setPresetId(id);
    setRowIndex(0);
  };
  const reset = () => {
    setPresetId(group.defaultId);
    setRowIndex(0);
  };
  const selectRow = (index: number) => {
    setRowIndex(Math.min(Math.max(index, 0), analysis.rows.length - 1));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.key;
    if (key === "r" || key === "R") {
      event.preventDefault();
      reset();
      return;
    }
    if (key === "ArrowLeft") {
      event.preventDefault();
      setRowIndex(current => (Math.min(current, total - 1) + total - 1) % total);
    } else if (key === "ArrowRight") {
      event.preventDefault();
      setRowIndex(current => (Math.min(current, total - 1) + 1) % total);
    } else if (key === "Home") {
      event.preventDefault();
      setRowIndex(0);
    } else if (key === "End") {
      event.preventDefault();
      setRowIndex(total - 1);
    }
  };

  const valuesSentence = t(
    `当前赋值 ${variableText}：前件 ${preset.antecedent}=${row.antecedent}（${row.antecedent ? "真" : "假"}），后件 ${preset.consequent}=${row.consequent}（${row.consequent ? "真" : "假"}）。`,
    `Current assignment ${variableText}: antecedent ${preset.antecedent}=${row.antecedent} (${row.antecedent ? "true" : "false"}), consequent ${preset.consequent}=${row.consequent} (${row.consequent ? "true" : "false"}).`,
  );
  const verdictSentence = row.counterexample
    ? t(
        `前件为真、后件为假 → 这一行是 ${preset.main} 的反例。`,
        `Antecedent true and consequent false → this row is a counterexample to ${preset.main}.`,
      )
    : row.antecedent === 0
      ? t(
          `前件为假，蕴含式 ${preset.main} 为真（0 → … = 1），不是反例。`,
          `The antecedent is false, so ${preset.main} is true (0 → … = 1): not a counterexample.`,
        )
      : t(
          `前件、后件都为真，${preset.main} 为真，不是反例。`,
          `Antecedent and consequent are both true, so ${preset.main} is true: not a counterexample.`,
        );
  const converseSentence = row.converseCounterexample
    ? t(
        `逆命题 ${preset.converse} 在这一行前件真、后件假 → 是逆命题的反例。`,
        `On this row the converse ${preset.converse} has a true antecedent and a false consequent → it is a counterexample to the converse.`,
      )
    : row.counterexample
      ? t(
          `同一行逆命题 ${preset.converse} 为真：原命题的反例不一定是逆命题的反例。`,
          `On the same row the converse ${preset.converse} is true: a counterexample to a conditional need not refute its converse.`,
        )
      : t(
          `逆命题 ${preset.converse} 在这一行为 ${row.converse}（${row.converse ? "真" : "假"}）。`,
          `On this row the converse ${preset.converse} is ${row.converse} (${row.converse ? "true" : "false"}).`,
        );
  const locationsSentence = analysis.converseCounterexamples.length
    ? t(`逆命题的反例在 ${converseCounterexampleText}。`, `The converse fails at ${converseCounterexampleText}.`)
    : t("逆命题没有反例。", "The converse has no counterexample.");
  const summarySentence = t(
    `真值表共 ${total} 行：${preset.main} 为真 ${analysis.mainTrue} 行、为假 ${mainFalse} 行（反例 ${analysis.counterexamples.length} 行）→ ${classText(analysis.classification, true)}；逆命题为真 ${converseTrue} 行、为假 ${converseFalse} 行。`,
    `Truth table, ${total} rows: ${preset.main} is true in ${analysis.mainTrue} and false in ${mainFalse} (${analysis.counterexamples.length} counterexample${analysis.counterexamples.length === 1 ? "" : "s"}) → ${classText(analysis.classification, false)}; the converse is true in ${converseTrue} and false in ${converseFalse}.`,
  );
  const announcement = row.counterexample
    ? t(
        `赋值 ${row.bits.join("")}：前真后假，是 ${preset.main} 的反例。`,
        `Assignment ${row.bits.join("")}: antecedent true, consequent false; a counterexample to ${preset.main}.`,
      )
    : row.converseCounterexample
      ? t(
          `赋值 ${row.bits.join("")}：不是原命题的反例，但是逆命题 ${preset.converse} 的反例。`,
          `Assignment ${row.bits.join("")}: not a counterexample to the conditional, but a counterexample to the converse ${preset.converse}.`,
        )
      : t(
          `赋值 ${row.bits.join("")}：${preset.main} 为真，不是反例。`,
          `Assignment ${row.bits.join("")}: ${preset.main} is true, not a counterexample.`,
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
          aria-label={t("选择命题公式", "Choose a formula")}
          onKeyDown={handleKeyDown}
        >
          {group.presets.map(item => (
            <button
              key={item.id}
              type="button"
              className={styles.btn}
              aria-pressed={item.id === presetId}
              aria-label={t(`公式 ${item.main} 与逆命题 ${item.converse}`, `Formula ${item.main} and its converse ${item.converse}`)}
              onClick={() => pickPreset(item.id)}
            >
              {item.main}
            </button>
          ))}
        </div>
      }
    >
      <div className={styles.root} onKeyDown={handleKeyDown}>
        <div className={styles.bar}>
          <div
            className={styles.group}
            role="group"
            aria-label={t("切换命题变元的真值", "Toggle truth values")}
          >
            {preset.vars.map((name, index) => (
              <button
                key={name}
                type="button"
                className={`${styles.btn} ${styles.toggle}`}
                aria-label={t(
                  `${name} = ${row.bits[index]}，点击切换真值`,
                  `${name} = ${row.bits[index]}, click to toggle its truth value`,
                )}
                onClick={() => selectRow(toggleLogicBit(preset, row.index, index))}
              >
                {name} = {row.bits[index]}
              </button>
            ))}
          </div>
          <button type="button" className={styles.btn} onClick={reset}>
            {t("重置", "Reset")}
          </button>
        </div>

        <div className={styles.tableWrap}>
          <table
            className={styles.table}
            aria-label={t(
              "真值表：首列选择赋值，随后是中间子公式、原命题与逆命题",
              "Truth table: choose an assignment in the first column; intermediate parts, conditional and converse follow",
            )}
          >
            <thead>
              <tr>
                <th scope="col">{t("赋值", "Values")}</th>
                {preset.parts.map(part => (
                  <th key={part} scope="col">{part}</th>
                ))}
                <th scope="col">{preset.main}</th>
                <th scope="col">{preset.converse}</th>
              </tr>
            </thead>
            <tbody>
              {analysis.rows.map(item => {
                const selected = item.index === row.index;
                const rowVariables = preset.vars.map((name, index) => `${name}=${item.bits[index]}`).join(en ? ", " : "，");
                const notes = [
                  item.counterexample ? t("原命题反例", "counterexample to the conditional") : "",
                  item.converseCounterexample ? t("逆命题反例", "counterexample to the converse") : "",
                ].filter(Boolean);
                return (
                  <tr key={item.index} data-selected={selected || undefined}>
                    <th scope="row">
                      <button
                        type="button"
                        className={styles.rowPick}
                        aria-pressed={selected}
                        aria-label={t(
                          `选择赋值 ${rowVariables}${notes.length ? `，${notes.join("，")}` : ""}`,
                          `Select ${rowVariables}${notes.length ? `, ${notes.join(", ")}` : ""}`,
                        )}
                        onClick={() => selectRow(item.index)}
                      >
                        <span className={styles.bits}>{item.bits.join(" ")}</span>
                        {item.counterexample && (
                          <span className={styles.badgeBad}>{t("反例", "Counter")}</span>
                        )}
                        {item.converseCounterexample && (
                          <span className={styles.badgeConv}>{t("逆反例", "Conv.")}</span>
                        )}
                      </button>
                    </th>
                    {item.parts.map((value, index) => (
                      <td key={index}>{value}</td>
                    ))}
                    <td data-bad={item.counterexample || undefined}>{item.main}</td>
                    <td data-conv-bad={item.converseCounterexample || undefined}>{item.converse}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className={styles.readout} data-readout="true">
          <p className={styles.line}>{valuesSentence}</p>
          <p className={`${styles.line} ${styles.verdict} ${row.counterexample ? styles.badText : styles.okText}`}>
            {verdictSentence}
          </p>
          <p className={`${styles.line} ${row.converseCounterexample ? `${styles.verdict} ${styles.amberText}` : ""}`}>
            {converseSentence} {locationsSentence}
          </p>
          <p className={`${styles.line} ${styles.mutedText}`}>{summarySentence}</p>
        </div>
      </div>
    </InteractiveFrame>
  );
}
