// Server-only snapshots for the four physics scenes.
// The chapter page calls physicsSnapshot() when building authorized RSC props;
// the client bundle only receives the resulting plain data. Every row is
// derived from the same pure model that drives the interactive component, and
// the static rows stay readable when scripts never load.
import type { SceneContext, SceneSnapshot } from "../components/interactive/types";
import { initialWalk, walkSummary } from "../components/interactive/scenes/motion-trace-model";
import { WORK_AREA, workSummary } from "../components/interactive/scenes/work-area-model";
import { SLIT, domainHalfWidthMm, slitSummary } from "../components/interactive/scenes/slit-width-model";
import { polarizerSummary, transmissionAt } from "../components/interactive/scenes/polarizer-angle-model";

const SCENE_BY_CHAPTER: Record<string, string> = {
  "campus-basic-physics/01-kinematics": "motion-trace",
  "campus-basic-physics/04-work-and-energy": "work-area",
  "campus-basic-physics/23-diffraction": "slit-width",
  "campus-basic-physics/24-polarization": "polarizer-angle",
};

type Language = "zh" | "en";

const MINUS = "\u2212";

function num(value: number, digits = 2): string {
  const rounded = Number(value.toFixed(digits));
  let text = rounded.toFixed(digits);
  if (text.includes(".")) text = text.replace(/\.?0+$/, "");
  return (text === "-0" || text === "" ? "0" : text).replace("-", MINUS);
}

function signed(value: number, digits = 2): string {
  if (Math.abs(value) < 1e-12) return "0";
  const body = num(Math.abs(value), digits);
  return value > 0 ? `+${body}` : `${MINUS}${body}`;
}

function fixed(value: number, digits: number): string {
  return value.toFixed(digits).replace("-", MINUS);
}

function languageOf(lang: string): Language | undefined {
  if (/^zh(?:-|$)/i.test(lang)) return "zh";
  if (/^en(?:-|$)/i.test(lang)) return "en";
  return undefined;
}

function motionTraceSnapshot(language: Language): SceneSnapshot {
  const walk = walkSummary(initialWalk());
  const out = walk.vertices.length >= 2 ? walk.vertices[1] : 0;
  const distance = num(walk.distance);
  const backAtStart = num(walk.magnitude);
  if (language === "zh") {
    return {
      scene: "motion-trace",
      title: "走出再返回：位移与路程",
      takeaway: `位移只由初、末位置决定，回到起点即为零；路程累计实际走过的距离，原路返回后仍为 ${distance} m。`,
      rows: [
        ["运动过程", `0 → +${num(out)} m → 0`, `向 +x 走到 ${num(out)} m，再原路返回起点`],
        ["位移 Δx", `${backAtStart} m（回到起点）`, "位移是矢量，只看初、末位置，与路径无关"],
        ["路程 s", `${distance} m = ${num(out)} m + ${num(out)} m`, "路程是标量，累计实际走过的距离"],
        ["两者关系", `s = ${distance} m > |Δx| = ${backAtStart} m`, "只有单向直线运动取等号；往返时路程更大"],
      ],
    };
  }
  return {
    scene: "motion-trace",
    title: "Out and Back: Displacement vs Distance",
    takeaway: `Displacement depends only on the start and end positions, so it is zero back at the origin; distance adds up every metre actually walked and is still ${distance} m.`,
    rows: [
      ["Motion", `0 → +${num(out)} m → 0`, `Walk to ${num(out)} m along +x, then return to the start`],
      ["Displacement Δx", `${backAtStart} m (back at the start)`, "Displacement is a vector fixed by the start and end positions only"],
      ["Distance s", `${distance} m = ${num(out)} m + ${num(out)} m`, "Distance is a scalar that sums the path actually walked"],
      ["Relation", `s = ${distance} m > |Δx| = ${backAtStart} m`, "Equality needs one-way straight motion; going back adds distance"],
    ],
  };
}

