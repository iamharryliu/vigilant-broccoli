'use client';

import {
  PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '@vigilant-broccoli/react-lib';
import {
  DIAGRAM_NODE_COLOR,
  DiagramEdge,
  DiagramGraph,
  DiagramLeveling,
  DiagramNode,
} from './diagram-model';
import {
  DIAGRAM_ORIENTATION,
  DiagramOrientation,
  DiagramRect,
  computeDiagramEdgeGeometry,
  computeDiagramLayout,
} from './diagram-layout';
import { DIAGRAM_COPY, DIAGRAM_NODE_ACCENT_CLASS } from './diagram.consts';

const MOUSE_POINTER = 'mouse';
const DRAG_THRESHOLD_PX = 4;

const EDGE_TONE = {
  DEFAULT: 'default',
  ACTIVE: 'active',
  CYCLE: 'cycle',
} as const;

type EdgeTone = (typeof EDGE_TONE)[keyof typeof EDGE_TONE];

const EDGE_TONE_CLASS: Record<EdgeTone, string> = {
  [EDGE_TONE.DEFAULT]: 'text-[var(--gray-9)]',
  [EDGE_TONE.ACTIVE]: 'text-blue-500',
  [EDGE_TONE.CYCLE]: 'text-amber-500',
};

const GRID_STYLE = {
  backgroundImage: 'radial-gradient(var(--gray-a5) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
};

// Mouse users drag the background to pan; touch keeps native scrolling.
const useDragToPan = () => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    moved: boolean;
  } | null>(null);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== MOUSE_POINTER || event.button !== 0) return;
    const element = ref.current;
    if (!element) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      left: element.scrollLeft,
      top: element.scrollTop,
      moved: false,
    };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const element = ref.current;
    const start = drag.current;
    if (!element || !start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    start.moved = true;
    element.scrollLeft = start.left - dx;
    element.scrollTop = start.top - dy;
  };
  // Reports whether the gesture was a pan, so the click that ends it is ignored.
  const endDrag = () => {
    const moved = drag.current?.moved ?? false;
    drag.current = null;
    return moved;
  };
  return { ref, onPointerDown, onPointerMove, endDrag };
};

const ArrowMarker = ({ id, tone }: { id: string; tone: EdgeTone }) => (
  <marker
    id={id}
    viewBox="0 0 10 10"
    refX="9"
    refY="5"
    // Fixed size, so thicker highlighted strokes keep the same arrowhead.
    markerUnits="userSpaceOnUse"
    markerWidth="11"
    markerHeight="11"
    orient="auto-start-reverse"
    className={EDGE_TONE_CLASS[tone]}
  >
    <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
  </marker>
);

