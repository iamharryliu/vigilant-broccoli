'use client';

import { DiagramGraph, DiagramLeveling } from './diagram-model';
import { DIAGRAM_COPY } from './diagram.consts';
import { DiagramNoteActions, DiagramNoteDetails } from './DiagramNoteDetails';

export const DiagramLevelList = ({
  graph,
  leveling,
  backEdges,
  actions,
}: {
  graph: DiagramGraph;
  leveling: DiagramLeveling;
  backEdges: Set<string>;
  actions: DiagramNoteActions;
}) => {
  const nodeById = new Map(graph.nodes.map(node => [node.id, node]));
  if (graph.nodes.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {DIAGRAM_COPY.EMPTY}
      </p>
    );
  }
  return (
    <ol className="m-0 flex list-none flex-col gap-5 p-0">
      {leveling.levels.map((ids, level) => (
        <li key={level} className="flex flex-col gap-2">
          <h3 className="m-0 flex items-baseline gap-2 text-sm font-semibold">
            {DIAGRAM_COPY.LEVEL} {level}
            <span className="text-xs font-normal text-muted-foreground">
              {ids.length}
            </span>
          </h3>
          <div className="flex flex-col gap-2 border-0 border-l-2 border-solid border-border pl-3">
            {ids.flatMap(id => {
              const node = nodeById.get(id);
              return node
                ? [
                    <DiagramNoteDetails
                      key={id}
                      graph={graph}
                      node={node}
                      backEdges={backEdges}
                      actions={actions}
                    />,
                  ]
                : [];
            })}
          </div>
        </li>
      ))}
    </ol>
  );
};
