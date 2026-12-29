// Server-only snapshot builder for the visual-geometry scenes.
// Chapter pages call geometrySnapshot() while rendering markdown; it must stay
// free of client components and of private chapter prose/answers.
//
// Every snapshot comes from the same pure model functions that drive the live
// scene, so the static first frame, print output and interactive layer agree.

import type { SceneContext, SceneSnapshot } from "@/components/interactive/types";
import {
  BASIS_SCENE_ID,
  JENNIFER_BASIS,
  JENNIFER_INITIAL_UNITS,
  SIMILARITY_A,
  SIMILARITY_INITIAL,
  TEXTBOOK_B,
  TEXTBOOK_INITIAL,
  basisSupportsLang,
  fmtMatrix,
  fmtNumber,
  fmtThird,
  fmtThirdVec,
  fmtVec,
  jenniferReadout,
  resolveBasisVariant,
  similarityReadout,
  textbookReadout,
} from "@/components/interactive/scenes/basis-coordinates-model";
import {
  DOT_B,
  DOT_INITIAL_A,
  DOT_SCENE_ID,
  DOT_UNIT,
  DUAL_INITIAL_LENGTH,
  DUAL_U_FRACTION,
  DUAL_W,
  dotSupportsLang,
  dualityReadout,
  projectOn,
  resolveDotVariant,
} from "@/components/interactive/scenes/dot-projection-model";
import {
  QUADRIC_SCENE_ID,
  quadricCompare,
  quadricSupportsLang,
  resolveQuadricContext,
  type QuadricSection,
} from "@/components/interactive/scenes/quadric-slices-model";

type SnapshotLang = "zh" | "en";
type SnapshotBody = Omit<SceneSnapshot, "scene">;

const pick = (lang: SnapshotLang, zh: string, en: string) => (lang === "en" ? en : zh);

function toLang(lang: string): SnapshotLang | undefined {
  return lang === "zh" || lang === "en" ? lang : undefined;
}

// ---------- basis-coordinates ----------

function textbookSnapshot(lang: SnapshotLang): SnapshotBody {
  const r = textbookReadout(TEXTBOOK_INITIAL, TEXTBOOK_B);
  const y = r.coords!;
  return {
    title: pick(lang, "换基时，b 的坐标怎样跟着变？", "How does b's coordinate change with the basis?"),
    takeaway: pick(
      lang,
      `固定向量 b = ${fmtVec(r.b)} 不动：过渡矩阵 A 的列是新基向量 α₁、α₂，坐标 y = A⁻¹b 随基改变。初始 y = ${fmtVec(y)}；拖到 α₁ 与 α₂ 共线时 det A = 0，不再构成基，b 不能唯一表示。`,
      `Keep b = ${fmtVec(r.b)} fixed: the columns of the transition matrix A are the new basis vectors α₁, α₂, so y = A⁻¹b changes with the basis. Initially y = ${fmtVec(y)}; when α₁ and α₂ become collinear, det A = 0 and they no longer form a basis.`,
    ),
    rows: [
      [
        pick(lang, "过渡矩阵 A 的两列", "Columns of transition matrix A"),
        `α₁ = ${fmtVec(r.b1)}，α₂ = ${fmtVec(r.b2)}`,
        pick(lang, "列向量就是新基在旧基（标准基）下的坐标", "Each column holds one new basis vector in the old (standard) basis"),
      ],
      [
        pick(lang, "行列式 det A", "Determinant det A"),
        fmtNumber(r.det),
        pick(lang, "det A ≠ 0：α₁、α₂ 线性无关，构成 R² 的一组基", "det A ≠ 0: α₁, α₂ are independent and form a basis of R²"),
      ],
      [
        pick(lang, "固定向量 b", "Fixed vector b"),
        fmtVec(r.b),
        pick(lang, "几何箭头不动，换基不改变向量本身", "The arrow stays put; changing basis never changes the vector"),
      ],
      [
        pick(lang, "b 在新基下的坐标 y", "Coordinates y of b in the new basis"),
        fmtVec(y),
        pick(
          lang,
          `y = A⁻¹b，即 b = ${fmtNumber(y[0])}·α₁ + ${fmtNumber(y[1])}·α₂`,
          `y = A⁻¹b, i.e. b = ${fmtNumber(y[0])}·α₁ + ${fmtNumber(y[1])}·α₂`,
        ),
      ],
    ],
  };
}

