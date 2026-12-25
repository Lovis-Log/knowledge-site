import type {
  Book,
  BookDiscipline,
  CourseRelation,
  CourseRelationKind,
  GraphDomain,
  GraphNodeConfig,
  GraphTrack,
} from "@/content/types";
import { bookTitle } from "@/lib/book-titles";

export type { BookDiscipline, GraphDomain, GraphNodeConfig, GraphTrack };
export type DisciplineKey = "all" | BookDiscipline;

export interface GraphPositionedNode {
  id: string;
  book: Book;
  domain: "math" | "csai" | "other";
  track: GraphTrack;
  hub: boolean;
  labelZh: string;
  labelEn: string;
  x: number;
  y: number;
  px: number;
  py: number;
}

export interface GraphRoutedEdge {
  from: string;
  to: string;
  kind: CourseRelationKind;
  d: string;
  len: number;
  distant: boolean;
}

export interface GraphCanvasSpec {
  width: number;
  height: number;
  stages: Array<{ zh: string; en: string }>;
  dividers: Array<{ yPct: number }>;
  bandTags: Array<{ topPct: number; zh: string; en: string }>;
  showStageColumns: boolean;
}

export const GRAPH_CANVAS_W = 1160;

export const DISCIPLINE_OPTIONS: ReadonlyArray<{ id: DisciplineKey; zh: string; en: string }> = [
  { id: "all", zh: "全部领域", en: "All fields" },
  { id: "math", zh: "数学与物理", en: "Math & Physics" },
  { id: "cs", zh: "计算机基础", en: "Computer Science" },
  { id: "ai", zh: "AI 与智能体", en: "AI & Agents" },
  { id: "other", zh: "工程与精选阅读", en: "Engineering & Curated" },
];

export function getBookDiscipline(
  book: Pick<Book, "slug" | "category">,
  graphNodes: readonly GraphNodeConfig[] = [],
): BookDiscipline {
  const configured = graphNodes.find((node) => node.slug === book.slug);
  if (configured) return configured.discipline;
  if (book.category === "mathematics") return "math";
  if (book.category === "computer-science") return "cs";
  if (book.category === "ai-era") return "ai";
  return "other";
}

export function getGraphCanvasSpec(domain: GraphDomain): GraphCanvasSpec {
  if (domain === "math") {
    return {
      width: GRAPH_CANVAS_W,
      height: 600,
      showStageColumns: true,
      stages: [
        { zh: "校内数理基础", en: "Campus Foundations" },
        { zh: "几何直觉 (3B1B)", en: "Visual Intuition (3B1B)" },
        { zh: "严谨深化与建模", en: "Rigorous & Modeling" },
      ],
      dividers: [],
      bandTags: [],
    };
  }
  if (domain === "csai") {
    return {
      width: GRAPH_CANVAS_W,
      height: 620,
      showStageColumns: true,
      stages: [
        { zh: "编程与离散基础", en: "Programming & Discrete" },
        { zh: "核心理论与大模型", en: "Core CS & LLMs" },
        { zh: "智能体与工程实践", en: "Agents & Engineering" },
      ],
      dividers: [],
      bandTags: [],
    };
  }
  if (domain === "other") {
    return {
      width: GRAPH_CANVAS_W,
      height: 290,
      showStageColumns: false,
      stages: [],
      dividers: [],
      bandTags: [{ topPct: 6, zh: "其他 · 独立书目（无连线）", en: "OTHER · STANDALONE" }],
    };
  }
  return {
    width: GRAPH_CANVAS_W,
    height: 1180,
    showStageColumns: true,
    stages: [
      { zh: "地基 / 校内课程", en: "Foundations" },
      { zh: "直觉与核心原理", en: "Intuition & Theory" },
      { zh: "深化与工程应用", en: "Depth & Systems" },
    ],
    dividers: [{ yPct: 43 }, { yPct: 85.8 }],
    bandTags: [
      { topPct: 1.1, zh: "数学与物理脉络 · MATH", en: "MATH & PHYSICS" },
      { topPct: 44.2, zh: "CS & AI 脉络", en: "CS & AI" },
      { topPct: 86.9, zh: "其他 · 独立书目（无连线）", en: "OTHER · STANDALONE" },
    ],
  };
}

/** Obstacle-avoiding cubic Bezier router avoiding other course discs and label boxes. */
export function routeBezierAvoidingNodes(
  a: GraphPositionedNode,
  b: GraphPositionedNode,
  allNodes: readonly GraphPositionedNode[],
  width: number,
  height: number,
): string {
  const dx = b.px - a.px;
  const dy = b.py - a.py;
  const span = Math.max(76, Math.abs(dx) * 0.38);
  const dir = dx < 0 ? -1 : 1;
  const sideModes = Math.abs(dx) < 130 ? [-1, 1] : [0];
  let bestCost = Infinity;
  let bestPath = "";

  for (const bend of [0, 38, -38, 76, -76, 118, -118, 165, -165]) {
    for (const side of sideModes) {
      const c1x = a.px + (side || dir) * span;
      const c2x = b.px + (side || -dir) * span;
      const c1y = a.py + dy * 0.08 + bend;
      const c2y = b.py - dy * 0.08 + bend;
      let cost = Math.abs(bend) * 0.38 + (side ? 0.14 * Math.abs(dx) : 0);

      for (let step = 1; step < 36 && cost < bestCost; step++) {
        const t = step / 36;
        const mt = 1 - t;
        const x =
          mt * mt * mt * a.px +
          3 * mt * mt * t * c1x +
          3 * mt * t * t * c2x +
          t * t * t * b.px;
        const y =
          mt * mt * mt * a.py +
          3 * mt * mt * t * c1y +
          3 * mt * t * t * c2y +
          t * t * t * b.py;

        if (x < 18 || y < 14 || x > width - 18 || y > height - 18) cost += 500;
        for (const n of allNodes) {
          if (n === a || n === b) continue;
          const nx = x - n.px;
          const ny = y - n.py;
          if (Math.abs(nx) > 90 || ny < -52 || ny > 74) continue;
          const labelHalf = Math.max(n.labelZh.length * 8.5, n.labelEn.length * 4.5) + 14;
          if (ny > 26 && ny < 68 && Math.abs(nx) < labelHalf) cost += 90;
          const rad = n.hub ? 52 : 46;
          if (nx * nx + ny * ny < rad * rad) cost += 140;
        }
      }

      if (cost < bestCost) {
        bestCost = cost;
        bestPath = `M ${a.px.toFixed(1)} ${a.py.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${b.px.toFixed(1)} ${b.py.toFixed(1)}`;
      }
    }
  }

  return bestPath;
}

