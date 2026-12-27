'use client';

import {
  Badge,
  Button,
  CloseButton,
  getCommitType,
  IconButton,
  Input,
  Text,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogClose,
  EllipsisCTA,
  SearchTrigger,
  useFocusSearchShortcut,
} from '@vigilant-broccoli/react-lib';
import {
  formatDueDate,
  KANBAN_LANE_DRAG_TYPE,
  kanbanCollisionDetection,
  KanbanAddLaneButton,
  KanbanLaneDragOverlay,
  KanbanLaneRow,
  KanbanSortableLane,
  useKanbanLaneReorder,
} from '@vigilant-broccoli/react-lib-checklist';
import { CreateTasksDialog } from '../CreateTasksDialog';
import {
  type GoogleTasksAuthAdapter,
  GoogleTasksComponent,
} from '../GoogleTasks';
import {
  EisenhowerQuadrant,
  getEisenhowerQuadrant,
  SortMode,
  SORT_MODE,
} from '../TaskChecklist';
import {
  focusTaskRow,
  TASK_SEARCH_LABEL,
  TaskSearchDialog,
  type TaskSearchItem,
  type TaskSearchList,
} from '../task-search';
import {
  TaskListsManager,
  type TaskListsManagerLabels,
} from '../TaskListsManager';
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog';
import type { Board, KanbanStore, Lane } from './kanban-store';
import {
  type ReactNode,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
  Active,
  Over,
} from '@dnd-kit/core';
import { SortableContext, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ListChecks, Pencil, Plus, GripVertical, Trash2 } from 'lucide-react';
import { HTTP_METHOD, HTTP_HEADERS } from '@vigilant-broccoli/common-js';

const ENDPOINT = {
  TASKS: '/api/tasks',
  TASK_LISTS: '/api/tasks/lists',
  MOVE: '/api/tasks/move',
} as const;

interface TaskList {
  id: string;
  title: string;
}

const STORAGE_KEY_SIDEBAR_OPEN = 'swimlanes-sidebar-open';

const PERSIST_DEBOUNCE_MS = 500;

const DEFAULT_BOARD_NAME = 'Default Board';
const CREATE_TASKS_LABEL = 'Create tasks';

type RenderVoiceAction = (onTranscript: (text: string) => void) => ReactNode;

const createDefaultBoard = (): Board => ({
  id: crypto.randomUUID(),
  name: DEFAULT_BOARD_NAME,
  lanes: [],
});

const DRAG_TYPE = {
  TASK: 'task',
  BOARD: 'board',
} as const;

const LANE_OPACITY = {
  DRAGGING: 0.5,
  DEFAULT: 1,
} as const;

const OVERLAY_CLASSES = {
  BASE: 'rounded shadow-xl border',
  LIGHT: 'bg-white border-gray-200',
  DARK: 'dark:bg-gray-800 dark:border-gray-600',
} as const;

const QUADRANT_OVERLAY_COLORS: Partial<Record<EisenhowerQuadrant, string>> = {
  Q1: 'border-l-4 border-l-red-500',
  Q2: 'border-l-4 border-l-blue-500',
  Q3: 'border-l-4 border-l-yellow-500',
  Q4: 'border-l-4 border-l-green-500',
} as const;

const getDeleteBoardDescription = (name: string) =>
  `Are you sure you want to delete "${name}"? This action cannot be undone.`;