function jenniferSnapshot(lang: SnapshotLang): SnapshotBody {
  const r = jenniferReadout(JENNIFER_INITIAL_UNITS);
  const cText = fmtThirdVec(r.units);
  const xText = fmtThirdVec(r.xNumerators);
  const b1 = fmtVec(JENNIFER_BASIS[0]);
  const b2 = fmtVec(JENNIFER_BASIS[1]);
  const [nx, ny] = r.xNumerators;
  return {
    title: pick(lang, "同一个箭头，两种坐标", "Two languages, one arrow"),
    takeaway: pick(
      lang,
      `以她的基向量 b₁ = ${b1}、b₂ = ${b2} 为列作 A：A 把她的坐标 c = ${cText} 译成我们的坐标 x = ${xText}，A⁻¹ 再译回 c；切换方向后回到出发坐标。`,
      `With her basis vectors b₁ = ${b1} and b₂ = ${b2} as the columns of A, A translates her coordinates c = ${cText} into our x = ${xText}, and A⁻¹ translates back to c; switching direction returns the starting coordinates.`,
    ),
    rows: [
      [
        pick(lang, "她的基向量（我们的坐标）", "Her basis vectors (in our coordinates)"),
        pick(lang, `b₁ = ${b1}，b₂ = ${b2}`, `b₁ = ${b1}, b₂ = ${b2}`),
        pick(lang, "基变换矩阵 A 的列", "The columns of the change-of-basis matrix A"),
      ],
      [
        pick(lang, "她的坐标 c", "Her coordinates c"),
        cText,
        `c = ${fmtThird(r.units[0])}·b₁ + ${fmtThird(r.units[1])}·b₂`,
      ],
      [
        pick(lang, "正向 x = Ac", "Forward x = Ac"),
        xText,
        pick(
          lang,
          `2c₁ − c₂ = ${fmtThird(nx)}，c₁ + c₂ = ${fmtThird(ny)}`,
          `2c₁ − c₂ = ${fmtThird(nx)}, c₁ + c₂ = ${fmtThird(ny)}`,
        ),
      ],
      [
        pick(lang, "反向 A⁻¹x", "Back A⁻¹x"),
        cText,
        pick(
          lang,
          "A⁻¹(Ac) = c，来回翻译回到原坐标",
          "A⁻¹(Ac) = c; the round trip returns the starting coordinates",
        ),
      ],
    ],
  };
}

