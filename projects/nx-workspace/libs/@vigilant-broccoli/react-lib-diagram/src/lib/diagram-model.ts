export const DIAGRAM_NODE_COLOR = {
  DEFAULT: 'default',
  BLUE: 'blue',
  GREEN: 'green',
  AMBER: 'amber',
  ROSE: 'rose',
  VIOLET: 'violet',
} as const;

export type DiagramNodeColor =
  (typeof DIAGRAM_NODE_COLOR)[keyof typeof DIAGRAM_NODE_COLOR];

export type DiagramNode = {
  id: string;
  title: string;
  body?: string;
  color?: DiagramNodeColor;
};

export type DiagramEdge = {
  id: string;
  from: string;
  to: string;
  label?: string;
};

export type DiagramGraph = {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
};

export type DiagramLeveling = {
  levelByNodeId: Record<string, number>;
  // Node ids per level, in graph order within each level.
  levels: string[][];
  // Edges closing a cycle; skipped when computing levels.
  backEdgeIds: string[];
};

export const DIAGRAM_EDGE_ERROR = {
  MISSING_NODE: 'missing-node',
  SELF: 'self',
  DUPLICATE: 'duplicate',
} as const;

export type DiagramEdgeError =
  (typeof DIAGRAM_EDGE_ERROR)[keyof typeof DIAGRAM_EDGE_ERROR];

export const EMPTY_DIAGRAM_GRAPH: DiagramGraph = { nodes: [], edges: [] };

export const createDiagramId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const DFS_STATE = { VISITING: 1, DONE: 2 } as const;

const buildOutgoing = (graph: DiagramGraph, nodeIds: Set<string>) => {
  const outgoing = new Map<string, DiagramEdge[]>(
    graph.nodes.map(node => [node.id, []]),
  );
  graph.edges
    .filter(
      edge =>
        edge.from !== edge.to && nodeIds.has(edge.from) && nodeIds.has(edge.to),
    )
    .forEach(edge => outgoing.get(edge.from)?.push(edge));
  return outgoing;
};

// Iterative DFS so long chains cannot overflow the stack. Roots are visited
// first, then any node left unvisited (only reachable through a cycle), so the
// same graph always flags the same edges.
const findBackEdgeIds = (
  graph: DiagramGraph,
  outgoing: Map<string, DiagramEdge[]>,
) => {
  const hasIncoming = new Set(
    [...outgoing.values()].flat().map(edge => edge.to),
  );
  const startOrder = [
    ...graph.nodes.filter(node => !hasIncoming.has(node.id)),
    ...graph.nodes.filter(node => hasIncoming.has(node.id)),
  ];
  const state = new Map<string, number>();
  const backEdgeIds: string[] = [];

  startOrder.forEach(start => {
    if (state.has(start.id)) return;
    state.set(start.id, DFS_STATE.VISITING);
    const stack: { id: string; next: number }[] = [{ id: start.id, next: 0 }];
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      const edge = outgoing.get(frame.id)?.[frame.next];
      if (!edge) {
        state.set(frame.id, DFS_STATE.DONE);
        stack.pop();
        continue;
      }
      frame.next += 1;
      const targetState = state.get(edge.to);
      if (targetState === DFS_STATE.VISITING) {
        backEdgeIds.push(edge.id);
      } else if (targetState === undefined) {
        state.set(edge.to, DFS_STATE.VISITING);
        stack.push({ id: edge.to, next: 0 });
      }
    }
  });
  return backEdgeIds;
};

