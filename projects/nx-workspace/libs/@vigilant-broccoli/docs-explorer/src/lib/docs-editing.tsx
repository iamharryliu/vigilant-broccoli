'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
  cn,
  DocumentAssistantDialog,
  type DocumentAssistantMessage,
  type DocumentAssistantSuggestion,
  type DocumentAssistantTurn,
  Input,
  SyncedTextEditor,
} from '@vigilant-broccoli/react-lib';
import { DirectoryTree, type DocsNode } from './DocsExplorer';
import { MarkdownPreviewPane } from './markdown-preview-pane';

export interface DocsCrud {
  createFile: (path: string) => Promise<void>;
  deleteFiles: (paths: string[]) => Promise<void>;
  renameFile: (from: string, to: string) => Promise<void>;
  // Optional. Adds Delete to a folder's right-click menu; removes the folder
  // and every note in it, and rejects when it holds anything else.
  deleteDirectory?: (path: string) => Promise<void>;
  // Optional. When set, the Create file dialog also offers uploading a file
  // (csv, tsv or text) that becomes the new note; resolves with the path written.
  importFile?: (file: File, targetPath: string) => Promise<string>;
}

export interface DocsAi {
  // One chat turn about `document`: the same contract as the Hearth whiteboard
  // assistant, so a proposed rewrite arrives as `updatedDocument`.
  ask: (
    document: string,
    messages: DocumentAssistantMessage[],
  ) => Promise<DocumentAssistantTurn | null>;
}

const LIST_SUGGESTIONS: DocumentAssistantSuggestion[] = [
  {
    label: 'Reduce list',
    prompt: 'Reduce each list to its most important items and drop repetition.',
  },
  {
    label: 'Collapse list',
    prompt:
      'Collapse nested and related list items into fewer, grouped bullets.',
  },
  {
    label: 'Create list',
    prompt:
      'Turn the prose in this note into a structured list, keeping every fact.',
  },
];

const COPY = {
  PATH_LABEL: 'Path',
  CANCEL: 'Cancel',
  AI_TITLE: 'AI edit',
  MOVE_TO: 'Move to folder',
  UPLOAD_LABEL: 'Upload a file (optional)',
  UPLOAD_HINT:
    'CSV and TSV become a table; text, HTML, JSON and XML are converted to Markdown by the assistant.',
  FAILED: 'Something went wrong',
  SAVE: 'Save',
  SAVING: 'Saving...',
} as const;

const FIELD_CLS = 'flex flex-col gap-1 text-sm';
const ERROR_CLS = 'text-xs text-red-500';
const MD_EXT = '.md';
const PATH_SEP = '/';

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : COPY.FAILED;

export const directoryOf = (path: string) =>
  path.includes(PATH_SEP) ? path.slice(0, path.lastIndexOf(PATH_SEP) + 1) : '';

const normalizeNotePath = (value: string) => {
  const trimmed = value.trim().replace(/^\/+/, '');
  return trimmed.endsWith(MD_EXT) || !trimmed ? trimmed : `${trimmed}${MD_EXT}`;
};

interface PathDialogProps {
  open: boolean;
  title: string;
  initialValue: string;
  submitLabel: string;
  /** Replaces `submitLabel` while the path's folder differs from the initial one. */
  moveLabel?: string;
  /** Shows an optional file picker; the file reaches `onSubmit` with the path. */
  allowUpload?: boolean;
  /**
   * Shows the folder tree under the path field. Choosing a folder rewrites the
   * path to that folder plus the current file name, so the field previews the
   * move; typing a path moves the highlight.
   */
  directories?: DocsNode[];
  onSubmit: (path: string, file?: File) => Promise<void>;
  onOpenChange: (open: boolean) => void;
}

const fileToNotePath = (directory: string, filename: string) =>
  `${directory}${filename.replace(/\.[^./]+$/, '')}${MD_EXT}`;

