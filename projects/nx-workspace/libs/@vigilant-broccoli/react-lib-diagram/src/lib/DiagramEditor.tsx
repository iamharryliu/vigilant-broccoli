'use client';

import { ReactNode, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Layers,
  Link2,
  Plus,
  TriangleAlert,
  Workflow,
} from 'lucide-react';
import {
  Button,
  Callout,
  CalloutIcon,
  CalloutText,
  DeleteItemConfirmationDialog,
  SegmentedControl,
  SegmentedControlOption,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useMediaQuery,
} from '@vigilant-broccoli/react-lib';
import {
  DiagramGraph,
  addDiagramEdge,
  addDiagramNode,
  computeDiagramLevels,
  createDiagramId,
  removeDiagramEdge,
  removeDiagramNode,
  updateDiagramNode,
} from './diagram-model';
import { DIAGRAM_ORIENTATION, DiagramOrientation } from './diagram-layout';
import {
  DIAGRAM_COPY,
  DIAGRAM_VIEW,
  DIAGRAM_WIDE_VIEWPORT_QUERY,
  DiagramView,
} from './diagram.consts';
import { DiagramCanvas } from './DiagramCanvas';
import { DiagramConnectionDialog } from './DiagramConnectionDialog';
import { DiagramLevelList } from './DiagramLevelList';
import { DiagramNoteActions, DiagramNoteDetails } from './DiagramNoteDetails';
import { DiagramNoteDialog, DiagramNoteDraft } from './DiagramNoteDialog';

const DELETE_KIND = { NODE: 'node', EDGE: 'edge' } as const;

type DeleteTarget = {
  kind: (typeof DELETE_KIND)[keyof typeof DELETE_KIND];
  id: string;
};

const ORIENTATION_OPTIONS: SegmentedControlOption<DiagramOrientation>[] = [
  {
    value: DIAGRAM_ORIENTATION.HORIZONTAL,
    label: DIAGRAM_COPY.HORIZONTAL,
    icon: <ArrowRight size={14} />,
  },
  {
    value: DIAGRAM_ORIENTATION.VERTICAL,
    label: DIAGRAM_COPY.VERTICAL,
    icon: <ArrowDown size={14} />,
  },
];

// Wide screens default to left-to-right and phones to top-to-bottom until the
// user picks one.
const useOrientation = () => {
  const isWide = useMediaQuery(DIAGRAM_WIDE_VIEWPORT_QUERY);
  const [choice, setChoice] = useState<DiagramOrientation | null>(null);
  const fallback = isWide
    ? DIAGRAM_ORIENTATION.HORIZONTAL
    : DIAGRAM_ORIENTATION.VERTICAL;
  return [choice ?? fallback, setChoice] as const;
};

const useDiagramDialogs = () => {
  const [noteDialog, setNoteDialog] = useState<{
    open: boolean;
    editId?: string;
  }>({ open: false });
  const [connectionDialog, setConnectionDialog] = useState<{
    open: boolean;
    fromId?: string;
  }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  // Kept apart from the target so the dialog copy holds while it animates out.
  const [deleteOpen, setDeleteOpen] = useState(false);
  return {
    noteDialog,
    setNoteDialog,
    connectionDialog,
    setConnectionDialog,
    deleteTarget,
    deleteOpen,
    setDeleteOpen,
    requestDelete: (target: DeleteTarget) => {
      setDeleteTarget(target);
      setDeleteOpen(true);
    },
  };
};

const DiagramToolbar = ({
  view,
  orientation,
  onOrientationChange,
  canConnect,
  onAddNote,
  onAddConnection,
  actions,
}: {
  view: DiagramView;
  orientation: DiagramOrientation;
  onOrientationChange: (orientation: DiagramOrientation) => void;
  canConnect: boolean;
  onAddNote: () => void;
  onAddConnection: () => void;
  actions?: ReactNode;
}) => (
  <div className="flex flex-wrap items-center gap-2">
    <TabsList>
      <TabsTrigger value={DIAGRAM_VIEW.DIAGRAM} className="gap-2">
        <Workflow size={16} />
        {DIAGRAM_COPY.VIEW_DIAGRAM}
      </TabsTrigger>
      <TabsTrigger value={DIAGRAM_VIEW.LEVELS} className="gap-2">
        <Layers size={16} />
        {DIAGRAM_COPY.VIEW_LEVELS}
      </TabsTrigger>
    </TabsList>
    {view === DIAGRAM_VIEW.DIAGRAM && (
      <SegmentedControl
        label={DIAGRAM_COPY.ORIENTATION}
        value={orientation}
        options={ORIENTATION_OPTIONS}
        onChange={onOrientationChange}
        size="sm"
      />
    )}
    <div className="ml-auto flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={onAddNote}>
        <Plus size={14} />
        {DIAGRAM_COPY.ADD_NOTE}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={!canConnect}
        onClick={onAddConnection}
      >
        <Link2 size={14} />
        {DIAGRAM_COPY.ADD_CONNECTION}
      </Button>
      {actions}
    </div>
  </div>
);

const DiagramStatus = ({
  graph,
  cycleCount,
}: {
  graph: DiagramGraph;
  cycleCount: number;
}) => (
  <div className="mt-3 flex flex-col gap-2">
    <span className="text-xs text-muted-foreground">
      {DIAGRAM_COPY.NOTE_COUNT(graph.nodes.length, graph.edges.length)}
    </span>
    {cycleCount > 0 && (
      <Callout color="orange">
        <CalloutIcon>
          <TriangleAlert size={16} />
        </CalloutIcon>
        <CalloutText>{DIAGRAM_COPY.CYCLE_NOTICE(cycleCount)}</CalloutText>
      </Callout>
    )}
  </div>
);

