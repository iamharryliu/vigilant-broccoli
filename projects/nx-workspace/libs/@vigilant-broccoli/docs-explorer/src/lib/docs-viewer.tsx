import {
  FilePlus,
  FileText,
  FolderInput,
  ListChecks,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DeleteItemConfirmationDialog,
  Select,
  useDocumentTitle,
  SegmentedControl,
} from '@vigilant-broccoli/react-lib';
import {
  AiAssistantDialog,
  directoryOf,
  type DocsAi,
  type DocsCrud,
  EditNoteDialog,
  PathDialog,
} from './docs-editing';
import {
  ACTION_KIND,
  DocsExplorer,
  MENU_ICON_SIZE,
  type DocsExplorerUrlSync,
  type DocsNode,
  type DocsSearchResult,
  type NoteGraph,
} from './DocsExplorer';
import { MarkdownViewer } from './markdown-viewer';
import { ChecklistViewer } from './checklist-viewer';
import {
  GraphView,
  localSubgraph,
  type GraphZoomControlLabels,
} from './graph-view';
import {
  GraphSettingsFields,
  GraphSettingsMenu,
  useGraphSettings,
} from './graph-settings';

const FILE_PARAM = 'file';

// Keeps the open file in a query param. set() must carry the hash over:
// DocsExplorer echoes the initial file back through set() on mount, and
// rebuilding from the params alone would drop a `#section` from a direct link.
export const createSearchParamUrlSync = (
  param = FILE_PARAM,
): DocsExplorerUrlSync => ({
  get: () => new URLSearchParams(window.location.search).get(param),
  set: (path, { replace = false } = {}) => {
    const params = new URLSearchParams(window.location.search);
    params.set(param, path);
    const url = `?${params.toString()}${window.location.hash}`;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  },
  clear: () => {
    const params = new URLSearchParams(window.location.search);
    params.delete(param);
    const query = params.toString();
    window.history.pushState(
      null,
      '',
      query ? `?${query}` : window.location.pathname,
    );
  },
  subscribe: onChange => {
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  },
});

const VIEW_MODE_STORAGE_KEY = 'docs-md:view-mode';
const GRAPH_SCOPE_STORAGE_KEY = 'docs-md:graph-scope';
const GRAPH_DEPTH_STORAGE_KEY = 'docs-md:graph-depth';
// Keeps the keys the notes graph saved under before the settings were shared.
const GRAPH_SETTINGS_STORAGE_PREFIX = 'docs-md';
const GRAPH_ZOOM_LABELS: GraphZoomControlLabels = {
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  reset: 'Reset view',
};

const VIEW_MODE = {
  MARKDOWN: 'markdown',
  CHECKLIST: 'checklist',
} as const;
type ViewMode = (typeof VIEW_MODE)[keyof typeof VIEW_MODE];

const MODE_LABEL: Record<ViewMode, string> = {
  [VIEW_MODE.MARKDOWN]: 'Markdown',
  [VIEW_MODE.CHECKLIST]: 'Checklist',
};

const MODE_ICON: Record<ViewMode, typeof FileText> = {
  [VIEW_MODE.MARKDOWN]: FileText,
  [VIEW_MODE.CHECKLIST]: ListChecks,
};

const GRAPH_SCOPE = {
  GLOBAL: 'global',
  LOCAL: 'local',
} as const;
type GraphScope = (typeof GRAPH_SCOPE)[keyof typeof GRAPH_SCOPE];

const GRAPH_SCOPE_LABEL: Record<GraphScope, string> = {
  [GRAPH_SCOPE.GLOBAL]: 'Global',
  [GRAPH_SCOPE.LOCAL]: 'Local',
};

const DEFAULT_GRAPH_DEPTH = 4;
const MAX_GRAPH_DEPTH = 10;
const GRAPH_DEPTH_OPTIONS = Array.from(
  { length: MAX_GRAPH_DEPTH },
  (_, index) => index + 1,
);

