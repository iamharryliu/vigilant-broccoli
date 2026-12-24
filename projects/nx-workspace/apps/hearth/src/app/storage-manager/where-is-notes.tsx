'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  ColorDot,
  type ColorDotNamedColor,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Select,
  Text,
  Textarea,
} from '@vigilant-broccoli/react-lib';
import { HTTP_HEADERS, HTTP_METHOD } from '@vigilant-broccoli/common-js';
import {
  WHERE_IS_NOTE_CATEGORY,
  WhereIsNote,
  WhereIsNoteCategory,
} from '../../lib/types';
import { WHERE_IS_NOTES_ENDPOINT } from '../../lib/routes';

const ERROR_NOTE_SAVE = 'Saving the note failed. Please try again.';
// Radix Select reserves the empty string, so "No category" needs its own value.
const NO_CATEGORY_ID = 'none';

const NOTE_CATEGORY_LABEL: Record<WhereIsNoteCategory, string> = {
  [WHERE_IS_NOTE_CATEGORY.LOW_SUPPLY]: 'Low supply',
  [WHERE_IS_NOTE_CATEGORY.CHECKED_OUT]: 'Checked out',
};

const NOTE_DOT_COLOR: Record<WhereIsNoteCategory | 'none', ColorDotNamedColor> =
  {
    [WHERE_IS_NOTE_CATEGORY.LOW_SUPPLY]: 'orange',
    [WHERE_IS_NOTE_CATEGORY.CHECKED_OUT]: 'blue',
    none: 'gray',
  };

const NoteDot = ({ category }: { category: WhereIsNoteCategory | null }) => (
  <ColorDot color={NOTE_DOT_COLOR[category ?? 'none']} size="sm" />
);

const CATEGORY_OPTIONS = [
  { id: NO_CATEGORY_ID, name: 'No category' },
  ...Object.values(WHERE_IS_NOTE_CATEGORY).map(id => ({
    id,
    name: NOTE_CATEGORY_LABEL[id],
  })),
];

const LABEL = {
  ADD: 'Add',
  CATEGORY: 'Category',
  CLOSE: 'Close',
  NOTE: 'Note',
  NOTE_PLACEHOLDER: 'e.g. Took the camping light, or poo bags running low',
  REMOVE: 'Remove',
  TITLE: 'Add Note',
  VIEW_NOTE: 'View note',
};