function similaritySnapshot(lang: SnapshotLang): SnapshotBody {
  const r = similarityReadout(SIMILARITY_INITIAL);
  const state = SIMILARITY_INITIAL;
  const route1 = fmtVec(r.route1New!);
  const route2 = fmtVec(r.route2New!);
  const av = fmtVec(r.Av);
  return {
    title: pick(lang, "换基后，同一个映射长什么样？", "What does the same map look like in a new basis?"),
    takeaway: pick(
      lang,
      `固定映射 A，换基矩阵 M 的列是新基向量；新矩阵 B = M⁻¹AM。对任意 v，先换坐标再作用 B(M⁻¹v) 与先作用再换坐标 M⁻¹(Av) 都得到 ${route1}，两条路径一致。`,
      `Keep the map A fixed and let the columns of M be the new basis vectors; the new matrix is B = M⁻¹AM. For any v, changing coordinates then applying, B(M⁻¹v), and applying then changing coordinates, M⁻¹(Av), both give ${route1}: the two routes agree.`,
    ),
    rows: [
      [
        pick(lang, "固定映射 A", "Fixed map A"),
        fmtMatrix(SIMILARITY_A),
        pick(lang, "旧基下的矩阵，不随换基改变", "Matrix in the old basis; the map itself never changes"),
      ],
      [
        pick(lang, "新基矩阵 M", "New basis matrix M"),
        fmtMatrix(r.M),
        pick(
          lang,
          `列是新基 w₁ = ${fmtVec(state.w1)}、w₂ = ${fmtVec(state.w2)}`,
          `Columns are the new basis w₁ = ${fmtVec(state.w1)}, w₂ = ${fmtVec(state.w2)}`,
        ),
      ],
      [
        pick(lang, "相似矩阵 B = M⁻¹AM", "Similar matrix B = M⁻¹AM"),
        fmtMatrix(r.B!),
        pick(
          lang,
          "同一映射在新基下的矩阵；特征向量基使它对角化",
          "The same map written in the new basis; the eigenvector basis makes it diagonal",
        ),
      ],
      [
        pick(lang, `两路核对 v = ${fmtVec(state.v)}`, `Two-route check for v = ${fmtVec(state.v)}`),
        pick(
          lang,
          `B(M⁻¹v) = ${route1}；M⁻¹(Av) = ${route2}`,
          `B(M⁻¹v) = ${route1}; M⁻¹(Av) = ${route2}`,
        ),
        pick(
          lang,
          `先换坐标再作用与先作用再换坐标一致（Av = ${av}）`,
          `Change coordinates then apply equals apply then change coordinates (Av = ${av})`,
        ),
      ],
    ],
  };
}

function basisSnapshot(context: SceneContext, lang: SnapshotLang): SnapshotBody | undefined {
  const variant = resolveBasisVariant(context);
  if (!variant || !basisSupportsLang(variant, lang)) return undefined;
  if (variant === "textbook") return textbookSnapshot(lang);
  if (variant === "jennifer") return jenniferSnapshot(lang);
  return similaritySnapshot(lang);
}

// ---------- dot-projection ----------

function dotTextbookSnapshot(lang: SnapshotLang): SnapshotBody {
  const result = projectOn(DOT_INITIAL_A, DOT_B);
  if (!result.valid) throw new Error("The textbook projection needs a non-zero direction vector");
  const signPrefix = result.sign === "positive" ? "+" : "";
  const angleWord = pick(lang, "锐角", "acute");
  const theta = result.thetaDeg === null ? "—" : `${fmtNumber(result.thetaDeg, 1)}°`;
  return {
    title: pick(lang, "钝角时，投影为什么变成负数？", "Why does the projection turn negative at obtuse angles?"),
    takeaway: pick(
      lang,
      `有向投影 Π_b a = a·b⁰ = |a|cosθ 带符号：初始 a = ${fmtVec(result.a)}、b = ${fmtVec(DOT_B)} 时 θ = ${theta}，Π_b a = ${signPrefix}${fmtNumber(result.projection)}，a·b = ${fmtNumber(result.dot)}；θ 为钝角时为负，投影长度仍非负。b = 0 时方向 b⁰ 不存在，投影无定义。`,
      `The directed projection Π_b a = a·b⁰ = |a|cosθ carries a sign: initially a = ${fmtVec(result.a)}, b = ${fmtVec(DOT_B)}, θ = ${theta}, Π_b a = ${signPrefix}${fmtNumber(result.projection)} and a·b = ${fmtNumber(result.dot)}. At obtuse angles it becomes negative while the length stays non-negative. If b = 0 the direction b⁰ does not exist and the projection is undefined.`,
    ),
    rows: [
      [
        pick(lang, "向量 a、b 与单位方向", "Vectors a, b and unit direction"),
        pick(
          lang,
          `a = ${fmtVec(result.a)}，b = ${fmtVec(DOT_B)}，b⁰ = ${fmtVec(DOT_UNIT)}`,
          `a = ${fmtVec(result.a)}, b = ${fmtVec(DOT_B)}, b⁰ = ${fmtVec(DOT_UNIT)}`,
        ),
        pick(lang, "b ≠ 0 才有单位方向 b⁰；取 b 的方向作参照", "b ≠ 0 is required for b⁰; use b's direction as the reference"),
      ],
      [
        pick(lang, "夹角 θ", "Angle θ"),
        pick(lang, `${theta}（${angleWord}）`, `${theta} (${angleWord})`),
        pick(lang, "a·b = |a||b|cosθ > 0", "a·b = |a||b|cosθ > 0"),
      ],
      [
        pick(lang, "有向投影 Π_b a = a·b⁰", "Directed projection Π_b a = a·b⁰"),
        `${signPrefix}${fmtNumber(result.projection)}`,
        pick(lang, "与 b 同向取正；θ 为钝角时与 b 反向，取负", "Positive along b; at obtuse angles it points opposite to b and becomes negative"),
      ],
      [
        pick(lang, "投影长度 |Π_b a|", "Projection length |Π_b a|"),
        fmtNumber(result.length),
        pick(lang, "长度非负；钝角时与有向投影符号不同", "Lengths are non-negative; at obtuse angles the sign differs from the directed projection"),
      ],
      [
        pick(lang, "数量积 a·b", "Dot product a·b"),
        fmtNumber(result.dot),
        pick(
          lang,
          `a·b = |b|·Π_b a = ${fmtNumber(result.bLength)} × ${fmtNumber(result.projection)}`,
          `a·b = |b|·Π_b a = ${fmtNumber(result.bLength)} × ${fmtNumber(result.projection)}`,
        ),
      ],
    ],
  };
}