const useBoards = (isAuthenticated: boolean, store: KanbanStore) => {
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string>('');
  const [sortModes, setSortModes] = useState<Record<string, SortMode>>({});
  const [taskLists, setTaskLists] = useState<TaskList[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;
    const hydrate = async () => {
      const result = await store.load();
      if (cancelled) return;

      // A failed fetch must never be treated as "no boards exist yet" — doing
      // so used to fall through to creating and persisting a default board,
      // silently overwriting real saved boards on a transient auth/network
      // error (see this app's CONTEXT.md Nuances).
      if (!result.ok) return;

      const remoteState = result.state;
      if (remoteState && remoteState.boards.length > 0) {
        setBoards(remoteState.boards);
        setActiveBoardId(remoteState.activeBoardId || remoteState.boards[0].id);
        setSortModes(remoteState.sortModes ?? {});
        setHydrated(true);
        return;
      }

      const localState = store.legacy?.read();
      if (localState) {
        const migrated = await store.save(localState);
        if (migrated) store.legacy?.clear();
        if (cancelled) return;
        setBoards(localState.boards);
        setActiveBoardId(localState.activeBoardId);
        setSortModes(localState.sortModes);
        setHydrated(true);
        return;
      }

      // A list-only view may have saved sort modes before any board existed.
      const savedSortModes = remoteState?.sortModes ?? {};
      const defaultBoard = createDefaultBoard();
      await store.save({
        boards: [defaultBoard],
        activeBoardId: defaultBoard.id,
        sortModes: savedSortModes,
      });
      if (cancelled) return;
      setSortModes(savedSortModes);
      setBoards([defaultBoard]);
      setActiveBoardId(defaultBoard.id);
      setHydrated(true);
    };
    hydrate();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, store]);

  useEffect(() => {
    if (!hydrated || boards.length === 0) return;
    const timeout = setTimeout(() => {
      store.save({ boards, activeBoardId, sortModes });
    }, PERSIST_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [boards, activeBoardId, sortModes, hydrated, store]);

  const setSortMode = useCallback((taskListId: string, sortMode: SortMode) => {
    setSortModes(prev =>
      prev[taskListId] === sortMode
        ? prev
        : { ...prev, [taskListId]: sortMode },
    );
  }, []);

  const addBoard = useCallback((name: string) => {
    const newBoard: Board = {
      id: crypto.randomUUID(),
      name,
      lanes: [],
    };
    setBoards(prev => [...prev, newBoard]);
    setActiveBoardId(newBoard.id);
  }, []);

  const removeBoard = useCallback(
    (boardId: string) => {
      setBoards(prev => {
        const filtered = prev.filter(board => board.id !== boardId);
        if (activeBoardId === boardId && filtered.length > 0) {
          setActiveBoardId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeBoardId],
  );

  const renameBoard = useCallback((boardId: string, newName: string) => {
    setBoards(prev =>
      prev.map(board =>
        board.id === boardId ? { ...board, name: newName } : board,
      ),
    );
  }, []);

  const addLane = useCallback((boardId: string, taskListId: string) => {
    const newLane: Lane = {
      id: crypto.randomUUID(),
      taskListId,
    };
    setBoards(prev =>
      prev.map(board =>
        board.id === boardId
          ? { ...board, lanes: [...board.lanes, newLane] }
          : board,
      ),
    );
  }, []);

  const removeLane = useCallback((boardId: string, laneId: string) => {
    setBoards(prev =>
      prev.map(board =>
        board.id === boardId
          ? { ...board, lanes: board.lanes.filter(lane => lane.id !== laneId) }
          : board,
      ),
    );
  }, []);

  const reorderLanes = useCallback((boardId: string, newLanes: Lane[]) => {
    setBoards(prev =>
      prev.map(board =>
        board.id === boardId ? { ...board, lanes: newLanes } : board,
      ),
    );
  }, []);

  const reorderBoards = useCallback((newBoards: Board[]) => {
    setBoards(newBoards);
  }, []);

  const activeBoard = boards.find(board => board.id === activeBoardId);

  return {
    boards,
    activeBoard,
    activeBoardId,
    setActiveBoardId,
    sortModes,
    setSortMode,
    taskLists,
    setTaskLists,
    addBoard,
    removeBoard,
    renameBoard,
    addLane,
    removeLane,
    reorderLanes,
    reorderBoards,
  };
};

interface SortableBoardProps {
  board: Board;
  isActive: boolean;
  onSelect: (boardId: string) => void;
  editingBoardId: string | null;
  canDelete: boolean;
  onDelete: (boardId: string) => void;
  onManageLists: (boardId: string) => void;
  editingBoardName: string;
  onStartEdit: (boardId: string, name: string) => void;
  onSaveEdit: () => void;
  onEditNameChange: (name: string) => void;
  onCancelEdit: () => void;
}

interface DragOverTask {
  id: string;
  title: string;
}

// Mirrors CheckList's dnd-kit `task` payload; see CONTEXT.md before changing.
interface TaskDragData {
  task: { id: string; title: string; notes?: string; due?: string };
  taskListId: string;
}

interface SortableLaneProps {
  auth: GoogleTasksAuthAdapter;
  renderVoiceAction?: RenderVoiceAction;
  lane: Lane;
  taskList: TaskList | undefined;
  boardId: string;
  onRemove: (boardId: string, laneId: string) => void;
  refreshTrigger: number;
  isTaskDragOver: boolean;
  isDraggingTask: boolean;
  dragOverTask: DragOverTask | null;
  sortMode: SortMode | undefined;
  onSortModeChange: (taskListId: string, sortMode: SortMode) => void;
  onTasksCreated: () => void;
  enableRecurrence: boolean;
}

const SortableBoard = ({
  board,
  isActive,
  onSelect,
  editingBoardId,
  canDelete,
  onDelete,
  onManageLists,
  editingBoardName,
  onStartEdit,
  onSaveEdit,
  onEditNameChange,
  onCancelEdit,
}: SortableBoardProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: board.id,
    data: { type: DRAG_TYPE.BOARD, board },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? LANE_OPACITY.DRAGGING : LANE_OPACITY.DEFAULT,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div
        className={`flex justify-between items-center ${`py-1 px-2 rounded hover:bg-[var(--gray-a3)] transition-colors ${
          isActive ? 'border-l-2 border-blue-500 bg-[var(--gray-a3)]' : ''
        }`}`}
      >
        {editingBoardId === board.id ? (
          <Input
            value={editingBoardName}
            onChange={e => onEditNameChange(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') onSaveEdit();
              else if (e.key === 'Escape') onCancelEdit();
            }}
            onBlur={onSaveEdit}
            className="flex-1"
            autoFocus
          />
        ) : (
          <div
            {...attributes}
            {...listeners}
            onClick={() => onSelect(board.id)}
            onDoubleClick={() => onStartEdit(board.id, board.name)}
            className="flex-1 cursor-grab active:cursor-grabbing"
          >
            <Text size="2" weight={isActive ? 'bold' : 'regular'}>
              {board.name}
            </Text>
          </div>
        )}
        {editingBoardId !== board.id && (
          <EllipsisCTA
            actions={[
              {
                label: 'Rename',
                icon: <Pencil size={16} />,
                onSelect: () => onStartEdit(board.id, board.name),
              },
              {
                label: 'Manage task lists',
                icon: <ListChecks size={16} />,
                onSelect: () => onManageLists(board.id),
              },
              {
                label: 'Delete',
                icon: <Trash2 size={16} />,
                color: 'red',
                separatorBefore: true,
                disabled: !canDelete,
                onSelect: () => onDelete(board.id),
                confirm: {
                  description: getDeleteBoardDescription(board.name),
                  confirmLabel: 'Delete',
                },
              },
            ]}
          />
        )}
      </div>
    </div>
  );
};

const SortableLane = ({
  auth,
  renderVoiceAction,
  lane,
  taskList,
  boardId,
  onRemove,
  refreshTrigger,
  isTaskDragOver,
  isDraggingTask,
  dragOverTask,
  sortMode,
  onSortModeChange,
  onTasksCreated,
  enableRecurrence,
}: SortableLaneProps) => {
  const laneHighlight = isTaskDragOver
    ? 'bg-blue-50 dark:bg-blue-950'
    : isDraggingTask
      ? 'ring-1 ring-dashed ring-gray-300 dark:ring-gray-600'
      : '';

  return (
    <KanbanSortableLane
      lane={lane}
      isOver={isTaskDragOver}
      className={`gap-2 w-80 transition-all duration-150 h-full overflow-hidden ${laneHighlight}`}
    >
      {dragHandleProps => (
        <div className="flex-1 overflow-y-auto min-h-0">
          <GoogleTasksComponent
            auth={auth}
            taskListId={lane.taskListId}
            showSelector={false}
            enableDragDrop={true}
            enableSearch={false}
            enableRecurrence={enableRecurrence}
            titleProps={dragHandleProps}
            headerActions={
              <ConfirmDeleteDialog
                trigger={<CloseButton />}
                title="Remove Lane"
                description={`Remove "${taskList?.title ?? 'this lane'}" from the board?`}
                onConfirm={() => onRemove(boardId, lane.id)}
              />
            }
            refreshTrigger={refreshTrigger}
            disableInternalDndContext={true}
            dragOverTask={dragOverTask}
            sortMode={sortMode ?? SORT_MODE.DEFAULT}
            onSortModeChange={onSortModeChange}
            addTaskActions={
              <CreateTasksDialog
                trigger={
                  <IconButton
                    icon="bot"
                    variant="outline"
                    aria-label={CREATE_TASKS_LABEL}
                  />
                }
                auth={auth}
                taskListId={lane.taskListId}
                onCreated={onTasksCreated}
                renderVoiceAction={renderVoiceAction}
              />
            }
          />
        </div>
      )}
    </KanbanSortableLane>
  );
};

const TaskDragOverlay = ({
  task,
}: {
  task: { title: string; notes?: string; due?: string };
}) => {
  const quadrant = getEisenhowerQuadrant(task.title);
  const commitType = getCommitType(task.title);
  const quadrantClass = QUADRANT_OVERLAY_COLORS[quadrant] ?? '';

  return (
    <div
      className={`${OVERLAY_CLASSES.BASE} ${OVERLAY_CLASSES.LIGHT} ${OVERLAY_CLASSES.DARK} p-3 max-w-72 rotate-2 ${quadrantClass}`}
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <GripVertical size={15} className="opacity-60 flex-shrink-0" />
          <Text size="2" weight="medium" className="line-clamp-2">
            {task.title}
          </Text>
        </div>
        {task.notes && (
          <Text size="1" color="gray" className="ml-5 line-clamp-1">
            {task.notes}
          </Text>
        )}
        <div className="flex gap-2 items-center ml-5">
          {task.due && (
            <Text size="1" color="blue">
              {formatDueDate(task.due)}
            </Text>
          )}
          {commitType !== 'other' && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
              {commitType}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const BoardDragOverlay = ({ name }: { name: string }) => (
  <div
    className={`${OVERLAY_CLASSES.BASE} ${OVERLAY_CLASSES.LIGHT} ${OVERLAY_CLASSES.DARK} py-1.5 px-3 border-l-2 border-l-blue-500 rotate-1`}
  >
    <Text size="2" weight="bold">
      {name}
    </Text>
  </div>
);

// eslint-disable-next-line complexity
export const KanbanBoards = ({
  auth,
  store,
  renderVoiceAction,
  enableRecurrence = false,
  defaultTaskListId,
  onSetDefaultTaskList,
  canDeleteFirstList,
  taskListsLabels,
}: {
  auth: GoogleTasksAuthAdapter;
  // Stable across renders: a new store reloads the boards.
  store: KanbanStore;
  renderVoiceAction?: RenderVoiceAction;
  // Same as GoogleTasksComponent's: off for Google storage, which has no recurrence field.
  enableRecurrence?: boolean;
  // The Manage Task Lists dialog shows its default badge and menu item only
  // when `onSetDefaultTaskList` is passed; null clears the default.
  defaultTaskListId?: string | null;
  onSetDefaultTaskList?: (taskListId: string | null) => void;
  // False where the store refuses to delete its first list (Google).
  canDeleteFirstList?: boolean;
  taskListsLabels?: Partial<TaskListsManagerLabels>;
}) => {
  const { authFetch } = auth;
  const status = auth.useAuthStatus();
  const {
    boards,
    activeBoard,
    activeBoardId,
    setActiveBoardId,
    sortModes,
    setSortMode,
    taskLists,
    setTaskLists,
    addBoard,
    removeBoard,
    renameBoard,
    addLane,
    removeLane,
    reorderLanes,
    reorderBoards,
  } = useBoards(status === 'authenticated', store);
  const [activeTask, setActiveTask] = useState<TaskDragData | null>(null);
  const [activeBoard_dnd, setActiveBoard_dnd] = useState<Board | null>(null);
  const [overTaskListId, setOverTaskListId] = useState<string | null>(null);
  const laneReorder = useKanbanLaneReorder({
    lanes: activeBoard?.lanes ?? [],
    onReorder: lanes => activeBoard && reorderLanes(activeBoard.id, lanes),
    // A lane dragged over a task row or list resolves to the lane that holds that list.
    resolveOverLaneId: (over, lanes) =>
      over.data.current?.type === KANBAN_LANE_DRAG_TYPE
        ? String(over.id)
        : lanes.find(l => l.taskListId === over.data.current?.taskListId)?.id,
  });
  const activeLane = laneReorder.activeLane;
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showNewBoardForm, setShowNewBoardForm] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [editingBoardName, setEditingBoardName] = useState('');
  // The board whose task lists the manage dialog edits, not necessarily the one on screen.
  const [managedBoardId, setManagedBoardId] = useState<string | null>(null);
  const managedBoard = boards.find(board => board.id === managedBoardId);
  const showManageLists = managedBoard !== undefined;
  const [activeTaskCounts, setActiveTaskCounts] = useState<
    Record<string, number>
  >({});
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  useFocusSearchShortcut(openSearch, { enabled: !searchOpen });
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    const stored = localStorage.getItem(STORAGE_KEY_SIDEBAR_OPEN);
    return stored === null ? true : stored === 'true';
  });

  const setSidebar = useCallback((open: boolean) => {
    setSidebarOpen(open);
    localStorage.setItem(STORAGE_KEY_SIDEBAR_OPEN, String(open));
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  useEffect(() => {
    if (status !== 'authenticated') return;

    const fetchTaskLists = async () => {
      try {
        const response = await authFetch(ENDPOINT.TASK_LISTS);
        const data = await response.json();

        if (response.ok && data.taskLists) {
          setTaskLists(data.taskLists);
        }
      } catch (err) {
        console.error('Error fetching task lists:', err);
      }
    };
    fetchTaskLists();
  }, [status, authFetch, setTaskLists]);

  // Counting costs one Google Tasks call per list, so it runs only while the dialog is open.
  useEffect(() => {
    if (!showManageLists) return;

    const fetchActiveTaskCounts = async () => {
      try {
        const response = await authFetch(
          `${ENDPOINT.TASK_LISTS}?includeActiveCounts=true`,
        );
        const data = await response.json();
        if (response.ok && data.activeTaskCounts) {
          setActiveTaskCounts(data.activeTaskCounts);
        }
      } catch (err) {
        console.error('Error fetching active task counts:', err);
      }
    };
    fetchActiveTaskCounts();
  }, [showManageLists, authFetch]);

  // Only lists with a lane can be shown, so search covers those; each list is
  // attributed to the active board first, then to the first board holding it.
  const searchLists = useMemo(() => {
    const orderedBoards = [
      ...boards.filter(board => board.id === activeBoardId),
      ...boards.filter(board => board.id !== activeBoardId),
    ];
    const seen = new Set<string>();
    return orderedBoards.flatMap(board =>
      board.lanes.flatMap((lane): TaskSearchList[] => {
        if (seen.has(lane.taskListId)) return [];
        seen.add(lane.taskListId);
        const title =
          taskLists.find(list => list.id === lane.taskListId)?.title ?? '';
        return [{ id: lane.taskListId, title, prefix: board.name }];
      }),
    );
  }, [boards, activeBoardId, taskLists]);

  const handleSearchSelect = useCallback(
    (item: TaskSearchItem) => {
      const board =
        [activeBoard, ...boards].find(b =>
          b?.lanes.some(lane => lane.taskListId === item.taskListId),
        ) ?? null;
      if (board) setActiveBoardId(board.id);
      focusTaskRow(item.id);
    },
    [activeBoard, boards, setActiveBoardId],
  );

  const handleDeleteList = useCallback(
    async (taskListId: string) => {
      const response = await authFetch(
        `${ENDPOINT.TASK_LISTS}?taskListId=${taskListId}`,
        { method: 'DELETE' },
      );
      if (!response.ok) throw new Error('Failed to delete task list');
      setTaskLists(prev => prev.filter(list => list.id !== taskListId));
      boards.forEach(board => {
        const lane = board.lanes.find(l => l.taskListId === taskListId);
        if (lane) removeLane(board.id, lane.id);
      });
    },
    [authFetch, boards, removeLane, setTaskLists],
  );

  const handleRenameList = useCallback(
    async (taskListId: string, title: string) => {
      const response = await authFetch(
        `${ENDPOINT.TASK_LISTS}?taskListId=${taskListId}`,
        {
          method: HTTP_METHOD.PATCH,
          headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
          body: JSON.stringify({ title }),
        },
      );
      if (!response.ok) throw new Error('Failed to rename task list');
      setTaskLists(prev =>
        prev.map(list => (list.id === taskListId ? { ...list, title } : list)),
      );
    },
    [authFetch, setTaskLists],
  );

  // A list created from the manager joins the active board.
  const createListOnBoard = useCallback(
    async (boardId: string, title: string) => {
      const response = await authFetch(ENDPOINT.TASK_LISTS, {
        method: HTTP_METHOD.POST,
        headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
        body: JSON.stringify({ title }),
      });
      const data = await response.json();
      if (!response.ok || !data.taskList) {
        throw new Error('Failed to create task list');
      }
      setTaskLists(prev => [...prev, data.taskList]);
      addLane(boardId, data.taskList.id);
    },
    [authFetch, setTaskLists, addLane],
  );

  const handleCreateManagedList = useCallback(
    async (title: string) => {
      if (managedBoard) await createListOnBoard(managedBoard.id, title);
    },
    [managedBoard, createListOnBoard],
  );

  const handleToggleLane = useCallback(
    (taskListId: string, on: boolean) => {
      if (!managedBoard) return;
      if (on) {
        addLane(managedBoard.id, taskListId);
        return;
      }
      const lane = managedBoard.lanes.find(l => l.taskListId === taskListId);
      if (lane) removeLane(managedBoard.id, lane.id);
    },
    [managedBoard, addLane, removeLane],
  );

  const handleAddBoard = useCallback(() => {
    if (newBoardName.trim()) {
      addBoard(newBoardName.trim());
      setNewBoardName('');
      setShowNewBoardForm(false);
    }
  }, [newBoardName, addBoard]);

  const handleStartEditBoard = useCallback(
    (boardId: string, currentName: string) => {
      setEditingBoardId(boardId);
      setEditingBoardName(currentName);
    },
    [],
  );

  const handleSaveEditBoard = useCallback(() => {
    if (editingBoardId && editingBoardName.trim()) {
      renameBoard(editingBoardId, editingBoardName.trim());
    }
    setEditingBoardId(null);
    setEditingBoardName('');
  }, [editingBoardId, editingBoardName, renameBoard]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      if (laneReorder.onDragStart(event)) return;
      const { active } = event;
      const dragType = active.data.current?.type;

      if (dragType === DRAG_TYPE.TASK) {
        setActiveTask(active.data.current as TaskDragData);
      } else if (dragType === DRAG_TYPE.BOARD) {
        setActiveBoard_dnd(active.data.current?.board);
      }
    },
    [laneReorder],
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      if (laneReorder.onDragOver(event)) return;
      const { active, over } = event;
      if (active.data.current?.type === DRAG_TYPE.TASK) {
        setOverTaskListId(over?.data.current?.taskListId ?? null);
      }
    },
    [laneReorder],
  );

  const handleTaskReorder = useCallback(
    async (taskListId: string, taskId: string, overTaskId: string) => {
      const response = await authFetch(
        `${ENDPOINT.TASKS}?taskListId=${taskListId}`,
      );
      const data = await response.json();
      if (!response.ok || !data.tasks) return;

      const tasks: { id: string }[] = data.tasks.filter(
        (t: { status: string }) => t.status !== 'completed',
      );
      const activeIndex = tasks.findIndex(t => t.id === taskId);
      const overIndex = tasks.findIndex(t => t.id === overTaskId);
      if (activeIndex === -1 || overIndex === -1) return;

      const reordered = [...tasks];
      const [moved] = reordered.splice(activeIndex, 1);
      reordered.splice(overIndex, 0, moved);

      const newIndex = reordered.findIndex(t => t.id === taskId);
      const previousTaskId = newIndex > 0 ? reordered[newIndex - 1].id : null;

      await authFetch(ENDPOINT.MOVE, {
        method: HTTP_METHOD.POST,
        headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
        body: JSON.stringify({
          taskListId,
          taskId,
          previous: previousTaskId,
        }),
      });

      setRefreshTrigger(prev => prev + 1);
    },
    [authFetch],
  );

  const handleTaskCrossListMove = useCallback(
    async (
      taskData: TaskDragData,
      sourceListId: string,
      targetListId: string,
    ) => {
      const createResponse = await authFetch(ENDPOINT.TASKS, {
        method: HTTP_METHOD.POST,
        headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
        body: JSON.stringify({
          taskListId: targetListId,
          title: taskData.task.title,
          notes: taskData.task.notes,
        }),
      });

      if (!createResponse.ok) return;

      await authFetch(
        `${ENDPOINT.TASKS}?taskListId=${sourceListId}&taskId=${taskData.task.id}`,
        { method: 'DELETE' },
      );

      setRefreshTrigger(prev => prev + 1);
    },
    [authFetch],
  );

  const handleTaskDragEnd = useCallback(
    async (active: Active, over: Over | null) => {
      setActiveTask(null);
      setOverTaskListId(null);

      if (!over || active.id === over.id) return;

      const overType = over.data.current?.type;
      if (overType !== 'task' && overType !== 'taskList') return;

      const taskData = active.data.current as TaskDragData | undefined;
      const sourceListId = taskData?.taskListId;
      const targetListId = over.data.current?.taskListId;

      if (!taskData || !sourceListId || !targetListId) return;

      if (sourceListId === targetListId) {
        if (overType === 'task') {
          await handleTaskReorder(
            sourceListId,
            active.id as string,
            over.id as string,
          );
        }
        return;
      }

      await handleTaskCrossListMove(taskData, sourceListId, targetListId);
    },
    [handleTaskReorder, handleTaskCrossListMove],
  );

  const handleBoardDragEnd = useCallback(
    (active: Active, over: Over | null) => {
      setActiveBoard_dnd(null);
      if (!over || active.id === over.id) return;

      const oldIndex = boards.findIndex(board => board.id === active.id);
      const newIndex = boards.findIndex(board => board.id === over.id);

      if (oldIndex === -1 || newIndex === -1) return;

      const newBoards = arrayMove(boards, oldIndex, newIndex);
      reorderBoards(newBoards);
    },
    [boards, reorderBoards],
  );

  const resetDragState = useCallback(() => {
    setActiveTask(null);
    setActiveBoard_dnd(null);
    setOverTaskListId(null);
    laneReorder.onDragCancel();
  }, [laneReorder]);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      const dragType = active.data.current?.type;

      if (!laneReorder.onDragEnd(event)) {
        if (dragType === DRAG_TYPE.BOARD) {
          handleBoardDragEnd(active, over);
        } else if (dragType === DRAG_TYPE.TASK) {
          await handleTaskDragEnd(active, over);
        }
      }

      resetDragState();
    },
    [handleBoardDragEnd, handleTaskDragEnd, laneReorder, resetDragState],
  );

  const boardTaskListIds = useMemo(
    () => new Set(managedBoard?.lanes.map(lane => lane.taskListId)),
    [managedBoard],
  );

  if (status === 'unauthenticated') {
    void auth.signInWithGoogle();
    return null;
  }

  if (!activeBoard) {
    return null;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={kanbanCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={resetDragState}
    >
      <div className="flex h-full">
        <div
          className={`transition-all duration-300 border-r flex flex-col gap-4 overflow-hidden ${
            sidebarOpen ? 'w-64 p-4 overflow-y-auto' : 'w-0 p-0 border-r-0'
          }`}
        >
          {sidebarOpen && (
            <>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1">
                  <IconButton
                    variant="ghost"
                    icon="panel-left-close"
                    onClick={() => setSidebar(false)}
                  />
                  <Text size="4" weight="bold">
                    Boards
                  </Text>
                </div>
                <div className="flex gap-1">
                  <Dialog
                    open={showManageLists}
                    onOpenChange={open => {
                      if (!open) setManagedBoardId(null);
                    }}
                  >
                    <DialogContent
                      className="block w-[calc(100%-2rem)] max-w-[600px] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto"
                      aria-describedby={undefined}
                      showCloseButton={false}
                    >
                      <DialogTitle className="mb-3 flex items-center gap-2 text-xl font-bold leading-7 tracking-normal">
                        Board Task Lists
                        <Badge color="blue">{managedBoard?.name}</Badge>
                      </DialogTitle>
                      <TaskListsManager
                        taskLists={taskLists}
                        activeTaskCounts={activeTaskCounts}
                        defaultTaskListId={defaultTaskListId}
                        canDeleteFirstList={canDeleteFirstList}
                        boardTaskListIds={boardTaskListIds}
                        labels={taskListsLabels}
                        onCreate={handleCreateManagedList}
                        onRename={handleRenameList}
                        onDelete={handleDeleteList}
                        onSetDefault={onSetDefaultTaskList}
                        onToggleLane={handleToggleLane}
                      />
                      <div className="flex justify-end mt-4">
                        <DialogClose asChild>
                          <Button variant="secondary">Close</Button>
                        </DialogClose>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Dialog
                    open={showNewBoardForm}
                    onOpenChange={setShowNewBoardForm}
                  >
                    <DialogTrigger asChild>
                      <Button size="icon" variant="ghost">
                        <Plus size={14} />
                      </Button>
                    </DialogTrigger>
                    <DialogContent
                      className="block w-[calc(100%-2rem)] max-w-[600px] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto"
                      aria-describedby={undefined}
                      showCloseButton={false}
                    >
                      <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
                        Add Board
                      </DialogTitle>
                      <div className="flex flex-col gap-3">
                        <Input
                          placeholder="Board name..."
                          value={newBoardName}
                          onChange={e => setNewBoardName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') handleAddBoard();
                          }}
                          autoFocus
                        />
                        <div className="flex gap-3 justify-end">
                          <DialogClose asChild>
                            <Button variant="secondary">Cancel</Button>
                          </DialogClose>
                          <Button
                            onClick={handleAddBoard}
                            disabled={!newBoardName.trim()}
                          >
                            Add Board
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              <SortableContext items={boards.map(b => b.id)}>
                <div className="flex flex-col gap-1">
                  {boards.map(board => (
                    <SortableBoard
                      key={board.id}
                      board={board}
                      isActive={activeBoardId === board.id}
                      onSelect={setActiveBoardId}
                      editingBoardId={editingBoardId}
                      canDelete={boards.length > 1}
                      onDelete={removeBoard}
                      onManageLists={setManagedBoardId}
                      editingBoardName={editingBoardName}
                      onStartEdit={handleStartEditBoard}
                      onSaveEdit={handleSaveEditBoard}
                      onEditNameChange={setEditingBoardName}
                      onCancelEdit={() => {
                        setEditingBoardId(null);
                        setEditingBoardName('');
                      }}
                    />
                  ))}
                </div>
              </SortableContext>
            </>
          )}
        </div>

        <div className="flex-1 overflow-hidden">
          <div className="flex flex-col gap-4 w-full h-full p-4">
            <div className="flex items-center gap-2">
              {!sidebarOpen && (
                <IconButton
                  variant="ghost"
                  icon="panel-left-open"
                  onClick={() => setSidebar(true)}
                />
              )}
              <Text size="4" weight="bold">
                {activeBoard.name}
              </Text>
              <SearchTrigger
                className="ml-auto"
                label={TASK_SEARCH_LABEL}
                placeholder={`${TASK_SEARCH_LABEL}...`}
                onClick={openSearch}
              />
            </div>
            <KanbanLaneRow laneIds={laneReorder.lanes.map(l => l.id)}>
              {laneReorder.lanes.map(lane => {
                const taskList = taskLists.find(
                  list => list.id === lane.taskListId,
                );
                return (
                  <SortableLane
                    key={lane.id}
                    auth={auth}
                    renderVoiceAction={renderVoiceAction}
                    lane={lane}
                    taskList={taskList}
                    boardId={activeBoardId}
                    onRemove={removeLane}
                    refreshTrigger={refreshTrigger}
                    isTaskDragOver={overTaskListId === lane.taskListId}
                    isDraggingTask={!!activeTask}
                    dragOverTask={
                      activeTask &&
                      overTaskListId === lane.taskListId &&
                      activeTask.taskListId !== lane.taskListId
                        ? {
                            id: activeTask.task.id,
                            title: activeTask.task.title,
                          }
                        : null
                    }
                    sortMode={sortModes[lane.taskListId]}
                    onSortModeChange={setSortMode}
                    onTasksCreated={() => setRefreshTrigger(prev => prev + 1)}
                    enableRecurrence={enableRecurrence}
                  />
                );
              })}
              <div className="ml-2 flex">
                <KanbanAddLaneButton
                  onClick={() => setManagedBoardId(activeBoardId)}
                />
              </div>
            </KanbanLaneRow>
          </div>
        </div>
      </div>

      <TaskSearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        lists={searchLists}
        authFetch={authFetch}
        onSelect={handleSearchSelect}
      />

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <TaskDragOverlay task={activeTask.task} />
        ) : activeLane ? (
          <KanbanLaneDragOverlay
            title={
              taskLists.find(list => list.id === activeLane.taskListId)
                ?.title || 'Unknown List'
            }
          />
        ) : activeBoard_dnd ? (
          <BoardDragOverlay name={activeBoard_dnd.name} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