export type DiagramEditorProps = {
  graph: DiagramGraph;
  onGraphChange: (graph: DiagramGraph) => void;
  // Rendered at the end of the toolbar, e.g. a consumer's reset action.
  toolbarActions?: ReactNode;
  createId?: () => string;
};

export const DiagramEditor = ({
  graph,
  onGraphChange,
  toolbarActions,
  createId = createDiagramId,
}: DiagramEditorProps) => {
  const [view, setView] = useState<DiagramView>(DIAGRAM_VIEW.DIAGRAM);
  const [orientation, setOrientation] = useOrientation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dialogs = useDiagramDialogs();
  const leveling = useMemo(() => computeDiagramLevels(graph), [graph]);
  const backEdges = useMemo(
    () => new Set(leveling.backEdgeIds),
    [leveling.backEdgeIds],
  );
  const selectedNode = graph.nodes.find(node => node.id === selectedId);
  const editingNode = graph.nodes.find(
    node => node.id === dialogs.noteDialog.editId,
  );

  const actions: DiagramNoteActions = {
    onEditNode: id => dialogs.setNoteDialog({ open: true, editId: id }),
    onConnectFrom: id =>
      dialogs.setConnectionDialog({ open: true, fromId: id }),
    onDeleteNode: id => dialogs.requestDelete({ kind: DELETE_KIND.NODE, id }),
    onDeleteEdge: id => dialogs.requestDelete({ kind: DELETE_KIND.EDGE, id }),
  };

  const saveNote = ({ connectFromId, ...fields }: DiagramNoteDraft) => {
    if (editingNode) {
      onGraphChange(updateDiagramNode(graph, editingNode.id, fields));
      return;
    }
    const id = createId();
    const withNode = addDiagramNode(graph, { id, ...fields });
    onGraphChange(
      connectFromId
        ? addDiagramEdge(withNode, {
            id: createId(),
            from: connectFromId,
            to: id,
          })
        : withNode,
    );
    setSelectedId(id);
  };

  const confirmDelete = async () => {
    const target = dialogs.deleteTarget;
    if (!target) return;
    onGraphChange(
      target.kind === DELETE_KIND.NODE
        ? removeDiagramNode(graph, target.id)
        : removeDiagramEdge(graph, target.id),
    );
  };

  const isNodeDelete = dialogs.deleteTarget?.kind === DELETE_KIND.NODE;

  return (
    <div className="flex flex-col gap-3">
      <Tabs value={view} onValueChange={next => setView(next as DiagramView)}>
        <DiagramToolbar
          view={view}
          orientation={orientation}
          onOrientationChange={setOrientation}
          canConnect={graph.nodes.length > 1}
          onAddNote={() => dialogs.setNoteDialog({ open: true })}
          onAddConnection={() =>
            dialogs.setConnectionDialog({
              open: true,
              fromId: selectedNode?.id,
            })
          }
          actions={toolbarActions}
        />
        <DiagramStatus graph={graph} cycleCount={leveling.backEdgeIds.length} />
        <TabsContent value={DIAGRAM_VIEW.DIAGRAM} className="mt-3">
          <div className="flex flex-col gap-3">
            <DiagramCanvas
              graph={graph}
              leveling={leveling}
              orientation={orientation}
              selectedNodeId={selectedNode?.id ?? null}
              onSelectNode={setSelectedId}
            />
            {selectedNode && (
              <DiagramNoteDetails
                graph={graph}
                node={selectedNode}
                level={leveling.levelByNodeId[selectedNode.id]}
                backEdges={backEdges}
                actions={actions}
              />
            )}
          </div>
        </TabsContent>
        <TabsContent value={DIAGRAM_VIEW.LEVELS} className="mt-3">
          <DiagramLevelList
            graph={graph}
            leveling={leveling}
            backEdges={backEdges}
            actions={actions}
          />
        </TabsContent>
      </Tabs>
      <DiagramNoteDialog
        open={dialogs.noteDialog.open}
        onOpenChange={open =>
          dialogs.setNoteDialog(current => ({ ...current, open }))
        }
        initial={editingNode}
        sources={graph.nodes}
        defaultSourceId={selectedNode?.id}
        onSubmit={saveNote}
      />
      <DiagramConnectionDialog
        open={dialogs.connectionDialog.open}
        onOpenChange={open =>
          dialogs.setConnectionDialog(current => ({ ...current, open }))
        }
        graph={graph}
        defaultFromId={dialogs.connectionDialog.fromId}
        onSubmit={draft =>
          onGraphChange(addDiagramEdge(graph, { id: createId(), ...draft }))
        }
      />
      <DeleteItemConfirmationDialog
        open={dialogs.deleteOpen}
        onOpenChange={dialogs.setDeleteOpen}
        title={
          isNodeDelete
            ? DIAGRAM_COPY.DELETE_NOTE_TITLE
            : DIAGRAM_COPY.DELETE_CONNECTION_TITLE
        }
        description={
          isNodeDelete
            ? DIAGRAM_COPY.DELETE_NOTE_DESCRIPTION
            : DIAGRAM_COPY.DELETE_CONNECTION_DESCRIPTION
        }
        deleteItem={confirmDelete}
      />
    </div>
  );
};
