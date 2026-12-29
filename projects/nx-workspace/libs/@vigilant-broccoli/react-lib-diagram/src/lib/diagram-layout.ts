import { DiagramGraph, DiagramLeveling } from './diagram-model';

export const DIAGRAM_ORIENTATION = {
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
} as const;

export type DiagramOrientation =
  (typeof DIAGRAM_ORIENTATION)[keyof typeof DIAGRAM_ORIENTATION];

export const DIAGRAM_LAYOUT_SIZE = {
  NODE_WIDTH: 200,
  NODE_HEIGHT: 84,
  // Gap between levels, along the flow direction.
  LEVEL_GAP: 72,
  // Gap between siblings in the same level.
  SIBLING_GAP: 24,
  // Leaves room for back-edge loops drawn outside the cards.
  PADDING: 56,
} as const;

export type DiagramPoint = { x: number; y: number };

export type DiagramRect = DiagramPoint & { width: number; height: number };

export type DiagramLayout = {
  rectByNodeId: Record<string, DiagramRect>;
  width: number;
  height: number;
};

const average = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

// One top-down barycenter pass: each node sorts by the mean slot of its
// already-placed predecessors, which untangles most branch-and-merge shapes.
const orderLevels = (graph: DiagramGraph, leveling: DiagramLeveling) => {
  const backEdges = new Set(leveling.backEdgeIds);
  const predecessors = new Map<string, string[]>();
  graph.edges
    .filter(edge => !backEdges.has(edge.id))
    .forEach(edge =>
      predecessors.set(edge.to, [
        ...(predecessors.get(edge.to) ?? []),
        edge.from,
      ]),
    );
  const slotByNodeId = new Map<string, number>();
  return leveling.levels.map(level => {
    const keyed = level.map((id, index) => {
      const placed = (predecessors.get(id) ?? [])
        .map(from => slotByNodeId.get(from))
        .filter((slot): slot is number => slot !== undefined);
      return { id, key: placed.length > 0 ? average(placed) : index };
    });
    const ordered = [...keyed]
      .sort((a, b) => a.key - b.key)
      .map(({ id }) => id);
    const offset = (ordered.length - 1) / 2;
    ordered.forEach((id, index) => slotByNodeId.set(id, index - offset));
    return ordered;
  });
};

export const computeDiagramLayout = (
  graph: DiagramGraph,
  leveling: DiagramLeveling,
  orientation: DiagramOrientation,
): DiagramLayout => {
  const { NODE_WIDTH, NODE_HEIGHT, LEVEL_GAP, SIBLING_GAP, PADDING } =
    DIAGRAM_LAYOUT_SIZE;
  const isHorizontal = orientation === DIAGRAM_ORIENTATION.HORIZONTAL;
  const flowSize = isHorizontal ? NODE_WIDTH : NODE_HEIGHT;
  const crossSize = isHorizontal ? NODE_HEIGHT : NODE_WIDTH;
  const levels = orderLevels(graph, leveling);
  const widest = Math.max(0, ...levels.map(level => level.length));
  const crossExtent =
    widest * crossSize + Math.max(0, widest - 1) * SIBLING_GAP;
  const flowExtent =
    levels.length * flowSize + Math.max(0, levels.length - 1) * LEVEL_GAP;

  const rectByNodeId: Record<string, DiagramRect> = {};
  levels.forEach((level, levelIndex) => {
    const levelExtent =
      level.length * crossSize + (level.length - 1) * SIBLING_GAP;
    const crossStart = PADDING + (crossExtent - levelExtent) / 2;
    const flow = PADDING + levelIndex * (flowSize + LEVEL_GAP);
    level.forEach((id, index) => {
      const cross = crossStart + index * (crossSize + SIBLING_GAP);
      rectByNodeId[id] = {
        x: isHorizontal ? flow : cross,
        y: isHorizontal ? cross : flow,
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      };
    });
  });

  const contentWidth = isHorizontal ? flowExtent : crossExtent;
  const contentHeight = isHorizontal ? crossExtent : flowExtent;
  return {
    rectByNodeId,
    width: contentWidth + PADDING * 2,
    height: contentHeight + PADDING * 2,
  };
};

export type DiagramEdgeGeometry = {
  path: string;
  // Curve midpoint, where the edge label sits.
  mid: DiagramPoint;
};

const cubicMidpoint = (
  p0: DiagramPoint,
  p1: DiagramPoint,
  p2: DiagramPoint,
  p3: DiagramPoint,
): DiagramPoint => ({
  x: (p0.x + 3 * p1.x + 3 * p2.x + p3.x) / 8,
  y: (p0.y + 3 * p1.y + 3 * p2.y + p3.y) / 8,
});

const toGeometry = (
  p0: DiagramPoint,
  p1: DiagramPoint,
  p2: DiagramPoint,
  p3: DiagramPoint,
): DiagramEdgeGeometry => ({
  path: `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`,
  mid: cubicMidpoint(p0, p1, p2, p3),
});

// Forward edges leave the source's trailing side and enter the target's
// leading side. Edges pointing back (cycle edges) loop around the cards'
// outer side instead, so they never cut through the levels between.
export const computeDiagramEdgeGeometry = (
  from: DiagramRect,
  to: DiagramRect,
  orientation: DiagramOrientation,
): DiagramEdgeGeometry => {
  const isHorizontal = orientation === DIAGRAM_ORIENTATION.HORIZONTAL;
  const isForward = isHorizontal ? to.x > from.x : to.y > from.y;
  const loop = DIAGRAM_LAYOUT_SIZE.PADDING * 0.8;

  if (isHorizontal) {
    if (isForward) {
      const start = { x: from.x + from.width, y: from.y + from.height / 2 };
      const end = { x: to.x, y: to.y + to.height / 2 };
      const bend = Math.max(32, (end.x - start.x) / 2);
      return toGeometry(
        start,
        { x: start.x + bend, y: start.y },
        { x: end.x - bend, y: end.y },
        end,
      );
    }
    const start = { x: from.x + from.width / 2, y: from.y };
    const end = { x: to.x + to.width / 2, y: to.y };
    const top = Math.min(start.y, end.y) - loop;
    return toGeometry(start, { x: start.x, y: top }, { x: end.x, y: top }, end);
  }

  if (isForward) {
    const start = { x: from.x + from.width / 2, y: from.y + from.height };
    const end = { x: to.x + to.width / 2, y: to.y };
    const bend = Math.max(28, (end.y - start.y) / 2);
    return toGeometry(
      start,
      { x: start.x, y: start.y + bend },
      { x: end.x, y: end.y - bend },
      end,
    );
  }
  const start = { x: from.x, y: from.y + from.height / 2 };
  const end = { x: to.x, y: to.y + to.height / 2 };
  const left = Math.min(start.x, end.x) - loop;
  return toGeometry(start, { x: left, y: start.y }, { x: left, y: end.y }, end);
};
