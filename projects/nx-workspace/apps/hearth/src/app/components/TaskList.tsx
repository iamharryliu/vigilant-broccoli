'use client';

import { KeyboardEvent, ReactNode, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Pencil, Settings, Trash2, UserPlus } from 'lucide-react';
import {
  Badge,
  Button,
  DeleteItemConfirmationDialog,
  Input,
  Progress,
  Text,
} from '@vigilant-broccoli/react-lib';
import {
  CheckList,
  CheckListPanel,
  CheckListItem,
} from '@vigilant-broccoli/react-lib-checklist';
import { useTranslation } from '../i18n';
import { useHome } from '../providers/home-provider';
import { useTaskList } from '../hooks/use-task-list';
import { TaskManagerDialog } from './TaskManagerDialog';
import { EditTaskDialog, TaskDraft } from './EditTaskDialog';
import { AssignTaskDialog } from './AssignTaskDialog';
import { ChecklistSkeleton } from './ChecklistSkeleton';
import { ItemCalendarEventDialog } from './ItemCalendarEventDialog';
import { TASK_LIST, TaskListKey } from '../../lib/task-lists';
import { IS_DEV } from '../app.consts';
import {
  GROCERY_SECTION_LABEL,
  GROCERY_SORT_MODE,
  type GrocerySortMode,
} from '../grocery/grocery-sections.consts';
import { getGrocerySection } from '../grocery/grocery-sections';
import { LIST_CONFIG, RecurringTask, getAssigneeLabel } from './tasks.utils';

// Same yellow as the Q3 Eisenhower highlight in react-lib-tasks'
// QUADRANT_COLORS, repeated here so Hearth's Tailwind build generates it.
// Only the left border is yellow: dense rows keep their gray bottom divider.
const RECURRING_ROW_CLASS =
  'bg-yellow-100 dark:bg-yellow-900/20 border-l-4 border-l-yellow-500 pl-2';
const ASSIGNED_ROW_CLASS =
  'bg-blue-100 dark:bg-blue-900/20 border-l-4 border-l-blue-500 pl-2';

type Props = {
  list?: TaskListKey;
  /** Refetches when it changes, e.g. after the assistant adds items. */
  refreshSignal?: number;
  /** Grocery only: shows store-section badges, and in store-section mode orders rows by section. */
  sectionSortMode?: GrocerySortMode;
  onCalendarEventAdded?: () => void;
  /** Rendered above the progress bar, e.g. a list selector. */
  headerPrefix?: ReactNode;
};

const renderSectionBadge = (item: CheckListItem) =>
  item.checked ? null : (
    <Badge variant="soft" size="1">
      {GROCERY_SECTION_LABEL[getGrocerySection(item.title)]}
    </Badge>
  );

