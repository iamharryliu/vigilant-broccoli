'use client';

import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  Button,
  DeleteItemConfirmationDialog,
} from '@vigilant-broccoli/react-lib';
import {
  DIAGRAM_NODE_COLOR,
  DiagramEditor,
  DiagramGraph,
  isDiagramGraph,
} from '@vigilant-broccoli/react-lib-diagram';

const STORAGE_KEY = 'feature-sandbox-diagram';

const RESET_COPY = {
  BUTTON: 'Reset sample',
  TITLE: 'Reset sample diagram',
  DESCRIPTION: 'Replace your notes and connections with the sample workflow?',
  CONFIRM: 'Reset',
} as const;

// Plan branches into an API and a UI track that merge at Review; Build UI
// waits on Design, so Review lands on level 3 through the longer path.
const SAMPLE_DIAGRAM: DiagramGraph = {
  nodes: [
    {
      id: 'plan',
      title: 'Plan',
      body: 'Scope the feature and agree on success criteria.',
      color: DIAGRAM_NODE_COLOR.VIOLET,
    },
    {
      id: 'design',
      title: 'Design',
      body: 'Sketch the screens and states.',
      color: DIAGRAM_NODE_COLOR.ROSE,
    },
    {
      id: 'build-api',
      title: 'Build API',
      body: 'Routes, validation and storage.',
      color: DIAGRAM_NODE_COLOR.BLUE,
    },
    {
      id: 'build-ui',
      title: 'Build UI',
      body: 'Components wired to the API.',
      color: DIAGRAM_NODE_COLOR.BLUE,
    },
    {
      id: 'review',
      title: 'Review',
      body: 'Code review and a manual QA pass.',
      color: DIAGRAM_NODE_COLOR.AMBER,
    },
    {
      id: 'ship',
      title: 'Ship',
      body: 'Merge, deploy and announce.',
      color: DIAGRAM_NODE_COLOR.GREEN,
    },
  ],
  edges: [
    { id: 'plan-design', from: 'plan', to: 'design' },
    { id: 'plan-build-api', from: 'plan', to: 'build-api', label: 'spec' },
    { id: 'design-build-ui', from: 'design', to: 'build-ui', label: 'mockups' },
    { id: 'build-api-review', from: 'build-api', to: 'review' },
    { id: 'build-ui-review', from: 'build-ui', to: 'review' },
    { id: 'review-ship', from: 'review', to: 'ship', label: 'approved' },
  ],
};

const readStoredDiagram = (): DiagramGraph | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isDiagramGraph(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const writeStoredDiagram = (graph: DiagramGraph) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(graph));
  } catch {
    // Storage full or blocked (private mode): edits just last for the session.
  }
};

export function DiagramDemo() {
  const [graph, setGraph] = useState<DiagramGraph>(SAMPLE_DIAGRAM);
  const [isResetOpen, setIsResetOpen] = useState(false);

  // Read after mount so the server render and first client render agree.
  useEffect(() => {
    const stored = readStoredDiagram();
    if (stored) setGraph(stored);
  }, []);

  const changeGraph = (next: DiagramGraph) => {
    setGraph(next);
    writeStoredDiagram(next);
  };

  return (
    <>
      <DiagramEditor
        graph={graph}
        onGraphChange={changeGraph}
        toolbarActions={
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsResetOpen(true)}
          >
            <RotateCcw size={14} />
            {RESET_COPY.BUTTON}
          </Button>
        }
      />
      <DeleteItemConfirmationDialog
        open={isResetOpen}
        onOpenChange={setIsResetOpen}
        title={RESET_COPY.TITLE}
        description={RESET_COPY.DESCRIPTION}
        confirmLabel={RESET_COPY.CONFIRM}
        deleteItem={async () => changeGraph(SAMPLE_DIAGRAM)}
      />
    </>
  );
}