function workAreaSnapshot(language: Language): SceneSnapshot {
  const full = workSummary(WORK_AREA.defaultB);
  const stop = workSummary(WORK_AREA.zeroAt);
  const pos = signed(full.positive);
  const neg = signed(full.negative);
  const total = signed(full.total);
  const zero = num(WORK_AREA.zeroAt);
  if (language === "zh") {
    return {
      scene: "work-area",
      title: "力—位置图下的有向面积",
      takeaway: `F–x 图线与 x 轴之间的有向面积就是功：轴下为负、轴上为正。从 0 到 ${num(full.b)} m 时 ${pos} J 与 ${neg} J 等量相消，总功为零。`,
      rows: [
        ["力函数", `F(x) = 2x ${MINUS} 6 N，x 从 0 到 ${num(full.b)} m`, `x = ${zero} m 处 F = 0，是正、负功的分界`],
        ["负功面积", `${neg} J（x 从 0 到 ${zero} m 的轴下面积）`, `F < 0，力与位移反向，做负功`],
        ["正功面积", `${pos} J（x 从 ${zero} 到 ${num(full.b)} m 的轴上面积）`, `F > 0，力与位移同向，做正功`],
        ["总功", `W = ${pos} J + (${neg} J) = ${total} J`, `两段面积等量相消；终点拖到 ${zero} m 时 W = ${signed(stop.total)} J`],
      ],
    };
  }
  return {
    scene: "work-area",
    title: "Signed Area Under the Force–Position Graph",
    takeaway: `The signed area between the F–x line and the x-axis is the work: below the axis is negative, above is positive. From 0 to ${num(full.b)} m the ${pos} J and ${neg} J areas cancel exactly, so the total work is zero.`,
    rows: [
      ["Force law", `F(x) = 2x ${MINUS} 6 N for x from 0 to ${num(full.b)} m`, `F = 0 at x = ${zero} m, the boundary between negative and positive work`],
      ["Negative area", `${neg} J (below the axis, x from 0 to ${zero} m)`, "F < 0: the force opposes the displacement and does negative work"],
      ["Positive area", `${pos} J (above the axis, x from ${zero} to ${num(full.b)} m)`, "F > 0: the force points with the displacement and does positive work"],
      ["Total work", `W = ${pos} J + (${neg} J) = ${total} J`, `The two areas cancel; stopping the end at ${zero} m gives W = ${signed(stop.total)} J`],
    ],
  };
}

function slitWidthSnapshot(language: Language): SceneSnapshot {
  const base = slitSummary(SLIT.defaultAUm);
  const narrow = slitSummary(SLIT.aMinUm);
  const wide = slitSummary(SLIT.aMaxUm);
  const domain = num(domainHalfWidthMm(), 1);
  const a = base.aMm.toFixed(3);
  const theta = num(base.thetaDarkDeg, 3);
  const y = fixed(base.yFirstDarkMm, 2);
  const width = fixed(base.centralWidthMm, 2);
  const narrowTheta = num(narrow.thetaDarkDeg, 2);
  const wideWidth = fixed(wide.centralWidthMm, 2);
  const nearY = fixed(base.yNearApproxMm, 2);
  const nearWidth = fixed(base.centralWidthNearMm, 2);
  const errorPct = base.nearAxisErrorPct.toFixed(3);
  if (language === "zh") {
    return {
      scene: "slit-width",
      title: "缩小缝宽：一级暗纹与中央亮纹",
      takeaway: `波长与焦距固定时，缝宽 a 越小，一级暗纹角 θ₁ 与屏上位置 y₁ 越向外移，中央亮纹随之变宽；近轴公式只在 ±${SLIT.domainDeg}° 有效角域内适用。`,
      rows: [
        ["固定条件", `λ = ${SLIT.lambdaNm} nm，f = ${SLIT.focalM.toFixed(2)} m，有效角域 |θ| ≤ ${SLIT.domainDeg}°`, "只改变缝宽 a；近轴下 sinθ ≈ tanθ ≈ θ"],
        ["一级暗纹", `a = ${a} mm：θ₁ = ${theta}°，y₁ = f·tanθ₁ ≈ ${y} mm`, "暗纹由 a sinθ₁ = ±λ 决定，一级暗纹夹住中央亮纹"],
        ["中央亮纹", `线宽度 Δy = 2y₁ ≈ ${width} mm（近轴值 ${nearWidth} mm，相差 ${errorPct}%）`, `a 缩小一半，y₁ 与 Δy 约变为 2 倍；近轴 y₁ ≈ ${nearY} mm`],
        ["边界提示", `a = ${narrow.aMm.toFixed(3)} mm 时 θ₁ ≈ ${narrowTheta}°，一级暗纹超出 ±${SLIT.domainDeg}° 有效角域`, `a = ${wide.aMm.toFixed(3)} mm 时 Δy ≈ ${wideWidth} mm（屏半宽 ±${domain} mm）；缝越宽衍射越弱`],
      ],
    };
  }
  return {
    scene: "slit-width",
    title: "Narrowing the Slit: First Dark Fringe and Central Maximum",
    takeaway: `With wavelength and focal length fixed, a narrower slit pushes the first dark fringe outward and widens the central maximum; the paraxial formula only holds inside the ±${SLIT.domainDeg}° valid angular domain.`,
    rows: [
      ["Fixed setup", `λ = ${SLIT.lambdaNm} nm, f = ${SLIT.focalM.toFixed(2)} m, valid angular domain |θ| ≤ ${SLIT.domainDeg}°`, "Only the slit width a changes; near the axis sinθ ≈ tanθ ≈ θ"],
      ["First dark fringe", `a = ${a} mm: θ₁ = ${theta}°, y₁ = f·tanθ₁ ≈ ${y} mm`, "Dark fringes satisfy a sinθ₁ = ±λ; the first pair brackets the central maximum"],
      ["Central maximum", `Line width Δy = 2y₁ ≈ ${width} mm (paraxial ${nearWidth} mm, off by ${errorPct}%)`, `Halving a roughly doubles y₁ and Δy; paraxial y₁ ≈ ${nearY} mm`],
      ["Boundary", `At a = ${narrow.aMm.toFixed(3)} mm, θ₁ ≈ ${narrowTheta}° lies outside the ±${SLIT.domainDeg}° domain`, `At a = ${wide.aMm.toFixed(3)} mm, Δy ≈ ${wideWidth} mm (screen half-width ±${domain} mm); wider slits diffract less`],
    ],
  };
}