const CLS = {
  CENTERED_MSG: 'flex items-center justify-center h-full text-gray-500',
  CENTERED_ERR: 'flex items-center justify-center h-full text-red-500',
} as const;

const COPY = {
  EMPTY: 'Select a markdown file to view its contents',
  GRAPH_ERROR: 'Failed to load graph',
  ORPHAN_NOTE: 'This note has no links',
  SCOPE_LABEL: 'Graph scope',
  DEPTH_LABEL: 'Graph depth',
  DEPTH_PLACEHOLDER: 'Hops',
  CREATE_TITLE: 'Create file',
  NEW_FILE: 'New file',
  CREATE: 'Create',
  RENAME_TITLE: 'Rename or move file',
  RENAME: 'Rename or move',
  RENAME_SUBMIT: 'Rename',
  MOVE_SUBMIT: 'Move',
  DELETE: 'Delete',
  DELETE_TITLE: 'Delete file',
  DELETE_CONFIRM: (path: string) =>
    `Delete ${path}? This removes the file from disk.`,
  DELETE_FOLDER_TITLE: 'Delete folder',
  DELETE_FOLDER_CONFIRM: (path: string, count: number) =>
    `Delete the folder ${path} and the ${count} note${count === 1 ? '' : 's'} in it? This removes them from disk.`,
  ASK_AI: 'AI assistant',
} as const;

type EditDialog =
  | { kind: 'create'; directory?: string }
  | { kind: 'rename'; path: string }
  | { kind: 'delete'; path: string }
  | { kind: 'delete-directory'; path: string; count: number }
  | { kind: 'edit'; path: string }
  | { kind: 'ai'; path: string };

const countNotes = (node: DocsNode): number =>
  node.type === 'file'
    ? 1
    : (node.children ?? []).reduce((sum, child) => sum + countNotes(child), 0);

const depthLabel = (value: number) => `${value} hop${value > 1 ? 's' : ''}`;

const AGGREGATE_KEY_PREFIX = 'aggregate:';
const HEADING_RE = /^#\s+(.+)$/m;

const titleFromPath = (path: string) =>
  path.split('/').pop()?.replace(/\.md$/i, '') ?? path;

function DocumentTitleSync({
  content,
  fallback,
  siteName,
}: {
  content: string;
  fallback: string;
  siteName?: string;
}) {
  const title = HEADING_RE.exec(content)?.[1]?.trim() || fallback;
  useDocumentTitle(siteName ? `${title} | ${siteName}` : title);
  return null;
}

export interface DocsViewerProps {
  siteName?: string;
  getStructure: () => Promise<DocsNode[]>;
  getContent: (path: string) => Promise<string>;
  saveContent?: (path: string, content: string) => Promise<void>;
  /** Adds create, rename and delete. Pair it with `onChange`. */
  crud?: DocsCrud;
  /** Adds the AI assistant and file conversion. Pair it with `onChange`. */
  ai?: DocsAi;
  /**
   * Called after a save, create, rename, delete or conversion. Replace the
   * sources behind `getStructure`, `getContent`, `search` and `getGraph` so the
   * tree, open note, search and graph reload.
   */
  onChange?: () => void;
  search?: (query: string) => Promise<DocsSearchResult[]>;
  getGraph?: () => Promise<NoteGraph>;
  urlSync?: DocsExplorerUrlSync;
  enableMultiSelect?: boolean;
  /** Adds the Checklist view mode. Off by default; `docs-md` turns it on. */
  enableChecklist?: boolean;
  getShareUrl?: (path: string) => string | null;
}

const persistGraphScope = (scope: GraphScope) =>
  window.localStorage.setItem(GRAPH_SCOPE_STORAGE_KEY, scope);

