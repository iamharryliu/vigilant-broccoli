'use client';

import { useState } from 'react';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Input,
} from '@vigilant-broccoli/react-lib';
import type { KanbanStore } from '@vigilant-broccoli/react-lib-tasks';
import { setDefaultTaskListId } from '../../../libs/default-task-list';
import { STORAGE_MODE, type StorageMode } from '../../../libs/storage-mode';
import { API_ENDPOINT } from '../app.const';
import {
  type AuthFetch,
  type TaskList,
  fetchJson,
} from '../hooks/use-task-lists';
import { useTranslation } from '../i18n';

const MODE_LABEL_KEY = {
  [STORAGE_MODE.GOOGLE]: 'MODE.GOOGLE',
  [STORAGE_MODE.DATABASE]: 'MODE.DATABASE',
  [STORAGE_MODE.LOCAL]: 'MODE.LOCAL',
} as const;

const EMPTY_BOARDS_STATE = { boards: [], activeBoardId: '', sortModes: {} };

const deleteAllTasks = async (authFetch: AuthFetch, taskListId: string) => {
  const { tasks } = await fetchJson<{ tasks: { id: string }[] }>(
    authFetch,
    `${API_ENDPOINT.TASKS}?${new URLSearchParams({ taskListId })}`,
  );
  for (const { id } of tasks) {
    await fetchJson(
      authFetch,
      `${API_ENDPOINT.TASKS}?${new URLSearchParams({ taskListId, taskId: id })}`,
      { method: HTTP_METHOD.DELETE },
    );
  }
};

// Everything the active storage holds: its task lists and tasks, its kanban
// boards and the default list choice.
export function DeleteAllData({
  authFetch,
  kanbanStore,
  mode,
  taskLists,
  deleteTaskLists,
}: {
  authFetch: AuthFetch;
  kanbanStore: KanbanStore;
  mode: StorageMode;
  taskLists: TaskList[] | null;
  deleteTaskLists: (taskListIds: string[]) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [typedName, setTypedName] = useState('');
  // Google keeps its first list, so that one is emptied instead of deleted.
  const keepsFirstList = mode === STORAGE_MODE.GOOGLE;
  const storage = t(MODE_LABEL_KEY[mode]);
  const canConfirm = typedName.trim().toLowerCase() === storage.toLowerCase();

  const deleteAll = async () => {
    setFailed(false);
    try {
      const lists = taskLists ?? [];
      if (keepsFirstList && lists[0]) {
        await deleteAllTasks(authFetch, lists[0].id);
      }
      await deleteTaskLists(
        lists
          .filter((_, index) => !keepsFirstList || index !== 0)
          .map(list => list.id),
      );
      if (!(await kanbanStore.save(EMPTY_BOARDS_STATE))) {
        throw new Error('Boards not cleared');
      }
      setDefaultTaskListId(mode, null);
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-destructive p-4">
      <h2 className="font-semibold text-destructive">
        {t('SETTINGS.DANGER.TITLE')}
      </h2>
      <p className="text-sm text-muted-foreground">
        {t(
          keepsFirstList
            ? 'SETTINGS.DANGER.DESCRIPTION_KEEPS_DEFAULT'
            : 'SETTINGS.DANGER.DESCRIPTION',
          { storage },
        )}
      </p>
      <AlertDialog
        open={open}
        onOpenChange={next => {
          setOpen(next);
          setTypedName('');
        }}
      >
        <AlertDialogTrigger asChild>
          <Button className="w-min" variant="destructive">
            {t('SETTINGS.DANGER.SUBMIT')}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="sm:max-w-[425px]">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('SETTINGS.DANGER.CONFIRM_TITLE', { storage })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('SETTINGS.DANGER.CONFIRM_DESCRIPTION', { storage })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            autoFocus
            aria-label={t('SETTINGS.DANGER.TYPE_TO_CONFIRM', { storage })}
            placeholder={storage}
            value={typedName}
            onChange={event => setTypedName(event.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            {t('SETTINGS.DANGER.TYPE_TO_CONFIRM', { storage })}
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="outline">{t('SETTINGS.DANGER.CANCEL')}</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                disabled={!canConfirm}
                onClick={async event => {
                  event.preventDefault();
                  await deleteAll();
                  setOpen(false);
                }}
              >
                {t('SETTINGS.DANGER.SUBMIT')}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {failed && (
        <p className="text-destructive">{t('SETTINGS.DANGER.FAILED')}</p>
      )}
    </div>
  );
}
