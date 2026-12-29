import { workedExample } from "./scene-examples";
import { studyFences } from "./study-fences";
import { instanceKey } from "@/components/interactive/scene-source";
import type { SceneContext, SceneSnapshot } from "@/components/interactive/types";
import { comparePasses } from "@/components/interactive/scenes/knapsack-order-model";

// This file is used only by the chapter page. Do not move lesson inputs into the browser registry.
export function buildSceneSnapshots(context: SceneContext, lang: string, markdown: string) {
  if (!markdown.includes("interactive")) return;
  const snapshots: Record<string, SceneSnapshot> = {};
  for (const { spec, start } of studyFences(markdown.split(/\r?\n/))) {
    if (!spec) continue;
    const { scene } = spec;
    const key = instanceKey(context, lang, scene, start + 1);
    const example = workedExample(scene, context, lang);
    if (example) snapshots[key] = example;
    if (scene === "knapsack-order" && context.book === "campus-cpp-programming" && context.chapter === "23-oj-final-review-02") {
      const jobs = [{ id: "A", weight: 2, value: 3 }, { id: "B", weight: 3, value: 4 }];
      snapshots[key] = {
        scene, jobs, comparison: comparePasses(6, jobs),
        title: "同一格，读的是哪一轮？",
        takeaway: "倒序读到上轮的 3 元，写入 7 元。正序读到本轮的 4 元，重复选 B 得到 8 元。",
        alt: "容量 6 加入 B 时，倒序从 A 读 3 得 7，正序从 B 读 4 得 8，重复使用了 B。 / At 6 GB the descending pass adds B to A for 7. The ascending pass counts B twice for 8.",
      };
    }
  }
  return snapshots;
}
