'use client';

import { ArrowLeft, ArrowRight, Link2, Pencil, Trash2, X } from 'lucide-react';
import { Badge, Button, cn } from '@vigilant-broccoli/react-lib';
import {
  DIAGRAM_NODE_COLOR,
  DiagramEdge,
  DiagramGraph,
  DiagramNode,
  getIncidentDiagramEdges,
} from './diagram-model';
import { DIAGRAM_COPY, DIAGRAM_NODE_ACCENT_CLASS } from './diagram.consts';

export type DiagramNoteActions = {
  onEditNode: (id: string) => void;
  onConnectFrom: (id: string) => void;
  onDeleteNode: (id: string) => void;
  onDeleteEdge: (id: string) => void;
};

const ConnectionList = ({
  heading,
  edges,
  direction,
  titleById,
  backEdges,
  onDeleteEdge,
}: {
  heading: string;
  edges: DiagramEdge[];
  direction: 'in' | 'out';
  titleById: Map<string, string>;
  backEdges: Set<string>;
  onDeleteEdge: (id: string) => void;
}) => {
  const Icon = direction === 'in' ? ArrowLeft : ArrowRight;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {heading}
      </span>
      {edges.length === 0 && (
        <span className="text-xs text-muted-foreground">
          {DIAGRAM_COPY.NONE}
        </span>
      )}
      {edges.map(edge => {
        const otherTitle = titleById.get(
          direction === 'in' ? edge.from : edge.to,
        );
        return (
          <div
            key={edge.id}
            className="group flex min-w-0 items-center gap-1.5 rounded-md py-0.5 pl-1 text-sm hover:bg-muted"
          >
            <Icon size={14} className="shrink-0 text-muted-foreground" />
            <span className="truncate">{otherTitle}</span>
            {edge.label && (
              <span className="truncate text-xs text-muted-foreground">
                · {edge.label}
              </span>
            )}
            {backEdges.has(edge.id) && (
              <Badge color="amber" className="shrink-0 py-0 text-[10px]">
                {DIAGRAM_COPY.CYCLE_EDGE}
              </Badge>
            )}
            <Button
              variant="destructive-ghost"
              size="xs"
              aria-label={`${DIAGRAM_COPY.DELETE_CONNECTION_TITLE}: ${otherTitle}`}
              onClick={() => onDeleteEdge(edge.id)}
              className="ml-auto h-6 w-6 shrink-0 p-0"
            >
              <X size={14} />
            </Button>
          </div>
        );
      })}
    </div>
  );
};

export const DiagramNoteDetails = ({
  graph,
  node,
  level,
  backEdges,
  actions,
  className,
}: {
  graph: DiagramGraph;
  node: DiagramNode;
  level?: number;
  backEdges: Set<string>;
  actions: DiagramNoteActions;
  className?: string;
}) => {
  const { incoming, outgoing } = getIncidentDiagramEdges(graph, node.id);
  const titleById = new Map(graph.nodes.map(({ id, title }) => [id, title]));
  return (
    <div
      className={cn(
        'flex overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-sm',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'w-1.5 shrink-0',
          DIAGRAM_NODE_ACCENT_CLASS[node.color ?? DIAGRAM_NODE_COLOR.DEFAULT],
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-3">
        <div className="flex flex-wrap items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex items-center gap-2 font-semibold">
              <span className="truncate">{node.title}</span>
              {level !== undefined && (
                <Badge className="shrink-0">
                  {DIAGRAM_COPY.LEVEL} {level}
                </Badge>
              )}
            </span>
            {node.body && (
              <span className="whitespace-pre-wrap text-sm text-muted-foreground">
                {node.body}
              </span>
            )}
          </div>
          <div className="flex shrink-0 gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => actions.onConnectFrom(node.id)}
            >
              <Link2 size={14} />
              {DIAGRAM_COPY.CONNECT_FROM_HERE}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => actions.onEditNode(node.id)}
            >
              <Pencil size={14} />
              {DIAGRAM_COPY.EDIT}
            </Button>
            <Button
              variant="destructive-ghost"
              size="sm"
              onClick={() => actions.onDeleteNode(node.id)}
            >
              <Trash2 size={14} />
              {DIAGRAM_COPY.DELETE}
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
          <ConnectionList
            heading={DIAGRAM_COPY.INCOMING}
            edges={incoming}
            direction="in"
            titleById={titleById}
            backEdges={backEdges}
            onDeleteEdge={actions.onDeleteEdge}
          />
          <ConnectionList
            heading={DIAGRAM_COPY.OUTGOING}
            edges={outgoing}
            direction="out"
            titleById={titleById}
            backEdges={backEdges}
            onDeleteEdge={actions.onDeleteEdge}
          />
        </div>
      </div>
    </div>
  );
};