function dotDualitySnapshot(lang: SnapshotLang): SnapshotBody {
  const r = dualityReadout(DUAL_INITIAL_LENGTH);
  return {
    title: pick(lang, "只改变 |v|，点积与投影谁变？", "Change only |v|: which one changes?"),
    takeaway: pick(
      lang,
      `与单位向量 v̂ 作点积 w·v̂ 就是 w 在 v̂ 方向上的有向投影，本图中恒为 ${fmtNumber(r.projection)}；把方向向量放大到 v = |v|v̂ 后，点积 v·w = |v|(w·v̂) 随 |v| 等比例变化，单位方向上的投影不变。`,
      `Dotting with the unit vector v̂ gives the directed projection of w, which stays ${fmtNumber(r.projection)} here. Scaling the direction vector to v = |v|v̂ scales the dot product v·w = |v|(w·v̂) with |v|, while the projection onto the unit direction is unchanged.`,
    ),
    rows: [
      [
        pick(lang, "单位方向 v̂", "Unit direction v̂"),
        DUAL_U_FRACTION,
        pick(lang, "方向固定，|v̂| = 1，只改变 |v|", "Direction fixed, |v̂| = 1; only |v| changes"),
      ],
      [
        pick(lang, "投影方向向量 v", "Projection direction vector v"),
        pick(lang, `v = ${fmtVec(r.v)}，|v| = ${fmtNumber(r.length)}`, `v = ${fmtVec(r.v)}, |v| = ${fmtNumber(r.length)}`),
        pick(lang, "v = |v|v̂", "v = |v|v̂"),
      ],
      [
        pick(lang, "单位方向上的有向投影 w·v̂", "Directed projection w·v̂"),
        fmtNumber(r.projection),
        pick(
          lang,
          `w = ${fmtVec(DUAL_W)}，w·v̂ = ${fmtNumber(r.projection)}，不随 |v| 改变`,
          `w = ${fmtVec(DUAL_W)}; w·v̂ = ${fmtNumber(r.projection)} does not depend on |v|`,
        ),
      ],
      [
        pick(lang, "点积 v·w = |v|(w·v̂)", "Dot product v·w = |v|(w·v̂)"),
        fmtNumber(r.dot),
        pick(
          lang,
          `${fmtNumber(r.length)} × ${fmtNumber(r.projection)}，随 |v| 等比例变化`,
          `${fmtNumber(r.length)} × ${fmtNumber(r.projection)}; scales in proportion to |v|`,
        ),
      ],
    ],
  };
}