// A node's level is its longest-path distance from the roots, over the graph
// with back edges removed (which is acyclic, so Kahn's order always finishes).
export const computeDiagramLevels = (graph: DiagramGraph): DiagramLeveling => {
  const nodeIds = new Set(graph.nodes.map(node => node.id));
  const outgoing = buildOutgoing(graph, nodeIds);
  const backEdgeIds = findBackEdgeIds(graph, outgoing);
  const backEdges = new Set(backEdgeIds);
  const forwardEdges = [...outgoing.values()]
    .flat()
    .filter(edge => !backEdges.has(edge.id));

  const inDegree = new Map(graph.nodes.map(node => [node.id, 0]));
  forwardEdges.forEach(edge =>
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1),
  );
  const levelByNodeId: Record<string, number> = Object.fromEntries(
    graph.nodes.map(node => [node.id, 0]),
  );
  const queue = graph.nodes
    .filter(node => inDegree.get(node.id) === 0)
    .map(node => node.id);
  for (let index = 0; index < queue.length; index += 1) {
    const id = queue[index];
    (outgoing.get(id) ?? [])
      .filter(edge => !backEdges.has(edge.id))
      .forEach(edge => {
        levelByNodeId[edge.to] = Math.max(
          levelByNodeId[edge.to],
          levelByNodeId[id] + 1,
        );
        const remaining = (inDegree.get(edge.to) ?? 0) - 1;
        inDegree.set(edge.to, remaining);
        if (remaining === 0) queue.push(edge.to);
      });
  }

  const levelCount =
    graph.nodes.length === 0
      ? 0
      : Math.max(...Object.values(levelByNodeId)) + 1;
  const levels: string[][] = Array.from({ length: levelCount }, () => []);
  graph.nodes.forEach(node => levels[levelByNodeId[node.id]].push(node.id));

  return { levelByNodeId, levels, backEdgeIds };
};

export const validateDiagramEdge = (
  graph: DiagramGraph,
  from: string,
  to: string,
): DiagramEdgeError | null => {
  const nodeIds = new Set(graph.nodes.map(node => node.id));
  if (!nodeIds.has(from) || !nodeIds.has(to)) {
    return DIAGRAM_EDGE_ERROR.MISSING_NODE;
  }
  if (from === to) return DIAGRAM_EDGE_ERROR.SELF;
  if (graph.edges.some(edge => edge.from === from && edge.to === to)) {
    return DIAGRAM_EDGE_ERROR.DUPLICATE;
  }
  return null;
};

export const addDiagramNode = (
  graph: DiagramGraph,
  node: DiagramNode,
): DiagramGraph => ({ ...graph, nodes: [...graph.nodes, node] });

export const updateDiagramNode = (
  graph: DiagramGraph,
  id: string,
  changes: Partial<Omit<DiagramNode, 'id'>>,
): DiagramGraph => ({
  ...graph,
  nodes: graph.nodes.map(node =>
    node.id === id ? { ...node, ...changes } : node,
  ),
});

export const removeDiagramNode = (
  graph: DiagramGraph,
  id: string,
): DiagramGraph => ({
  nodes: graph.nodes.filter(node => node.id !== id),
  edges: graph.edges.filter(edge => edge.from !== id && edge.to !== id),
});

// Returns the graph unchanged when the edge is invalid; check
// validateDiagramEdge first to tell the user why.
export const addDiagramEdge = (
  graph: DiagramGraph,
  edge: DiagramEdge,
): DiagramGraph =>
  validateDiagramEdge(graph, edge.from, edge.to)
    ? graph
    : { ...graph, edges: [...graph.edges, edge] };

export const removeDiagramEdge = (
  graph: DiagramGraph,
  id: string,
): DiagramGraph => ({
  ...graph,
  edges: graph.edges.filter(edge => edge.id !== id),
});

export const getIncidentDiagramEdges = (graph: DiagramGraph, id: string) => ({
  incoming: graph.edges.filter(edge => edge.to === id),
  outgoing: graph.edges.filter(edge => edge.from === id),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isOptionalString = (value: unknown) =>
  value === undefined || typeof value === 'string';

const NODE_COLORS = new Set<unknown>(Object.values(DIAGRAM_NODE_COLOR));

const isDiagramNode = (value: unknown): value is DiagramNode =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.title === 'string' &&
  isOptionalString(value.body) &&
  (value.color === undefined || NODE_COLORS.has(value.color));

const isDiagramEdge = (value: unknown): value is DiagramEdge =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.from === 'string' &&
  typeof value.to === 'string' &&
  isOptionalString(value.label);

// Guards graphs read from storage or the network before rendering them.
export const isDiagramGraph = (value: unknown): value is DiagramGraph =>
  isRecord(value) &&
  Array.isArray(value.nodes) &&
  Array.isArray(value.edges) &&
  value.nodes.every(isDiagramNode) &&
  value.edges.every(isDiagramEdge);