export function buildGraphLayout(
  books: readonly Book[],
  relations: readonly CourseRelation[],
  graphNodes: readonly GraphNodeConfig[],
  domain: GraphDomain,
): {
  spec: GraphCanvasSpec;
  nodes: GraphPositionedNode[];
  edges: GraphRoutedEdge[];
} {
  const baseSpec = getGraphCanvasSpec(domain);
  const bookBySlug = new Map(books.map((book) => [book.slug, book]));
  const configuredBySlug = new Map(graphNodes.map((node) => [node.slug, node]));

  const placed: GraphPositionedNode[] = [];
  const placedSlugs = new Set<string>();

  for (const layout of graphNodes) {
    const coords = layout.pos[domain];
    const book = bookBySlug.get(layout.slug);
    if (!coords || !book) continue;
    const title = bookTitle(book);
    const [x, y] = coords;
    placed.push({
      id: book.slug,
      book,
      domain: layout.domain,
      track: layout.track,
      hub: layout.hub,
      labelZh: layout.shortLabel?.zh ?? title.zh,
      labelEn: layout.shortLabel?.en ?? title.en,
      x,
      y,
      px: Math.round((x / 100) * baseSpec.width),
      py: Math.round((y / 100) * baseSpec.height),
    });
    placedSlugs.add(book.slug);
  }

  // Dynamically place any future unlisted books in the "other" standalone band.
  let spec = baseSpec;
  if (domain === "all" || domain === "other") {
    const extras = books.filter((book) => !placedSlugs.has(book.slug) && !configuredBySlug.has(book.slug));
    if (extras.length > 0) {
      const extraRows = Math.ceil(extras.length / 5);
      const extraHeight = extraRows * 124;
      const newHeight = baseSpec.height + extraHeight;
      const scaleY = baseSpec.height / newHeight;
      for (const node of placed) {
        node.y = Number((node.y * scaleY).toFixed(2));
        node.py = Math.round((node.y / 100) * newHeight);
      }
      spec = {
        ...baseSpec,
        height: newHeight,
        dividers: baseSpec.dividers.map((d) => ({ yPct: Number((d.yPct * scaleY).toFixed(2)) })),
        bandTags: baseSpec.bandTags.map((t) => ({ ...t, topPct: Number((t.topPct * scaleY).toFixed(2)) })),
      };
      extras.forEach((book, idx) => {
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        const rowCount = Math.min(5, extras.length - row * 5);
        const x = rowCount === 1 ? 50 : 12 + (col * 76) / (rowCount - 1);
        const py = baseSpec.height + 54 + row * 124;
        const y = Number(((py / newHeight) * 100).toFixed(2));
        const title = bookTitle(book);
        placed.push({
          id: book.slug,
          book,
          domain: "other",
          track: "other",
          hub: false,
          labelZh: title.zh,
          labelEn: title.en,
          x,
          y,
          px: Math.round((x / 100) * spec.width),
          py,
        });
      });
    }
  }

  const nodeMap = new Map(placed.map((n) => [n.id, n]));
  const rawEdges = relations.filter((edge) => {
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) return false;
    // Standalone "other" books never establish edges.
    if (a.domain === "other" || b.domain === "other") return false;
    return true;
  });

  const edges: GraphRoutedEdge[] = rawEdges.map((edge) => {
    const a = nodeMap.get(edge.from)!;
    const b = nodeMap.get(edge.to)!;
    const len = Math.hypot(a.px - b.px, a.py - b.py);
    return {
      ...edge,
      d: routeBezierAvoidingNodes(a, b, placed, spec.width, spec.height),
      len,
      distant: false,
    };
  });

  for (const edge of edges) {
    edge.distant =
      edge.len > 450 &&
      edges.some((other) => other.from === edge.from && other.len < edge.len) &&
      edges.some((other) => other.to === edge.to && other.len < edge.len);
  }

  return { spec, nodes: placed, edges };
}

/** First row holds up to 4 featured books; every subsequent row holds up to 5 books. */
export function chunkBooksFirstFourThenFive<T>(items: readonly T[]): T[][] {
  if (!items.length) return [];
  const rows: T[][] = [items.slice(0, 4)];
  for (let i = 4; i < items.length; i += 5) {
    rows.push(items.slice(i, i + 5));
  }
  return rows;
}
