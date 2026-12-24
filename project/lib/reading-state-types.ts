export type ReadingProgressEntry = {
  book: string;
  chapter: string;
  resume: number;
  furthest: number;
  observedAt: number;
  lastReadAt: number;
};

export type HighlightView = "zh" | "en" | "translation";

export type ReadingHighlight = {
  id: string;
  view: HighlightView;
  start: number;
  quote: string;
  prefix: string;
  suffix: string;
  format?: 0 | 1;
};

export type ReadingHistoryBookCount = { book: string; count: number; latestAt: number };

export type ReadingHistoryPage = {
  account: string;
  items: ReadingProgressEntry[];
  next: string | null;
  total?: number;
  books?: ReadingHistoryBookCount[];
};

export type ReadingState = {
  account: string;
  progress: ReadingProgressEntry[];
  highlights: ReadingHighlight[];
};