function GraphPanel({
  getGraph,
  activePath,
  onSelect,
  scope,
  onScopeChange: updateScope,
}: {
  getGraph: () => Promise<NoteGraph>;
  activePath?: string;
  onSelect: (path: string) => void;
  scope: GraphScope;
  onScopeChange: (scope: GraphScope) => void;
}) {
  const [graph, setGraph] = useState<NoteGraph | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [depth, setDepth] = useState<number>(DEFAULT_GRAPH_DEPTH);
  const settings = useGraphSettings(GRAPH_SETTINGS_STORAGE_PREFIX);

  useEffect(() => {
    const storedDepth = Number(
      window.localStorage.getItem(GRAPH_DEPTH_STORAGE_KEY),
    );
    if (GRAPH_DEPTH_OPTIONS.includes(storedDepth)) {
      setDepth(storedDepth);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getGraph()
      .then(g => !cancelled && setGraph(g))
      .catch(() => !cancelled && setError(COPY.GRAPH_ERROR));
    return () => {
      cancelled = true;
    };
  }, [getGraph]);

  const updateDepth = (next: number) => {
    setDepth(next);
    window.localStorage.setItem(GRAPH_DEPTH_STORAGE_KEY, String(next));
  };

  const isLocal = scope === GRAPH_SCOPE.LOCAL && Boolean(activePath);

  const displayGraph = useMemo(() => {
    if (!graph) return graph;
    if (isLocal && activePath) return localSubgraph(graph, activePath, depth);
    return graph;
  }, [graph, isLocal, activePath, depth]);

  if (error) return <div className={CLS.CENTERED_ERR}>{error}</div>;
  if (!graph) return null;

  const isOrphan = isLocal && (displayGraph?.nodes.length ?? 0) <= 1;

  const settingsBody = (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label={COPY.SCOPE_LABEL}
          size="sm"
          value={scope}
          onChange={updateScope}
          options={(Object.values(GRAPH_SCOPE) as GraphScope[]).map(value => ({
            value,
            label: GRAPH_SCOPE_LABEL[value],
          }))}
        />
        {scope === GRAPH_SCOPE.LOCAL && (
          <Select
            aria-label={COPY.DEPTH_LABEL}
            placeholder={COPY.DEPTH_PLACEHOLDER}
            className="h-7 text-xs"
            value={depth}
            onValueChange={updateDepth}
            options={GRAPH_DEPTH_OPTIONS}
            renderItem={depthLabel}
          />
        )}
      </div>
      <GraphSettingsFields settings={settings} />
    </>
  );

  return (
    <div className="flex flex-col h-full">
      {/* The graph area already sits inside the card padding, so the content
          bar's py-1 px-2 alone lines this up with its right-hand buttons. */}
      <div className="absolute top-1 right-2 z-10">
        <GraphSettingsMenu>{settingsBody}</GraphSettingsMenu>
      </div>
      <div className="relative flex-1 min-h-0">
        {displayGraph && (
          <GraphView
            graph={displayGraph}
            activePath={activePath}
            onSelect={onSelect}
            forces={settings.appliedForces}
            palette={settings.colorScheme.colors ?? undefined}
            showNodeGlow={settings.showNodeGlow}
            zoomControls={GRAPH_ZOOM_LABELS}
          />
        )}
        {isOrphan && (
          <div className="absolute bottom-2 inset-x-0 text-center text-xs text-muted-foreground pointer-events-none">
            {COPY.ORPHAN_NOTE}
          </div>
        )}
      </div>
    </div>
  );
}

export function DocsViewer({
  siteName,
  getStructure,
  getContent,
  saveContent: saveContentProp,
  crud,
  ai,
  onChange,
  search,
  getGraph,
  urlSync,
  enableMultiSelect,
  enableChecklist = false,
  getShareUrl,
}: DocsViewerProps) {
  const [nodes, setNodes] = useState<DocsNode[]>([]);
  const [editDialog, setEditDialog] = useState<EditDialog | null>(null);
  // Remounting reloads the open note from the replaced sources.
  const [explorerKey, setExplorerKey] = useState(0);
  // Kept here so a remount reopens the folders the user had open.
  const [expandedPaths, setExpandedPaths] = useState<string[]>([]);
  const [treeError, setTreeError] = useState<string | null>(null);
  const [isLoadingTree, setIsLoadingTree] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>(VIEW_MODE.MARKDOWN);
  const [activeFile, setActiveFile] = useState<string>(urlSync?.get() ?? '');
  const [graphScope, setGraphScope] = useState<GraphScope>(GRAPH_SCOPE.LOCAL);

  useEffect(() => {
    const stored = window.localStorage.getItem(GRAPH_SCOPE_STORAGE_KEY);
    if (stored === GRAPH_SCOPE.GLOBAL || stored === GRAPH_SCOPE.LOCAL) {
      setGraphScope(stored);
    }
  }, []);

  const updateGraphScope = (scope: GraphScope) => {
    setGraphScope(scope);
    persistGraphScope(scope);
  };

  useEffect(() => {
    getStructure()
      .then(setNodes)
      .catch(err => setTreeError(err.message))
      .finally(() => setIsLoadingTree(false));
  }, [getStructure]);

  useEffect(() => {
    const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (stored === VIEW_MODE.MARKDOWN || stored === VIEW_MODE.CHECKLIST) {
      setViewMode(stored);
    }
  }, []);

  const updateViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  };

  const wrappedUrlSync = useMemo<DocsExplorerUrlSync | undefined>(
    () =>
      urlSync
        ? {
            get: urlSync.get,
            set: (path, options) => {
              urlSync.set(path, options);
              setActiveFile(path);
              // Opening a file centres the next graph view on it.
              setGraphScope(GRAPH_SCOPE.LOCAL);
              persistGraphScope(GRAPH_SCOPE.LOCAL);
            },
            clear: () => {
              urlSync.clear?.();
              setActiveFile('');
            },
            subscribe: urlSync.subscribe
              ? onChange =>
                  urlSync.subscribe?.(() => {
                    const path = urlSync.get() ?? '';
                    setActiveFile(path);
                    if (path) {
                      setGraphScope(GRAPH_SCOPE.LOCAL);
                      persistGraphScope(GRAPH_SCOPE.LOCAL);
                    }
                    onChange();
                  }) ?? (() => undefined)
              : undefined,
          }
        : undefined,
    [urlSync],
  );

  const refresh = useCallback(() => {
    onChange?.();
    setExplorerKey(key => key + 1);
  }, [onChange]);

  const saveContent = useMemo(
    () =>
      saveContentProp &&
      (async (path: string, content: string) => {
        await saveContentProp(path, content);
        refresh();
      }),
    [saveContentProp, refresh],
  );

  const canEdit = Boolean(saveContent && activeFile);

  const handleDeleted = (paths: string[]) => {
    if (paths.includes(activeFile)) wrappedUrlSync?.clear?.();
    refresh();
  };

  const extraActions = (path: string) => [
    ...(ai
      ? [
          {
            label: COPY.ASK_AI,
            icon: <Sparkles size={MENU_ICON_SIZE} />,
            onSelect: () => setEditDialog({ kind: 'ai', path }),
          },
        ]
      : []),
    ...(crud
      ? [
          {
            label: COPY.RENAME,
            icon: <FolderInput size={MENU_ICON_SIZE} />,
            onSelect: () => setEditDialog({ kind: 'rename', path }),
          },
          {
            label: COPY.DELETE,
            icon: <Trash2 size={MENU_ICON_SIZE} />,
            kind: ACTION_KIND.DELETE,
            onSelect: () => setEditDialog({ kind: 'delete', path }),
          },
        ]
      : []),
  ];

  // Dropping a file on a folder renames it into that folder; a name clash
  // comes back from the server as an error the explorer shows as a toast.
  const moveFile = async (path: string, directory: string) => {
    const to = `${directory}${path.split('/').pop()}`;
    if (!crud || to === path) return;
    await crud.renameFile(path, to);
    if (path === activeFile) wrappedUrlSync?.set(to);
    refresh();
  };

  // A folder row creates inside it; a file row creates beside it; empty space
  // creates at the root.
  const getNodeActions = (node: DocsNode | null) => [
    {
      label: COPY.NEW_FILE,
      icon: <FilePlus size={MENU_ICON_SIZE} />,
      kind: ACTION_KIND.CREATE,
      onSelect: () =>
        setEditDialog({
          kind: 'create',
          directory: !node
            ? ''
            : node.type === 'directory'
              ? `${node.path}/`
              : directoryOf(node.path),
        }),
    },
    ...(node?.type === 'file' ? extraActions(node.path) : []),
    ...(node?.type === 'directory' && crud?.deleteDirectory
      ? [
          {
            label: COPY.DELETE,
            icon: <Trash2 size={MENU_ICON_SIZE} />,
            kind: ACTION_KIND.DELETE,
            onSelect: () =>
              setEditDialog({
                kind: 'delete-directory',
                path: node.path,
                count: countNotes(node),
              }),
          },
        ]
      : []),
  ];

  const closeEditDialog = (open: boolean) => {
    if (!open) setEditDialog(null);
  };

  // A stored Checklist preference is ignored while the mode is unavailable.
  const activeViewMode =
    enableChecklist || viewMode !== VIEW_MODE.CHECKLIST
      ? viewMode
      : VIEW_MODE.MARKDOWN;
  const viewModeOptions = (Object.values(VIEW_MODE) as ViewMode[])
    .filter(mode => enableChecklist || mode !== VIEW_MODE.CHECKLIST)
    .map(mode => {
      const Icon = MODE_ICON[mode];
      return {
        label: MODE_LABEL[mode],
        value: mode,
        icon: <Icon size={MENU_ICON_SIZE} />,
      };
    });

  const renderContent = (
    content: string,
    navigate: (path: string) => void,
    sourcePaths: string[],
  ) => {
    const isAggregate = sourcePaths.length > 1;
    const contentKey = isAggregate
      ? `${AGGREGATE_KEY_PREFIX}${sourcePaths.join('|')}`
      : (sourcePaths[0] ?? activeFile);

    return (
      <div className="flex flex-col h-full">
        <DocumentTitleSync
          siteName={siteName}
          content={content}
          fallback={isAggregate ? contentKey : titleFromPath(contentKey)}
        />
        <div className="flex-1 min-h-0">
          {activeViewMode === VIEW_MODE.CHECKLIST ? (
            <ChecklistViewer
              content={content}
              filePath={contentKey}
              onNavigate={navigate}
            />
          ) : (
            <MarkdownViewer
              content={content}
              filePath={sourcePaths[0] ?? activeFile}
              onNavigate={navigate}
            />
          )}
        </div>
      </div>
    );
  };

  if (isLoadingTree) return null;
  if (treeError) {
    return <div className={CLS.CENTERED_ERR}>{treeError}</div>;
  }

  const dialogPath =
    editDialog && 'path' in editDialog ? editDialog.path : null;

  return (
    <>
      <DocsExplorer
        key={explorerKey}
        nodes={nodes}
        getContent={getContent}
        renderContent={renderContent}
        search={search}
        urlSync={wrappedUrlSync}
        enableMultiSelect={enableMultiSelect}
        getShareUrl={getShareUrl}
        emptyMessage={COPY.EMPTY}
        onEdit={
          canEdit
            ? () => setEditDialog({ kind: 'edit', path: activeFile })
            : undefined
        }
        onCreate={crud ? () => setEditDialog({ kind: 'create' }) : undefined}
        createActionLabel={crud ? COPY.NEW_FILE : undefined}
        onDeleteSelected={
          crud
            ? async paths => {
                await crud.deleteFiles(paths);
                handleDeleted(paths);
              }
            : undefined
        }
        extraActions={crud || ai ? extraActions : undefined}
        getNodeActions={crud ? getNodeActions : undefined}
        onMoveFile={crud ? moveFile : undefined}
        initialExpandedPaths={expandedPaths}
        onExpandedPathsChange={setExpandedPaths}
        viewModes={viewModeOptions}
        onViewModeChange={mode => updateViewMode(mode as ViewMode)}
        currentViewMode={activeViewMode}
        renderGraph={
          getGraph
            ? navigate => (
                <GraphPanel
                  getGraph={getGraph}
                  activePath={activeFile}
                  onSelect={navigate}
                  scope={graphScope}
                  onScopeChange={updateGraphScope}
                />
              )
            : undefined
        }
      />
      {crud && (
        <>
          <PathDialog
            open={editDialog?.kind === 'create'}
            title={COPY.CREATE_TITLE}
            initialValue={
              editDialog?.kind === 'create' &&
              editDialog.directory !== undefined
                ? editDialog.directory
                : directoryOf(activeFile)
            }
            submitLabel={COPY.CREATE}
            onOpenChange={closeEditDialog}
            allowUpload={Boolean(crud.importFile)}
            onSubmit={async (path, file) => {
              // An uploaded file becomes the note; otherwise an empty one.
              const created =
                file && crud.importFile
                  ? await crud.importFile(file, path)
                  : (await crud.createFile(path), path);
              wrappedUrlSync?.set(created);
              refresh();
            }}
          />
          <PathDialog
            open={editDialog?.kind === 'rename'}
            title={COPY.RENAME_TITLE}
            initialValue={dialogPath ?? ''}
            submitLabel={COPY.RENAME_SUBMIT}
            moveLabel={COPY.MOVE_SUBMIT}
            directories={nodes}
            onOpenChange={closeEditDialog}
            onSubmit={async to => {
              if (!dialogPath || to === dialogPath) return;
              await crud.renameFile(dialogPath, to);
              if (dialogPath === activeFile) wrappedUrlSync?.set(to);
              refresh();
            }}
          />
          <DeleteItemConfirmationDialog
            open={editDialog?.kind === 'delete'}
            onOpenChange={closeEditDialog}
            title={COPY.DELETE_TITLE}
            description={COPY.DELETE_CONFIRM(dialogPath ?? '')}
            confirmLabel={COPY.DELETE}
            deleteItem={async () => {
              if (!dialogPath) return;
              await crud.deleteFiles([dialogPath]);
              handleDeleted([dialogPath]);
            }}
          />
          <DeleteItemConfirmationDialog
            open={editDialog?.kind === 'delete-directory'}
            onOpenChange={closeEditDialog}
            title={COPY.DELETE_FOLDER_TITLE}
            description={COPY.DELETE_FOLDER_CONFIRM(
              dialogPath ?? '',
              editDialog?.kind === 'delete-directory' ? editDialog.count : 0,
            )}
            confirmLabel={COPY.DELETE}
            deleteItem={async () => {
              if (!dialogPath || !crud.deleteDirectory) return;
              await crud.deleteDirectory(dialogPath);
              // The open note may have lived in the folder.
              handleDeleted(
                activeFile.startsWith(`${dialogPath}/`) ? [activeFile] : [],
              );
            }}
          />
        </>
      )}
      {saveContentProp && (
        <EditNoteDialog
          path={editDialog?.kind === 'edit' ? editDialog.path : null}
          getContent={getContent}
          saveContent={saveContentProp}
          onClose={changed => {
            setEditDialog(null);
            if (changed) refresh();
          }}
        />
      )}
      {ai && (
        <AiAssistantDialog
          path={editDialog?.kind === 'ai' ? editDialog.path : null}
          ai={ai}
          getContent={getContent}
          saveContent={saveContent}
          onOpenChange={closeEditDialog}
        />
      )}
    </>
  );
}

export { FILE_PARAM };
