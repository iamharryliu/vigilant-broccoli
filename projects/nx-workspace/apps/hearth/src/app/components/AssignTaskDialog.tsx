'use client';

import { Check, UserX } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Text,
  UserAvatar,
  cn,
} from '@vigilant-broccoli/react-lib';
import { TaskAssignee, getAssigneeLabel } from './tasks.utils';

const OPTION_CLASS =
  'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left border border-border bg-muted hover:bg-accent';
// Matches the highlight of an assigned row in the task list.
const SELECTED_OPTION_CLASS =
  'border-blue-500 bg-blue-200 hover:bg-blue-200 dark:bg-blue-900/50 dark:hover:bg-blue-900/50';

type Props = {
  /** Title of the task being assigned; the dialog is closed when null. */
  taskTitle: string | null;
  assignedUserId: string | null;
  members: TaskAssignee[];
  onAssign: (userId: string | null) => void;
  onClose: () => void;
};

import { useTranslation } from '../i18n';

export function AssignTaskDialog({
  taskTitle,
  assignedUserId,
  members,
  onAssign,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const renderOption = (
    userId: string | null,
    label: string,
    icon: React.ReactNode,
  ) => (
    <button
      key={userId ?? 'unassigned'}
      type="button"
      className={cn(
        OPTION_CLASS,
        assignedUserId === userId && SELECTED_OPTION_CLASS,
      )}
      onClick={() => onAssign(userId)}
    >
      {icon}
      <Text size="2" className="min-w-0 flex-1 truncate">
        {label}
      </Text>
      {assignedUserId === userId && <Check size={14} />}
    </button>
  );

  return (
    <Dialog
      open={taskTitle !== null}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        fullScreenOnMobile
        className="block max-h-[calc(100dvh-2rem)] max-w-sm overflow-y-auto"
      >
        <DialogTitle className="text-xl font-bold">
          {t('TASKS.ASSIGN')}
        </DialogTitle>
        {/* The task text can be long, so it sits below the title, clamped. */}
        <Text
          size="2"
          color="gray"
          as="p"
          title={taskTitle ?? undefined}
          className="mb-3 mt-1 line-clamp-2 break-words"
        >
          {taskTitle}
        </Text>
        <div className="flex flex-col gap-1">
          {renderOption(
            null,
            t('TASKS.UNASSIGNED'),
            <UserX size={20} className="shrink-0" />,
          )}
          {members.map(member =>
            renderOption(
              member.userId,
              getAssigneeLabel(member),
              <UserAvatar name={member.email} size="xsmall" />,
            ),
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
