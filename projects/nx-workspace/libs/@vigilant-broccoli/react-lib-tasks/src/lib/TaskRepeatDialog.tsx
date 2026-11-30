'use client';
import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
} from '@vigilant-broccoli/react-lib';
import { ALL_DAYS, isValidSchedule, TaskSchedule } from './recurrence';
import { TaskScheduleFields } from './TaskScheduleFields';

const DEFAULT_SCHEDULE: TaskSchedule = {
  days: ALL_DAYS,
  monthlyNth: null,
  monthlyDates: null,
};

/**
 * Edits one task's repeat schedule. Saving "Does not repeat" (a `onceDate`
 * schedule) clears the schedule, as a one-off task has nothing to repeat.
 */
export const TaskRepeatDialog = ({
  open,
  initial,
  onSave,
  onClose,
}: {
  open: boolean;
  initial: TaskSchedule | null;
  onSave: (schedule: TaskSchedule | null) => void;
  onClose: () => void;
}) => {
  const [draft, setDraft] = useState<TaskSchedule>(initial ?? DEFAULT_SCHEDULE);

  return (
    <Dialog open={open} onOpenChange={next => !next && onClose()}>
      <DialogContent>
        <DialogTitle className="mb-3 text-xl font-bold">Repeat</DialogTitle>
        <div className="flex flex-col gap-3">
          <TaskScheduleFields
            schedule={draft}
            onChange={update =>
              setDraft(prev => ({ ...prev, ...update(prev) }))
            }
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={!isValidSchedule(draft)}
              onClick={() => onSave(draft.onceDate ? null : draft)}
            >
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