const NodeCard = ({
  node,
  rect,
  isSelected,
  isDimmed,
  onHover,
  onSelect,
}: {
  node: DiagramNode;
  rect: DiagramRect;
  isSelected: boolean;
  isDimmed: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onPointerEnter={event =>
      event.pointerType === MOUSE_POINTER && onHover(node.id)
    }
    onPointerLeave={() => onHover(null)}
    onClick={event => {
      event.stopPropagation();
      onSelect(node.id);
    }}
    style={{
      left: rect.x,
      top: rect.y,
      width: rect.width,
      height: rect.height,
    }}
    className={cn(
      'absolute flex cursor-pointer overflow-hidden rounded-xl border border-border bg-card p-0 text-left text-foreground shadow-sm transition-[box-shadow,opacity,transform] duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
      isSelected && 'shadow-md ring-2 ring-blue-500',
      isDimmed && 'shadow-none',
    )}
  >
    {/* Dims the contents, not the card, so edges behind stay hidden. */}
    <span
      aria-hidden
      className={cn(
        'w-1.5 shrink-0 transition-opacity',
        DIAGRAM_NODE_ACCENT_CLASS[node.color ?? DIAGRAM_NODE_COLOR.DEFAULT],
        isDimmed && 'opacity-40',
      )}
    />
    <span
      className={cn(
        'flex min-w-0 flex-1 flex-col gap-1 px-3 py-2.5 transition-opacity',
        isDimmed && 'opacity-50',
      )}
    >
      <span className="line-clamp-1 text-sm font-semibold">{node.title}</span>
      {node.body && (
        <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">
          {node.body}
        </span>
      )}
    </span>
  </button>
);

const edgeTone = (
  edge: DiagramEdge,
  activeId: string | null,
  backEdges: Set<string>,
): EdgeTone => {
  if (activeId && (edge.from === activeId || edge.to === activeId)) {
    return EDGE_TONE.ACTIVE;
  }
  return backEdges.has(edge.id) ? EDGE_TONE.CYCLE : EDGE_TONE.DEFAULT;
};

export const DiagramCanvas = ({
  graph,
  leveling,
  orientation,
  selectedNodeId,
  onSelectNode,
  className,
}: {
  graph: DiagramGraph;
  leveling: DiagramLeveling;
  orientation: DiagramOrientation;
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
  className?: string;
}) => {
  const markerPrefix = useId().replace(/:/g, '');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const pan = useDragToPan();
  const scrollRef = pan.ref;
  const layout = useMemo(
    () => computeDiagramLayout(graph, leveling, orientation),
    [graph, leveling, orientation],
  );
  // Start at level 0, scrolled to the middle of the cross axis where levels
  // are centered; only on orientation changes, so edits keep the user's scroll.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const middle = (size: number, viewport: number) => (size - viewport) / 2;
    element.scrollTo(
      orientation === DIAGRAM_ORIENTATION.HORIZONTAL
        ? {
            left: 0,
            top: middle(element.scrollHeight, element.clientHeight),
          }
        : { left: middle(element.scrollWidth, element.clientWidth), top: 0 },
    );
  }, [orientation, scrollRef]);
  const backEdges = useMemo(
    () => new Set(leveling.backEdgeIds),
    [leveling.backEdgeIds],
  );
  const activeId = hoveredNodeId ?? selectedNodeId;
  const neighborIds = useMemo(() => {
    if (!activeId) return null;
    const ids = new Set([activeId]);
    graph.edges.forEach(edge => {
      if (edge.from === activeId) ids.add(edge.to);
      if (edge.to === activeId) ids.add(edge.from);
    });
    return ids;
  }, [activeId, graph.edges]);

  const edges = graph.edges.flatMap(edge => {
    const from = layout.rectByNodeId[edge.from];
    const to = layout.rectByNodeId[edge.to];
    if (!from || !to || edge.from === edge.to) return [];
    const tone = edgeTone(edge, activeId, backEdges);
    return [
      {
        edge,
        tone,
        geometry: computeDiagramEdgeGeometry(from, to, orientation),
      },
    ];
  });
  // Active edges paint last so they sit above the rest.
  const sortedEdges = [...edges].sort(
    (a, b) =>
      Number(a.tone === EDGE_TONE.ACTIVE) - Number(b.tone === EDGE_TONE.ACTIVE),
  );

  if (graph.nodes.length === 0) {
    return (
      <div
        style={GRID_STYLE}
        className={cn(
          'flex min-h-48 items-center justify-center rounded-xl border border-dashed border-border bg-[var(--gray-2)] p-6 text-sm text-muted-foreground',
          className,
        )}
      >
        {DIAGRAM_COPY.EMPTY}
      </div>
    );
  }

  return (
    <div
      ref={pan.ref}
      onPointerDown={pan.onPointerDown}
      onPointerMove={pan.onPointerMove}
      onClick={() => {
        if (!pan.endDrag()) onSelectNode(null);
      }}
      onPointerLeave={() => pan.endDrag()}
      style={GRID_STYLE}
      className={cn(
        'relative max-h-[70vh] cursor-grab overflow-auto overscroll-contain rounded-xl border border-border bg-[var(--gray-2)] active:cursor-grabbing',
        className,
      )}
    >
      <div
        className="relative"
        style={{ width: layout.width, height: layout.height, margin: '0 auto' }}
      >
        <svg
          aria-hidden
          width={layout.width}
          height={layout.height}
          className="pointer-events-none absolute inset-0 overflow-visible"
        >
          <defs>
            {Object.values(EDGE_TONE).map(tone => (
              <ArrowMarker
                key={tone}
                id={`${markerPrefix}-${tone}`}
                tone={tone}
              />
            ))}
          </defs>
          {sortedEdges.map(({ edge, tone, geometry }) => (
            <path
              key={edge.id}
              d={geometry.path}
              fill="none"
              stroke="currentColor"
              strokeWidth={tone === EDGE_TONE.ACTIVE ? 2.5 : 1.75}
              strokeLinecap="round"
              strokeDasharray={backEdges.has(edge.id) ? '6 5' : undefined}
              markerEnd={`url(#${markerPrefix}-${tone})`}
              className={cn(
                'transition-colors duration-150',
                EDGE_TONE_CLASS[tone],
              )}
            />
          ))}
        </svg>
        {sortedEdges
          .filter(({ edge }) => edge.label)
          .map(({ edge, tone, geometry }) => (
            <span
              key={edge.id}
              style={{ left: geometry.mid.x, top: geometry.mid.y }}
              className={cn(
                'pointer-events-none absolute max-w-32 -translate-x-1/2 -translate-y-1/2 truncate rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm',
                tone === EDGE_TONE.ACTIVE && 'border-blue-500 text-foreground',
              )}
            >
              {edge.label}
            </span>
          ))}
        {graph.nodes.map(node => {
          const rect = layout.rectByNodeId[node.id];
          if (!rect) return null;
          return (
            <NodeCard
              key={node.id}
              node={node}
              rect={rect}
              isSelected={node.id === selectedNodeId}
              isDimmed={Boolean(neighborIds && !neighborIds.has(node.id))}
              onHover={setHoveredNodeId}
              onSelect={id => {
                if (pan.endDrag()) return;
                onSelectNode(id === selectedNodeId ? null : id);
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