export function TaskList({
  list = TASK_LIST.HOME_TASKS,
  refreshSignal,
  sectionSortMode,
  onCalendarEventAdded,
  headerPrefix,
}: Props) {
  const { t } = useTranslation();
  const { addPlaceholder, emptyLabel, listId } = LIST_CONFIG[list];
  const isGrouped = sectionSortMode === GROCERY_SORT_MODE.STORE_SECTION;
  const { selectedHomeId: homeId } = useHome();

  const [managerOpen, setManagerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const [deletingTask, setDeletingTask] = useState<RecurringTask | null>(null);
  const [assigningItem, setAssigningItem] = useState<CheckListItem | null>(
    null,
  );
  const [calendarTitle, setCalendarTitle] = useState<string | null>(null);

  const {
    loading,
    items,
    tasks,
    members,
    progress,
    isOneOff,
    getAssignedUserId,
    getEditDraft,
    addOneOff,
    toggle,
    renameOneOff,
    deleteOneOff,
    reorder,
    saveTask,
    convertOneOff,
    deleteTask,
    importTasks,
    assign,
  } = useTaskList({
    list,
    sectionSortMode,
    refreshSignal,
    paused: !!editingId,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
  );

  const handleAdd = () => {
    const name = newTitle.trim();
    if (!name) return;
    setNewTitle('');
    addOneOff(name);
  };

  const onNewKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleAdd();
  };

  const handleStartEdit = (item: CheckListItem) => {
    // Recurring tasks are renamed in the manager dialog.
    if (!isOneOff(item.id)) return;
    setEditingId(item.id);
    setEditingTitle(item.title);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingTitle('');
  };

  const handleSaveEdit = () => {
    const name = editingTitle.trim();
    if (editingId && name) renameOneOff(editingId, name);
    handleCancelEdit();
  };

  const handleAssign = (assignedUserId: string | null) => {
    if (!assigningItem) return;
    const { id } = assigningItem;
    setAssigningItem(null);
    assign(id, assignedUserId);
  };

  // An assignee who has since left the home is missing from members, so the
  // badge is omitted rather than shown with a bare id.
  const renderItemAccessory = (item: CheckListItem) => {
    const assignedUserId = getAssignedUserId(item.id);
    const assignee = members.find(member => member.userId === assignedUserId);
    return (
      <>
        {sectionSortMode && renderSectionBadge(item)}
        {assignee && (
          <Badge variant="soft" size="1" className="max-w-32 shrink-0 truncate">
            {getAssigneeLabel(assignee)}
          </Badge>
        )}
      </>
    );
  };

  // Recurring rows, pending and completed instances alike, are highlighted so
  // they read apart from one-off tasks. An assigned row takes the blue
  // highlight instead, matching the assignee badge's visibility rule.
  const itemClassName = (item: CheckListItem) => {
    const assignedUserId = getAssignedUserId(item.id);
    if (members.some(member => member.userId === assignedUserId))
      return ASSIGNED_ROW_CLASS;
    return isOneOff(item.id) ? '' : RECURRING_ROW_CLASS;
  };

  const handleEditItem = (item: CheckListItem) => {
    const draft = getEditDraft(item);
    if (draft) setTaskDraft(draft);
  };

  // The checklist's built-in Delete confirms with a generic dialog, so a
  // recurring task, whose deletion ends every future occurrence, gets its own
  // action with a specific confirmation. Completed instances can't be deleted.
  const deleteTaskAction = (item: CheckListItem) => {
    const task = tasks.find(({ id }) => id === item.id);
    return task
      ? [
          {
            label: t('COMMON.DELETE'),
            icon: <Trash2 size={14} />,
            color: 'red' as const,
            onSelect: () => setDeletingTask(task),
          },
        ]
      : [];
  };

  // A completed one-off item can't be edited: saving converts it into a new
  // pending task, which would silently reopen it.
  const canEditItem = (item: CheckListItem) =>
    !(isOneOff(item.id) && item.checked);

  const itemActions = (item: CheckListItem) => [
    {
      label: t('TASKS.ASSIGN'),
      icon: <UserPlus size={14} />,
      onSelect: () => setAssigningItem(item),
    },
    // Dev only for now; the label says so.
    ...(IS_DEV && onCalendarEventAdded
      ? [
          {
            label: `${t('LEISURE.ADD_TO_CALENDAR')} (dev)`,
            onSelect: () => setCalendarTitle(item.title),
          },
        ]
      : []),
    ...(canEditItem(item)
      ? [
          {
            label: t('COMMON.EDIT'),
            icon: <Pencil size={14} />,
            onSelect: () => handleEditItem(item),
          },
        ]
      : []),
    ...deleteTaskAction(item),
  ];

  if (!homeId) return null;

  return (
    <>
      <CheckListPanel
        className="min-h-0 flex-1 gap-3"
        header={
          <>
            {headerPrefix}
            {/* Progress shows only once the list has recurring items. */}
            {progress.total > 0 && (
              <div className="flex items-center gap-3">
                <Progress
                  value={progress.percent}
                  aria-label={t('TASKS.COMPLETED_ARIA')}
                />
                <Text size="1" color="gray" className="shrink-0">
                  {t('TASKS.RECURRING_PROGRESS', {
                    done: progress.done,
                    total: progress.total,
                  })}
                </Text>
              </div>
            )}
            <div className="flex gap-2">
              <Input
                className="grow"
                placeholder={t(addPlaceholder)}
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                onKeyDown={onNewKeyDown}
              />
              <Button onClick={handleAdd} disabled={!newTitle.trim()}>
                {t('COMMON.ADD')}
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label={t('TASKS.MANAGE_ARIA')}
                onClick={() => setManagerOpen(true)}
              >
                <Settings size={16} />
              </Button>
            </div>
          </>
        }
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={reorder}
        >
          {loading ? (
            <ChecklistSkeleton label={t('TASKS.LOADING')} showBadges />
          ) : (
            <CheckList
              items={items}
              enableDragDrop={!isGrouped}
              listId={listId}
              editingItemId={editingId}
              editingItemTitle={editingTitle}
              onToggleCheck={toggle}
              onStartEdit={handleStartEdit}
              onEditChange={setEditingTitle}
              onSaveEdit={handleSaveEdit}
              onCancelEdit={handleCancelEdit}
              editor="input"
              rowVariant="dense"
              size="3"
              editCompleted={false}
              storageKeyPrefix={listId}
              emptyLabel={t(emptyLabel)}
              renderItemAccessory={renderItemAccessory}
              itemClassName={itemClassName}
              itemActions={itemActions}
              // Recurring tasks are deleted through itemActions.
              canDeleteItem={item => isOneOff(item.id)}
              onDeleteItem={item => deleteOneOff(item.id)}
            />
          )}
        </DndContext>
      </CheckListPanel>
      <TaskManagerDialog
        open={managerOpen}
        onOpenChange={setManagerOpen}
        tasks={tasks}
        onSave={saveTask}
        onDelete={deleteTask}
        onImport={importTasks}
      />
      <EditTaskDialog
        draft={taskDraft}
        onDraftChange={update =>
          setTaskDraft(prev => (prev ? update(prev) : prev))
        }
        onSave={task => {
          if (task.id && isOneOff(task.id)) convertOneOff(task.id, task);
          else saveTask(task);
          setTaskDraft(null);
        }}
        onClose={() => setTaskDraft(null)}
      />
      <DeleteItemConfirmationDialog
        open={!!deletingTask}
        onOpenChange={open => !open && setDeletingTask(null)}
        title={t('TASKS.DELETE_TASK_TITLE')}
        description={t('TASKS.DELETE_TASK_DESCRIPTION', {
          title: deletingTask?.title ?? '',
        })}
        confirmLabel={t('COMMON.DELETE')}
        cancelLabel={t('COMMON.CANCEL')}
        deleteItem={async () => {
          if (deletingTask) deleteTask(deletingTask.id);
          setDeletingTask(null);
        }}
      />
      <ItemCalendarEventDialog
        title={calendarTitle}
        onClose={() => setCalendarTitle(null)}
        onCreated={onCalendarEventAdded}
      />
      <AssignTaskDialog
        taskTitle={assigningItem?.title ?? null}
        assignedUserId={
          assigningItem ? getAssignedUserId(assigningItem.id) : null
        }
        members={members}
        onAssign={handleAssign}
        onClose={() => setAssigningItem(null)}
      />
    </>
  );
}
