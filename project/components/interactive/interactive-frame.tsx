"use client";

import type { CSSProperties, ReactNode } from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import type { BilingualText } from "./types";
import styles from "./interactive.module.css";

export interface InteractiveFrameProps {
  sceneId: string;
  title: BilingualText;
  badge?: BilingualText;
  headerControls?: ReactNode;
  toolbar?: ReactNode;
  probe?: ReactNode;
  readout?: ReactNode;
  inline?: boolean;
  announcement?: ReactNode;
  stageHeight?: number | "auto";
  mobileStageHeight?: number;
  children: ReactNode;
}

export function InteractiveFrame({
  sceneId,
  title,
  badge = { zh: "交互图示", en: "Interactive" },
  headerControls,
  toolbar,
  probe,
  readout,
  inline,
  announcement,
  stageHeight = 320,
  mobileStageHeight = 285,
  children,
}: InteractiveFrameProps) {
  const stageStyle = stageHeight === "auto" ? { height: "auto" } : {
    "--stage-h": `${stageHeight}px`,
    "--stage-h-mobile": `${mobileStageHeight}px`,
  } as CSSProperties;

  return (
    <figure
      className={styles.frame}
      data-inline={inline || undefined}
      data-interactive-scene={sceneId}
      data-highlight-ignore="true"
      {...uiLabel(title.zh, title.en)}
    >
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className={styles.badge}>
            <UiText zh={badge.zh} en={badge.en} />
          </span>
          <p className={styles.title}>
            <UiText zh={title.zh} en={title.en} />
          </p>
        </div>
        {headerControls ? <div className={styles.controls}>{headerControls}</div> : null}
      </div>

      {toolbar ? <div className={styles.toolbar}>{toolbar}</div> : null}

      <div className={styles.stage} style={stageStyle}>
        {children}
      </div>

      {probe || readout ? (
        <figcaption className={styles.footer}>
          <span className={styles.probe} aria-live={inline ? "off" : "polite"}>
            {probe}
          </span>
          {readout ? <span className={styles.readout}>{readout}</span> : null}
        </figcaption>
      ) : null}
      {inline && <span className={styles.srOnly} role="status">{announcement}</span>}
    </figure>
  );
}
