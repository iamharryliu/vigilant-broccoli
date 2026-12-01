'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Input,
} from '@vigilant-broccoli/react-lib';
import { isValidSchedule } from '@vigilant-broccoli/react-lib-tasks/recurrence';
import { TaskScheduleFields } from '@vigilant-broccoli/react-lib-tasks/task-schedule-fields';
import { RecurringTask } from './tasks.utils';
import { useTranslation } from '../i18n';

export type TaskDraft = Omit<RecurringTask, 'id'> & { id: string | null };

type Props = {
  /** The task being created or edited; the dialog is closed when null. */
  draft: TaskDraft | null;
  onDraftChange: (update: (prev: TaskDraft) => TaskDraft) => void;
  onSave: (task: TaskDraft) => void;
  onClose: () => void;
  /** One-off tasks have a name but no schedule. */
  titleOnly?: boolean;
};

export function EditTaskDialog({
  draft,
  onDraftChange,
  onSave,
  onClose,
  titleOnly = false,
}: Props) {
  const { t } = useTranslation();
  const canSave =
    !!draft &&
    draft.title.trim() !== '' &&
    (titleOnly || isValidSchedule(draft));

  return (
    <Dialog open={!!draft} onOpenChange={open => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        fullScreenOnMobile
        className="block max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto"
      >
        {draft && (
          <>
            <DialogTitle className="mb-3 text-xl font-bold">
              {draft.id ? t('TASKS.EDIT_TASK') : t('TASKS.NEW_TASK')}
            </DialogTitle>
            <div className="flex flex-col gap-3">
              <Input
                placeholder={t('TASKS.TASK_NAME_PLACEHOLDER')}
                value={draft.title}
                onChange={e =>
                  onDraftChange(prev => ({ ...prev, title: e.target.value }))
                }
                autoFocus
              />
              {!titleOnly && (
                <TaskScheduleFields
                  schedule={draft}
                  onChange={update =>
                    onDraftChange(prev => ({ ...prev, ...update(prev) }))
                  }
                />
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={onClose}>
                  {t('COMMON.CANCEL')}
                </Button>
                <Button
                  disabled={!canSave}
                  onClick={() =>
                    onSave({ ...draft, title: draft.title.trim() })
                  }
                >
                  {draft.id ? t('COMMON.SAVE') : t('TASKS.ADD_TASK')}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
