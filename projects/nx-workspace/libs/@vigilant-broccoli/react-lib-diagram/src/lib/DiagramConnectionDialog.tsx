'use client';

import { FormEvent, useState } from 'react';
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
} from '@vigilant-broccoli/react-lib';
import {
  DIAGRAM_EDGE_ERROR,
  DiagramGraph,
  validateDiagramEdge,
} from './diagram-model';
import { DIAGRAM_COPY, DIAGRAM_EDGE_ERROR_COPY } from './diagram.consts';

export type DiagramConnectionDraft = {
  from: string;
  to: string;
  label?: string;
};

const NoteSelect = ({
  label,
  graph,
  value,
  onChange,
}: {
  label: string;
  graph: DiagramGraph;
  value: string;
  onChange: (id: string) => void;
}) => (
  <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium">
    {label}
    <Select
      aria-label={label}
      options={graph.nodes}
      value={graph.nodes.find(node => node.id === value)}
      onValueChange={node => onChange(node.id)}
      optionDisplayKey="title"
      placeholder={DIAGRAM_COPY.SELECT_NOTE}
      className="w-full"
    />
  </div>
);

const ConnectionDialogForm = ({
  graph,
  defaultFromId,
  onCancel,
  onSubmit,
}: {
  graph: DiagramGraph;
  defaultFromId?: string;
  onCancel: () => void;
  onSubmit: (draft: DiagramConnectionDraft) => void;
}) => {
  const [from, setFrom] = useState(defaultFromId ?? '');
  const [to, setTo] = useState('');
  const [label, setLabel] = useState('');
  const error = validateDiagramEdge(graph, from, to);
  // Picking the notes is the expected next step, so only say why once both are set.
  const visibleError =
    error && error !== DIAGRAM_EDGE_ERROR.MISSING_NODE ? error : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (error) return;
    onSubmit({ from, to, label: label.trim() || undefined });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <NoteSelect
          label={DIAGRAM_COPY.CONNECTION_FROM}
          graph={graph}
          value={from}
          onChange={setFrom}
        />
        <NoteSelect
          label={DIAGRAM_COPY.CONNECTION_TO}
          graph={graph}
          value={to}
          onChange={setTo}
        />
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {DIAGRAM_COPY.CONNECTION_LABEL}
        <Input
          value={label}
          onChange={event => setLabel(event.target.value)}
          placeholder={DIAGRAM_COPY.CONNECTION_LABEL_PLACEHOLDER}
          maxLength={32}
        />
      </label>
      {visibleError && (
        <p role="alert" className="text-sm text-destructive">
          {DIAGRAM_EDGE_ERROR_COPY[visibleError]}
        </p>
      )}
      <DialogActions
        onCancel={onCancel}
        submitLabel={DIAGRAM_COPY.CREATE}
        submitDisabled={Boolean(error)}
      />
    </form>
  );
};

export const DiagramConnectionDialog = ({
  open,
  onOpenChange,
  graph,
  defaultFromId,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  graph: DiagramGraph;
  defaultFromId?: string;
  onSubmit: (draft: DiagramConnectionDraft) => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{DIAGRAM_COPY.CONNECTION_DIALOG}</DialogTitle>
      </DialogHeader>
      {open && (
        <ConnectionDialogForm
          graph={graph}
          defaultFromId={defaultFromId}
          onCancel={() => onOpenChange(false)}
          onSubmit={draft => {
            onSubmit(draft);
            onOpenChange(false);
          }}
        />
      )}
    </DialogContent>
  </Dialog>
);