const notesRequest = async (
  accessToken: string,
  method: string,
  body: object,
) => {
  const res = await fetch(WHERE_IS_NOTES_ENDPOINT, {
    method,
    headers: {
      ...HTTP_HEADERS.CONTENT_TYPE.JSON,
      ...HTTP_HEADERS.AUTHORIZATION(accessToken),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(ERROR_NOTE_SAVE);
  return res.json();
};

export const createWhereIsNote = (
  accessToken: string,
  body: {
    itemId: string;
    homeId: number;
    userId: string;
    text: string;
    category: WhereIsNoteCategory | null;
  },
): Promise<WhereIsNote> => notesRequest(accessToken, HTTP_METHOD.POST, body);

export const deleteWhereIsNote = (accessToken: string, id: string) =>
  notesRequest(accessToken, HTTP_METHOD.DELETE, { id });

type AddNoteDialogProps = {
  itemTitle: string;
  onSubmit: (
    text: string,
    category: WhereIsNoteCategory | null,
  ) => Promise<void>;
  onClose: () => void;
};

export const WhereIsAddNoteDialog = ({
  itemTitle,
  onSubmit,
  onClose,
}: AddNoteDialogProps) => {
  const [text, setText] = useState('');
  const [categoryId, setCategoryId] = useState(NO_CATEGORY_ID);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(
        text,
        categoryId === NO_CATEGORY_ID
          ? null
          : (categoryId as WhereIsNoteCategory),
      );
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={open => !open && !saving && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-w-md">
        <DialogTitle>
          {LABEL.TITLE} · {itemTitle}
        </DialogTitle>
        <div className="space-y-4">
          <div>
            <Text size="1" weight="medium" as="p" mb="1">
              {LABEL.NOTE}
            </Text>
            <Textarea
              autoFocus
              placeholder={LABEL.NOTE_PLACEHOLDER}
              value={text}
              onChange={e => setText(e.target.value)}
              rows={3}
            />
          </div>
          <div>
            <Text size="1" weight="medium" as="p" mb="1">
              {LABEL.CATEGORY}
            </Text>
            <Select
              aria-label={LABEL.CATEGORY}
              value={
                CATEGORY_OPTIONS.find(option => option.id === categoryId) ??
                CATEGORY_OPTIONS[0]
              }
              onValueChange={option => setCategoryId(option.id)}
              options={CATEGORY_OPTIONS}
              optionDisplayKey="name"
              renderItem={option => (
                <span className="flex items-center gap-2">
                  <NoteDot
                    category={
                      option.id === NO_CATEGORY_ID
                        ? null
                        : (option.id as WhereIsNoteCategory)
                    }
                  />
                  {option.name}
                </span>
              )}
              className="w-full"
            />
          </div>
          {error && (
            <Text size="1" color="red" as="p" role="alert">
              {error}
            </Text>
          )}
          <DialogActions
            onCancel={onClose}
            submitLabel={LABEL.ADD}
            onSubmit={submit}
            submitting={saving}
            submitDisabled={!text.trim()}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

type NoteBadgesProps = {
  itemTitle: string;
  notes: WhereIsNote[];
  onDelete: (id: string) => Promise<void> | void;
};

const noteLabel = (note: WhereIsNote) =>
  note.category ? NOTE_CATEGORY_LABEL[note.category] : LABEL.NOTE;

const ViewNoteDialog = ({
  itemTitle,
  note,
  onDelete,
  onClose,
}: {
  itemTitle: string;
  note: WhereIsNote;
  onDelete: () => Promise<void> | void;
  onClose: () => void;
}) => {
  const [removing, setRemoving] = useState(false);

  const remove = async () => {
    setRemoving(true);
    try {
      await onDelete();
      onClose();
    } catch {
      setRemoving(false);
    }
  };

  return (
    <Dialog open onOpenChange={open => !open && !removing && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-w-md">
        <DialogTitle>
          {noteLabel(note)} · {itemTitle}
        </DialogTitle>
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <NoteDot category={note.category} />
            <Text size="1" color="gray">
              {new Date(note.createdAt).toLocaleDateString(undefined, {
                dateStyle: 'medium',
              })}
            </Text>
          </div>
          <Text size="3" as="p" className="whitespace-pre-wrap break-words">
            {note.text}
          </Text>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={removing}>
              {LABEL.CLOSE}
            </Button>
            <Button variant="destructive" onClick={remove} disabled={removing}>
              {LABEL.REMOVE}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const WhereIsNoteBadges = ({
  itemTitle,
  notes,
  onDelete,
}: NoteBadgesProps) => {
  const [viewedId, setViewedId] = useState<string | null>(null);
  const viewed = notes.find(note => note.id === viewedId);

  return (
    <>
      {notes.map(note => (
        <button
          key={note.id}
          type="button"
          aria-label={`${LABEL.VIEW_NOTE}: ${note.text}`}
          className="inline-flex cursor-pointer items-center p-0 leading-none"
          onClick={e => {
            e.stopPropagation();
            setViewedId(note.id);
          }}
        >
          <Badge variant="outline" size="1">
            <NoteDot category={note.category} />
            <span className="max-w-[12rem] truncate">{note.text}</span>
          </Badge>
        </button>
      ))}
      {viewed && (
        <div onClick={e => e.stopPropagation()}>
          <ViewNoteDialog
            itemTitle={itemTitle}
            note={viewed}
            onDelete={() => onDelete(viewed.id)}
            onClose={() => setViewedId(null)}
          />
        </div>
      )}
    </>
  );
};
