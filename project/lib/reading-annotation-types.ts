import type { HighlightView } from "./reading-state-types";

export type AnnotationAnchor = {
  view: HighlightView;
  start: number;
  quote: string;
  prefix: string;
  suffix: string;
  format: 1;
  heading?: string;
};

export type NewAnnotation = {
  id: string;
  anchor: AnnotationAnchor;
  excerpt: string;
  sourceVersion: string;
  markdown: string;
  title?: string;
};

export type ReadingAnnotation = NewAnnotation & {
  revision: number;
  createdAt: number;
  updatedAt: number;
};

export type AnnotationChange =
  | { action: "create"; annotation: NewAnnotation }
  | { action: "update"; id: string; revision: number; markdown: string; title?: string }
  | { action: "delete"; id: string; revision: number };

export const annotationEndpoint = "/api/reading-annotations";
export const annotationMarkdownLimit = 6000;
export const annotationTitleLimit = 120;
export const annotationBodyLimit = 16384;
