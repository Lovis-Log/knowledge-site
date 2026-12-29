// Server-only snapshot builder for the E2 analysis scenes (new 09–13 and reused 25–27).
// Page/server components call this with the real book/chapter keys; client scene modules
// only import their own generic model and never this file or any chapter content.
import type { SceneContext, SceneSnapshot } from "@/components/interactive/types";
import {
  DEFAULT_EPSILON_DELTA_STATE,
  epsilonDeltaSnapshot,
} from "@/components/interactive/scenes/epsilon-delta-model";
import {
  bisectBracketSnapshot,
  initialBracketState,
} from "@/components/interactive/scenes/bisect-bracket-model";
import {
  DEFAULT_MEAN_STATES,
  meanPresetFor,
  meanValueSnapshot,
} from "@/components/interactive/scenes/mean-value-model";
import {
  DEFAULT_NEWTON_STATE,
  newtonSnapshot,
} from "@/components/interactive/scenes/newton-steps-model";
import {
  DEFAULT_AREA_STATES,
  areaModeFor,
  areaRateSnapshot,
} from "@/components/interactive/scenes/area-rate-model";

type SnapshotLang = "zh" | "en";

function snapshotLang(lang: string): SnapshotLang {
  return typeof lang === "string" && lang.toLowerCase().startsWith("en") ? "en" : "zh";
}

export function analysisSnapshot(
  scene: string,
  context: SceneContext,
  lang: string,
): SceneSnapshot | undefined {
  const localized = snapshotLang(lang);
  switch (scene) {
    case "epsilon-delta":
      return epsilonDeltaSnapshot(DEFAULT_EPSILON_DELTA_STATE, localized);
    case "bisect-bracket":
      return bisectBracketSnapshot(initialBracketState("continuous"), localized);
    case "mean-value": {
      const preset = meanPresetFor(context);
      return meanValueSnapshot(DEFAULT_MEAN_STATES[preset], localized);
    }
    case "newton-steps":
      return newtonSnapshot(DEFAULT_NEWTON_STATE, localized);
    case "area-rate": {
      const mode = areaModeFor(context);
      return areaRateSnapshot(mode === "real-analysis" ? DEFAULT_AREA_STATES["real-analysis"] : DEFAULT_AREA_STATES.campus, localized);
    }
    default:
      return undefined;
  }
}
