export type LogicVar = "p" | "q" | "r";

export type LogicPreset = {
  id: string;
  vars: readonly LogicVar[];
  /** Main formula in plain symbols. */
  main: string;
  /** Converse of the main implication. */
  converse: string;
  /** Antecedent and consequent of the main implication. */
  antecedent: string;
  consequent: string;
  /** Labels of intermediate subformula columns shown before the main formula. */
  parts: readonly string[];
};

export type LogicRow = {
  index: number;
  /** Truth values in preset.vars order: 1 = true, 0 = false. */
  bits: readonly number[];
  /** Intermediate subformula values matching preset.parts. */
  parts: readonly number[];
  antecedent: number;
  consequent: number;
  main: number;
  converse: number;
  /** 前真后假: a counterexample to the main implication. */
  counterexample: boolean;
  /** Consequent true and antecedent false: a counterexample to the converse. */
  converseCounterexample: boolean;
};

export type LogicClass = "tautology" | "contradiction" | "satisfiable";

export type LogicAnalysis = {
  preset: LogicPreset;
  rows: LogicRow[];
  mainTrue: number;
  counterexamples: number[];
  converseCounterexamples: number[];
  classification: LogicClass;
};

export const LOGIC_PRESETS: readonly LogicPreset[] = [
  {
    id: "p-implies-q-and-not-r",
    vars: ["p", "q", "r"],
    main: "p → (q ∧ ¬r)",
    converse: "(q ∧ ¬r) → p",
    antecedent: "p",
    consequent: "q ∧ ¬r",
    parts: ["¬r", "q ∧ ¬r"],
  },
  {
    id: "p-implies-q",
    vars: ["p", "q"],
    main: "p → q",
    converse: "q → p",
    antecedent: "p",
    consequent: "q",
    parts: [],
  },
  {
    id: "not-p-implies-q",
    vars: ["p", "q"],
    main: "¬p → q",
    converse: "q → ¬p",
    antecedent: "¬p",
    consequent: "q",
    parts: ["¬p"],
  },
  {
    id: "pq-implies-p",
    vars: ["p", "q"],
    main: "(p ∧ q) → p",
    converse: "p → (p ∧ q)",
    antecedent: "p ∧ q",
    consequent: "p",
    parts: ["p ∧ q"],
  },
];

export const DEFAULT_LOGIC_PRESET = LOGIC_PRESETS[0].id;

type Assignment = { p: boolean; q: boolean; r: boolean };
type Evaluation = { parts: boolean[]; antecedent: boolean; consequent: boolean; main: boolean; converse: boolean };

const imply = (antecedent: boolean, consequent: boolean) => !antecedent || consequent;

const EVALUATORS: Record<string, (value: Assignment) => Evaluation> = {
  "p-implies-q-and-not-r": ({ p, q, r }) => {
    const notR = !r;
    const consequent = q && notR;
    return {
      parts: [notR, consequent],
      antecedent: p,
      consequent,
      main: imply(p, consequent),
      converse: imply(consequent, p),
    };
  },
  "p-implies-q": ({ p, q }) => ({
    parts: [],
    antecedent: p,
    consequent: q,
    main: imply(p, q),
    converse: imply(q, p),
  }),
  "not-p-implies-q": ({ p, q }) => {
    const notP = !p;
    return {
      parts: [notP],
      antecedent: notP,
      consequent: q,
      main: imply(notP, q),
      converse: imply(q, notP),
    };
  },
  "pq-implies-p": ({ p, q }) => {
    const both = p && q;
    return {
      parts: [both],
      antecedent: both,
      consequent: p,
      main: imply(both, p),
      converse: imply(p, both),
    };
  },
};

export function getLogicPreset(id: string): LogicPreset {
  return LOGIC_PRESETS.find(preset => preset.id === id) ?? LOGIC_PRESETS[0];
}

/** Shared preset group; logic-counterexample currently serves one campus chapter. */
export function logicPresetsFor(_context?: { book: string; chapter: string }): {
  presets: readonly LogicPreset[];
  defaultId: string;
} {
  return { presets: LOGIC_PRESETS, defaultId: DEFAULT_LOGIC_PRESET };
}

export function classifyLogicValues(values: readonly number[]): LogicClass {
  if (values.length === 0) throw new RangeError("Expected at least one assignment row");
  const truthy = values.filter(value => value === 1).length;
  if (truthy === values.length) return "tautology";
  if (truthy === 0) return "contradiction";
  return "satisfiable";
}

export function buildLogicAnalysis(presetId: string): LogicAnalysis {
  const preset = getLogicPreset(presetId);
  const evaluate = EVALUATORS[preset.id];
  if (!evaluate) throw new RangeError(`Unknown logic preset: ${preset.id}`);
  const variables = preset.vars.length;
  const rows: LogicRow[] = [];
  for (let index = 0; index < 1 << variables; index++) {
    const bits = preset.vars.map((_, k) => (index >> (variables - 1 - k)) & 1);
    const assignment: Assignment = { p: false, q: false, r: false };
    preset.vars.forEach((name, k) => {
      assignment[name] = Boolean(bits[k]);
    });
    const value = evaluate(assignment);
    rows.push({
      index,
      bits,
      parts: value.parts.map(Number),
      antecedent: Number(value.antecedent),
      consequent: Number(value.consequent),
      main: Number(value.main),
      converse: Number(value.converse),
      counterexample: Boolean(value.antecedent) && !value.consequent,
      converseCounterexample: Boolean(value.consequent) && !value.antecedent,
    });
  }
  const mains = rows.map(row => row.main);
  const mainTrue = mains.filter(value => value === 1).length;
  return {
    preset,
    rows,
    mainTrue,
    counterexamples: rows.filter(row => row.counterexample).map(row => row.index),
    converseCounterexamples: rows.filter(row => row.converseCounterexample).map(row => row.index),
    classification: classifyLogicValues(mains),
  };
}

/** Flip one variable's truth value inside a precomputed assignment row index. */
export function toggleLogicBit(preset: LogicPreset, rowIndex: number, varIndex: number): number {
  const count = 1 << preset.vars.length;
  if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= count) {
    throw new RangeError("Assignment row out of range");
  }
  if (!Number.isInteger(varIndex) || varIndex < 0 || varIndex >= preset.vars.length) {
    throw new RangeError("Variable index out of range");
  }
  return rowIndex ^ (1 << (preset.vars.length - 1 - varIndex));
}

export function assignmentText(bits: readonly number[]): string {
  return bits.join("");
}