function polarizerAngleSnapshot(language: Language): SceneSnapshot {
  const base = polarizerSummary(45);
  const cos = base.cosAlpha.toFixed(3);
  const sin = base.sinAlpha.toFixed(3);
  const ratio = transmissionAt(base.alphaDeg).toFixed(2);
  if (language === "zh") {
    return {
      scene: "polarizer-angle",
      title: "旋转检偏器：光强按 cos²α 变化",
      takeaway: `检偏器只让入射振幅沿透振轴的分量 E₀cosα 透过，光强 I = I₀cos²α：夹角 0° 全强、45° 半强、90° 全暗。`,
      rows: [
        ["入射光", "线偏振光，光强 I₀，偏振方向固定（0°）", "入射光保持不变，只旋转检偏器"],
        ["夹角 α", `检偏器透振轴与入射偏振方向成 ${base.alphaDeg}°`, "α 取两方向之间的夹角，范围 0°～90°"],
        ["透过振幅", `E∥ = E₀ cos ${base.alphaDeg}° ≈ ${cos} E₀`, `被吸收分量 E⊥ = E₀ sin ${base.alphaDeg}° ≈ ${sin} E₀`],
        ["出射光强", `I = I₀ cos² ${base.alphaDeg}° = ${ratio} I₀（半强）`, `α = 0° 全强 I₀；α = 90° 全暗 0（消光）`],
      ],
    };
  }
  return {
    scene: "polarizer-angle",
    title: "Rotating the Analyzer: Malus's Law",
    takeaway: "The analyzer transmits only the amplitude component E₀cosα along its transmission axis, so I = I₀cos²α: full at 0°, half at 45°, and zero at 90°.",
    rows: [
      ["Incident light", "Linearly polarized light, intensity I₀, fixed polarization (0°)", "The incident beam stays fixed; only the analyzer rotates"],
      ["Angle α", `The analyzer's transmission axis is at ${base.alphaDeg}° to the incident polarization`, "α is the angle between the two directions, from 0° to 90°"],
      ["Transmitted amplitude", `E∥ = E₀ cos ${base.alphaDeg}° ≈ ${cos} E₀`, `The absorbed component is E⊥ = E₀ sin ${base.alphaDeg}° ≈ ${sin} E₀`],
      ["Output intensity", `I = I₀ cos² ${base.alphaDeg}° = ${ratio} I₀ (half)`, `α = 0° gives full I₀; α = 90° gives zero (extinction)`],
    ],
  };
}

/**
 * Server-side, pure snapshot builder for the four E1 physics scenes.
 * Returns undefined unless the scene is the one assigned to this book/chapter.
 */
export function physicsSnapshot(scene: string, context: SceneContext, lang: string): SceneSnapshot | undefined {
  if (!scene || !context || typeof context.book !== "string" || typeof context.chapter !== "string") return undefined;
  if (SCENE_BY_CHAPTER[`${context.book}/${context.chapter}`] !== scene) return undefined;
  const language = languageOf(lang);
  if (!language) return undefined;
  switch (scene) {
    case "motion-trace":
      return motionTraceSnapshot(language);
    case "work-area":
      return workAreaSnapshot(language);
    case "slit-width":
      return slitWidthSnapshot(language);
    case "polarizer-angle":
      return polarizerAngleSnapshot(language);
    default:
      return undefined;
  }
}