export const PathDialog = ({
  open,
  title,
  initialValue,
  submitLabel,
  moveLabel,
  allowUpload = false,
  directories,
  onSubmit,
  onOpenChange,
}: PathDialogProps) => {
  const [value, setValue] = useState(initialValue);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValue(initialValue);
    setFile(null);
    setError(null);
  }, [open, initialValue]);

  const isMove =
    Boolean(moveLabel) &&
    directoryOf(normalizeNotePath(value)) !== directoryOf(initialValue);
  const selectedDirectory = directoryOf(value).replace(/\/$/, '');
  const moveToDirectory = (directory: string) => {
    const fileName = value.slice(value.lastIndexOf(PATH_SEP) + 1);
    setValue(`${directory ? `${directory}${PATH_SEP}` : ''}${fileName}`);
  };

  // Naming the note after the file keeps the folder already typed.
  const pickFile = (picked: File | null) => {
    setFile(picked);
    if (picked) setValue(fileToNotePath(directoryOf(value), picked.name));
  };

  const submit = async () => {
    const path = normalizeNotePath(value);
    if (!path) return;
    setIsBusy(true);
    setError(null);
    try {
      await onSubmit(path, file ?? undefined);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <form
          className="flex flex-col gap-3"
          onSubmit={event => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className={FIELD_CLS}>
            {COPY.PATH_LABEL}
            <Input
              autoFocus
              value={value}
              onChange={event => setValue(event.target.value)}
              spellCheck={false}
            />
          </label>
          {directories && (
            <div className={FIELD_CLS}>
              {COPY.MOVE_TO}
              <DirectoryTree
                nodes={directories}
                selectedDirectory={selectedDirectory}
                onSelect={moveToDirectory}
              />
            </div>
          )}
          {allowUpload && (
            <div className={FIELD_CLS}>
              <label className={FIELD_CLS}>
                {COPY.UPLOAD_LABEL}
                <input
                  type="file"
                  accept=".csv,.tsv,.txt,.html,.json,.xml"
                  onChange={event => pickFile(event.target.files?.[0] ?? null)}
                />
              </label>
              <span className="text-xs text-muted-foreground">
                {COPY.UPLOAD_HINT}
              </span>
            </div>
          )}
          {error && <span className={ERROR_CLS}>{error}</span>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isBusy}
            >
              {COPY.CANCEL}
            </Button>
            <Button type="submit" disabled={isBusy || !value.trim()}>
              {isMove && moveLabel ? moveLabel : submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const AUTOSAVE_DELAY_MS = 800;
const SAVE_STATUS = {
  IDLE: 'idle',
  SAVING: 'saving',
  SAVED: 'saved',
  FAILED: 'failed',
} as const;
type SaveStatus = (typeof SAVE_STATUS)[keyof typeof SAVE_STATUS];
const STATUS_TEXT: Record<SaveStatus, string> = {
  [SAVE_STATUS.IDLE]: '',
  [SAVE_STATUS.SAVING]: 'Saving...',
  [SAVE_STATUS.SAVED]: 'Saved',
  [SAVE_STATUS.FAILED]: 'Could not save',
};
// Same chrome as the AI edit dialog; the border and radius come off the
// textarea so the wrapper draws them once.
const EDIT_DIALOG_CLS = cn(
  'flex h-[85dvh] w-[calc(100%-2rem)] max-w-[900px] flex-col gap-3',
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
);
const EDITOR_WRAP_CLS =
  'flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border [&_textarea]:!rounded-none [&_textarea]:!border-0 [&_textarea]:!shadow-none';

interface EditNoteDialogProps {
  path: string | null;
  getContent: (path: string) => Promise<string>;
  /** Writes the note without reloading the explorer; that waits for close. */
  saveContent: (path: string, content: string) => Promise<void>;
  /** `changed` is true when anything was saved while the dialog was open. */
  onClose: (changed: boolean) => void;
}

// Edits save themselves a moment after typing stops, so there are no Save or
// Cancel buttons: closing the dialog is the end of the edit.
export const EditNoteDialog = ({
  path,
  getContent,
  saveContent,
  onClose,
}: EditNoteDialogProps) => {
  const [draft, setDraft] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [status, setStatus] = useState<SaveStatus>(SAVE_STATUS.IDLE);
  const draftRef = useRef('');
  const savedRef = useRef('');
  const changedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Saves queue behind each other so a slow one never lands after a newer one.
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const failedOnCloseRef = useRef(false);

  useEffect(() => {
    setIsLoaded(false);
    setStatus(SAVE_STATUS.IDLE);
    changedRef.current = false;
    failedOnCloseRef.current = false;
    if (!path) return;
    let cancelled = false;
    getContent(path)
      .then(content => {
        if (cancelled) return;
        draftRef.current = content;
        savedRef.current = content;
        setDraft(content);
        setIsLoaded(true);
      })
      .catch(() => !cancelled && setStatus(SAVE_STATUS.FAILED));
    return () => {
      cancelled = true;
      clearTimeout(timerRef.current);
    };
  }, [path, getContent]);

  const flush = () => {
    clearTimeout(timerRef.current);
    const next = queueRef.current.then(async () => {
      const text = draftRef.current;
      if (!path || text === savedRef.current) return;
      setStatus(SAVE_STATUS.SAVING);
      await saveContent(path, text);
      savedRef.current = text;
      changedRef.current = true;
      setStatus(
        draftRef.current === text ? SAVE_STATUS.SAVED : SAVE_STATUS.SAVING,
      );
    });
    queueRef.current = next.catch(() => undefined);
    return next;
  };

  const handleChange = (text: string) => {
    draftRef.current = text;
    setDraft(text);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(
      () => flush().catch(() => setStatus(SAVE_STATUS.FAILED)),
      AUTOSAVE_DELAY_MS,
    );
  };

  // Pending typing is written before the dialog goes away. If that fails the
  // dialog stays open once, so the error is seen, then closes on the next try.
  const handleOpenChange = async (open: boolean) => {
    if (open) return;
    try {
      await flush();
    } catch {
      setStatus(SAVE_STATUS.FAILED);
      if (!failedOnCloseRef.current) {
        failedOnCloseRef.current = true;
        return;
      }
    }
    onClose(changedRef.current);
  };

  return (
    <Dialog open={path !== null} onOpenChange={handleOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        fullScreenOnMobile
        className={EDIT_DIALOG_CLS}
      >
        <DialogTitle className="truncate text-xl font-bold leading-7 tracking-normal">
          {path ?? ''}
        </DialogTitle>
        <div className={EDITOR_WRAP_CLS}>
          <SyncedTextEditor
            key={path}
            content={draft}
            onChange={handleChange}
            isLoading={!isLoaded}
          />
        </div>
        <span
          className={cn(
            'h-4 text-xs',
            status === SAVE_STATUS.FAILED
              ? 'text-red-500'
              : 'text-muted-foreground',
          )}
          aria-live="polite"
        >
          {STATUS_TEXT[status]}
        </span>
      </DialogContent>
    </Dialog>
  );
};

interface AiAssistantDialogProps {
  path: string | null;
  ai: DocsAi;
  getContent: (path: string) => Promise<string>;
  // Absent when saving is off, so an applied edit fails instead of vanishing.
  saveContent?: (path: string, content: string) => Promise<void>;
  onOpenChange: (open: boolean) => void;
}

export const AiAssistantDialog = ({
  path,
  ai,
  getContent,
  saveContent,
  onOpenChange,
}: AiAssistantDialogProps) => {
  // `saved` is what is on disk; `draft` is the pane's text, which the AI's
  // Apply and the user's typing change until Save writes it.
  const [saved, setSaved] = useState<{ path: string; content: string } | null>(
    null,
  );
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setSaved(null);
    setDraft('');
    setSaveError(null);
    if (!path) return;
    let cancelled = false;
    getContent(path)
      .then(content => {
        if (cancelled) return;
        setSaved({ path, content });
        setDraft(content);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [path, getContent]);

  const loaded = path !== null && saved?.path === path;

  const save = async () => {
    if (!path || !saveContent) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await saveContent(path, draft);
      setSaved({ path, content: draft });
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DocumentAssistantDialog
      open={path !== null}
      onOpenChange={onOpenChange}
      title={`${COPY.AI_TITLE}: ${path ?? ''}`}
      ask={ai.ask}
      canAsk={loaded}
      resetKey={path ?? ''}
      content={draft}
      setContent={setDraft}
      suggestions={LIST_SUGGESTIONS}
      editor={
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <MarkdownPreviewPane
            markdownPreview
            className="flex-1"
            content={draft}
            renderEditor={() => (
              <SyncedTextEditor
                key={path}
                content={draft}
                onChange={setDraft}
                isLoading={!loaded}
              />
            )}
          />
          {saveContent && (
            <div className="flex items-center justify-end gap-2">
              {saveError && <span className={ERROR_CLS}>{saveError}</span>}
              <Button
                size="sm"
                onClick={save}
                disabled={!loaded || isSaving || draft === saved?.content}
              >
                {isSaving ? COPY.SAVING : COPY.SAVE}
              </Button>
            </div>
          )}
        </div>
      }
    />
  );
};
