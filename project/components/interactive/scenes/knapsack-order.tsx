"use client";

import { useLayoutEffect, useState } from "react";
import type { SceneComponentProps } from "../types";
import { KnapsackView } from "../knapsack-view";
import { comparePasses } from "./knapsack-order-model";

export function KnapsackOrderScene({ snapshot, onFirstFrame }: SceneComponentProps) {
  const [target, setTarget] = useState(6);
  useLayoutEffect(() => { onFirstFrame?.(); }, [onFirstFrame]);
  const jobs = snapshot?.jobs ?? [{id:"A", weight:2, value:1}, {id:"B", weight:3, value:2}];
  return <KnapsackView steps={comparePasses(target, jobs)} jobs={jobs} select={setTarget} />;
}
