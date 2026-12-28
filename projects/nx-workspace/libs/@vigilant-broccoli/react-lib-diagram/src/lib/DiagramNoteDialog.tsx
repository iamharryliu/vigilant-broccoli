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
  Textarea,
  cn,
} from '@vigilant-broccoli/react-lib';
import {
  DIAGRAM_NODE_COLOR,
  DiagramNode,
  DiagramNodeColor,
} from './diagram-model';
import {
  DIAGRAM_COPY,
  DIAGRAM_NODE_ACCENT_CLASS,
  DIAGRAM_NODE_COLOR_LABEL,
} from './diagram.consts';

// Radix Select rejects an empty string value, so "no source" needs a sentinel.
const NO_SOURCE_ID = '__none__';

export type DiagramNoteDraft = Omit<DiagramNode, 'id'> & {
  connectFromId?: string;
};

type SourceOption = { id: string; title: string };

const ColorPicker = ({
  value,
  onChange,
}: {
  value: DiagramNodeColor;
  onChange: (color: DiagramNodeColor) => void;
}) => (
  <div
    role="radiogroup"
    aria-label={DIAGRAM_COPY.NOTE_COLOR}
    className="flex flex-wrap gap-2"
  >
    {Object.values(DIAGRAM_NODE_COLOR).map(color => (
      <button
        key={color}
        type="button"
        role="radio"
        aria-checked={value === color}
        aria-label={DIAGRAM_NODE_COLOR_LABEL[color]}
        title={DIAGRAM_NODE_COLOR_LABEL[color]}
        onClick={() => onChange(color)}
        className={cn(
          'h-7 w-7 cursor-pointer rounded-full border-2 border-transparent ring-offset-2 ring-offset-background transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          DIAGRAM_NODE_ACCENT_CLASS[color],
          value === color && 'ring-2 ring-primary',
        )}
      />
    ))}
  </div>
);

type NoteFormState = {
  title: string;
  body: string;
  color: DiagramNodeColor;
  sourceId: string;
};

const toFormState = (
  initial?: DiagramNode,
  defaultSourceId?: string,
): NoteFormState => ({
  title: initial?.title ?? '',
  body: initial?.body ?? '',
  color: initial?.color ?? DIAGRAM_NODE_COLOR.DEFAULT,
  sourceId: defaultSourceId ?? NO_SOURCE_ID,
});

const toDraft = ({
  title,
  body,
  color,
  sourceId,
}: NoteFormState): DiagramNoteDraft => ({
  title: title.trim(),
  body: body.trim() || undefined,
  color: color === DIAGRAM_NODE_COLOR.DEFAULT ? undefined : color,
  connectFromId: sourceId === NO_SOURCE_ID ? undefined : sourceId,
});

const NoteDialogForm = ({
  initial,
  sources,
  defaultSourceId,
  onCancel,
  onSubmit,
}: {
  initial?: DiagramNode;
  sources?: DiagramNode[];
  defaultSourceId?: string;
  onCancel: () => void;
  onSubmit: (draft: DiagramNoteDraft) => void;
}) => {
  const [draft, setDraft] = useState(() =>
    toFormState(initial, defaultSourceId),
  );
  const { title, body, color, sourceId } = draft;
  const setField = <K extends keyof NoteFormState>(
    key: K,
    value: NoteFormState[K],
  ) => setDraft(current => ({ ...current, [key]: value }));
  const sourceOptions: SourceOption[] = [
    { id: NO_SOURCE_ID, title: DIAGRAM_COPY.NONE },
    ...(sources ?? []).map(({ id, title }) => ({ id, title })),
  ];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(toDraft(draft));
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {DIAGRAM_COPY.NOTE_TITLE}
        <Input
          autoFocus
          value={title}
          onChange={event => setField('title', event.target.value)}
          placeholder={DIAGRAM_COPY.NOTE_TITLE_PLACEHOLDER}
          maxLength={80}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {DIAGRAM_COPY.NOTE_BODY}
        <Textarea
          value={body}
          onChange={event => setField('body', event.target.value)}
          rows={3}
          className="min-h-[72px]"
        />
      </label>
      <div className="flex flex-col gap-1.5 text-sm font-medium">
        {DIAGRAM_COPY.NOTE_COLOR}
        <ColorPicker
          value={color}
          onChange={value => setField('color', value)}
        />
      </div>
      {sources && sources.length > 0 && (
        <div className="flex flex-col gap-1.5 text-sm font-medium">
          {DIAGRAM_COPY.NOTE_CONNECT_FROM}
          <Select
            aria-label={DIAGRAM_COPY.NOTE_CONNECT_FROM}
            options={sourceOptions}
            value={sourceOptions.find(option => option.id === sourceId)}
            onValueChange={option => setField('sourceId', option.id)}
            optionDisplayKey="title"
            className="w-full"
          />
        </div>
      )}
      <DialogActions
        onCancel={onCancel}
        submitLabel={initial ? DIAGRAM_COPY.SAVE : DIAGRAM_COPY.CREATE}
        submitDisabled={!title.trim()}
      />
    </form>
  );
};

export const DiagramNoteDialog = ({
  open,
  onOpenChange,
  initial,
  sources,
  defaultSourceId,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Edits this note when set; creates a note otherwise.
  initial?: DiagramNode;
  // Offered as "Connect from" when creating, so chaining a note is one step.
  sources?: DiagramNode[];
  defaultSourceId?: string;
  onSubmit: (draft: DiagramNoteDraft) => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {initial
            ? DIAGRAM_COPY.NOTE_DIALOG_EDIT
            : DIAGRAM_COPY.NOTE_DIALOG_CREATE}
        </DialogTitle>
      </DialogHeader>
      {open && (
        <NoteDialogForm
          initial={initial}
          sources={initial ? undefined : sources}
          defaultSourceId={defaultSourceId}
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
