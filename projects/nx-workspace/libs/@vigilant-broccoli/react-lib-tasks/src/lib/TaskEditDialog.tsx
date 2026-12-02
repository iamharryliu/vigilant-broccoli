'use client';
import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Input,
} from '@vigilant-broccoli/react-lib';
import { ALL_DAYS, isValidSchedule, TaskSchedule } from './recurrence';
import { TaskScheduleFields } from './TaskScheduleFields';

const DEFAULT_SCHEDULE: TaskSchedule = {
  days: ALL_DAYS,
  monthlyNth: null,
  monthlyDates: null,
};

/**
 * Edits one task's title and, when `showSchedule` is set, its repeat schedule.
 * Saving "Does not repeat" (a `onceDate` schedule) clears the schedule, as a
 * one-off task has nothing to repeat.
 */
export const TaskEditDialog = ({
  open,
  initialTitle,
  initial,
  showSchedule,
  onSave,
  onClose,
}: {
  open: boolean;
  initialTitle: string;
  initial: TaskSchedule | null;
  showSchedule: boolean;
  onSave: (title: string, schedule: TaskSchedule | null) => void;
  onClose: () => void;
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [draft, setDraft] = useState<TaskSchedule>(initial ?? DEFAULT_SCHEDULE);

  const canSave =
    title.trim() !== '' && (!showSchedule || isValidSchedule(draft));

  return (
    <Dialog open={open} onOpenChange={next => !next && onClose()}>
      <DialogContent>
        <DialogTitle className="mb-3 text-xl font-bold">Edit task</DialogTitle>
        <div className="flex flex-col gap-3">
          <Input
            placeholder="Task name"
            value={title}
            onChange={e => setTitle(e.target.value)}
            autoFocus
          />
          {showSchedule && (
            <TaskScheduleFields
              schedule={draft}
              onChange={update =>
                setDraft(prev => ({ ...prev, ...update(prev) }))
              }
            />
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={!canSave}
              onClick={() =>
                onSave(
                  title.trim(),
                  showSchedule && !draft.onceDate ? draft : null,
                )
              }
            >
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
