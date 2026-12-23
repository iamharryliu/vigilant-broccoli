'use client';

import { ListChecks } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@vigilant-broccoli/react-lib';
import {
  TaskListsManager,
  type TaskListsManagerLabels,
} from '@vigilant-broccoli/react-lib-tasks';
import {
  setDefaultTaskListId,
  useDefaultTaskListId,
} from '../../../libs/default-task-list';
import { STORAGE_MODE, type StorageMode } from '../../../libs/storage-mode';
import { type AuthFetch, useTaskLists } from '../hooks/use-task-lists';
import { useTranslation } from '../i18n';

// Shared by this dialog and the board view's Manage Task Lists dialog.
export function useTaskListsLabels(): TaskListsManagerLabels {
  const { t } = useTranslation();
  return {
    defaultBadge: t('SETTINGS.TASK_LISTS.DEFAULT_BADGE'),
    countTitle: t('SETTINGS.TASK_LISTS.COUNT_TITLE'),
    setDefault: t('SETTINGS.TASK_LISTS.SET_DEFAULT'),
    newPlaceholder: t('SETTINGS.TASK_LISTS.NEW_PLACEHOLDER'),
    create: t('SETTINGS.TASK_LISTS.CREATE'),
    createCta: t('SETTINGS.TASK_LISTS.CREATE_CTA'),
    createTitle: t('SETTINGS.TASK_LISTS.CREATE_TITLE'),
    cancel: t('SETTINGS.DANGER.CANCEL'),
    rename: t('SETTINGS.TASK_LISTS.RENAME'),
    delete: t('SETTINGS.TASK_LISTS.DELETE'),
    defaultUndeletable: t('SETTINGS.TASK_LISTS.DEFAULT_UNDELETABLE'),
    deleteTitle: t('SETTINGS.TASK_LISTS.DELETE_TITLE'),
    deleteDescription: title =>
      t('SETTINGS.TASK_LISTS.DELETE_DESCRIPTION', { title }),
    failed: t('SETTINGS.TASK_LISTS.FAILED'),
    loading: t('SETTINGS.EXPORT.LOADING'),
    loadFailed: t('SETTINGS.EXPORT.LOAD_FAILED'),
    empty: t('SETTINGS.EXPORT.EMPTY'),
    sortBy: t('SETTINGS.TASK_LISTS.SORT_BY'),
    searchPlaceholder: t('SETTINGS.TASK_LISTS.SEARCH_PLACEHOLDER'),
    noMatches: t('SETTINGS.TASK_LISTS.NO_MATCHES'),
    sortDefault: t('SETTINGS.TASK_LISTS.SORT_DEFAULT'),
    sortNameAscending: t('SETTINGS.TASK_LISTS.SORT_NAME_ASCENDING'),
    sortNameDescending: t('SETTINGS.TASK_LISTS.SORT_NAME_DESCENDING'),
    sortCountDescending: t('SETTINGS.TASK_LISTS.SORT_COUNT_DESCENDING'),
    sortCountAscending: t('SETTINGS.TASK_LISTS.SORT_COUNT_ASCENDING'),
    onBoard: t('SETTINGS.TASK_LISTS.ON_BOARD'),
  };
}

// The body mounts only while the dialog is open, so the lists load on demand.
function TaskListsDialogBody({
  authFetch,
  mode,
}: {
  authFetch: AuthFetch;
  mode: StorageMode;
}) {
  const {
    taskLists,
    activeTaskCounts,
    loadFailed,
    createTaskList,
    renameTaskList,
    deleteTaskList,
  } = useTaskLists(authFetch);
  const defaultTaskListId = useDefaultTaskListId(mode);
  const canDeleteFirstList = mode !== STORAGE_MODE.GOOGLE;
  const labels = useTaskListsLabels();

  return (
    <TaskListsManager
      taskLists={taskLists}
      activeTaskCounts={activeTaskCounts}
      loadFailed={loadFailed}
      defaultTaskListId={defaultTaskListId}
      canDeleteFirstList={canDeleteFirstList}
      labels={labels}
      onCreate={createTaskList}
      onRename={renameTaskList}
      onDelete={async taskListId => {
        await deleteTaskList(taskListId);
        if (taskListId === defaultTaskListId) setDefaultTaskListId(mode, null);
      }}
      onSetDefault={taskListId => setDefaultTaskListId(mode, taskListId)}
    />
  );
}

export function TaskListsDialog({
  authFetch,
  mode,
}: {
  authFetch: AuthFetch;
  mode: StorageMode;
}) {
  const { t } = useTranslation();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          aria-label={t('SETTINGS.TASK_LISTS.TITLE')}
          title={t('SETTINGS.TASK_LISTS.TITLE')}
        >
          <ListChecks size={16} />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="block max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[600px] gap-0 overflow-y-auto"
        aria-describedby={undefined}
      >
        <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
          {t('SETTINGS.TASK_LISTS.TITLE')}
        </DialogTitle>
        <TaskListsDialogBody authFetch={authFetch} mode={mode} />
      </DialogContent>
    </Dialog>
  );
}