function dotSnapshot(context: SceneContext, lang: SnapshotLang): SnapshotBody | undefined {
  const variant = resolveDotVariant(context);
  if (!variant || !dotSupportsLang(variant, lang)) return undefined;
  return variant === "textbook" ? dotTextbookSnapshot(lang) : dotDualitySnapshot(lang);
}

// ---------- quadric-slices ----------

function radiusText(section: QuadricSection): string {
  if (section.kind === "ellipse") {
    const r = section.rx;
    const rounded = Math.round(r);
    if (Math.abs(r - rounded) < 1e-9) return `r = ${rounded}`;
    return `r = √${fmtNumber(r * r, 2)} ≈ ${r.toFixed(2)}`;
  }
  return "";
}

function quadricSnapshot(lang: SnapshotLang): SnapshotBody {
  const zs = [0, 0.5, 1, 1.5];
  const rows = zs.map((z) => {
    const row = quadricCompare(z);
    const zLabel = `z₀ = ${fmtNumber(z, 1)}`;
    const oneText =
      row.one.kind === "ellipse"
        ? pick(lang, `单叶：椭圆，${radiusText(row.one)}${z === 0 ? "（细腰）" : ""}`, `One sheet: ellipse, ${radiusText(row.one)}${z === 0 ? " (waist)" : ""}`)
        : pick(lang, "单叶：无截线", "One sheet: no section");
    const twoText =
      row.two.kind === "ellipse"
        ? pick(lang, `双叶：椭圆，${radiusText(row.two)}`, `Two sheets: ellipse, ${radiusText(row.two)}`)
        : row.two.kind === "point"
          ? pick(lang, `双叶：退化点 (0, 0, ${fmtNumber(row.two.z)})`, `Two sheets: degenerate point (0, 0, ${fmtNumber(row.two.z)})`)
          : pick(lang, "双叶：空截面（|z₀| < 1）", "Two sheets: empty section (|z₀| < 1)");
    return [zLabel, oneText, twoText];
  });
  return {
    title: pick(lang, "截平面上下移动，双曲面的截线怎样变？", "How do hyperboloid sections change as the cutting plane moves?"),
    takeaway: pick(
      lang,
      "用 z = z₀ 截（取 a = b = c = 1）：单叶双曲面 x² + y² − z² = 1 对所有 z₀ 都截得椭圆，z₀ = 0 时腰最细；双叶双曲面 x² + y² − z² = −1 在 |z₀| < 1 时为空截面，|z₀| = 1 时退化为点 (0, 0, ±1)，|z₀| > 1 时才截得椭圆。",
      "Cut by z = z₀ (with a = b = c = 1): the one-sheet hyperboloid x² + y² − z² = 1 gives an ellipse for every z₀, narrowest at the waist z₀ = 0; the two-sheet hyperboloid x² + y² − z² = −1 gives an empty section for |z₀| < 1, a degenerate point (0, 0, ±1) at |z₀| = 1, and an ellipse only for |z₀| > 1.",
    ),
    rows,
  };
}

export function geometrySnapshot(scene: string, context: SceneContext, lang: string): SceneSnapshot | undefined {
  const language = toLang(lang);
  if (!language || !context) return undefined;
  let body: SnapshotBody | undefined;
  if (scene === BASIS_SCENE_ID) body = basisSnapshot(context, language);
  else if (scene === DOT_SCENE_ID) body = dotSnapshot(context, language);
  else if (scene === QUADRIC_SCENE_ID) {
    if (resolveQuadricContext(context) && quadricSupportsLang(language)) body = quadricSnapshot(language);
  }
  if (!body) return undefined;
  const { title, takeaway, rows } = body;
  return { scene, title, takeaway, rows };
}
