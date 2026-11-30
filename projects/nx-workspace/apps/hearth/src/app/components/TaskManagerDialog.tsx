'use client';

import { ChangeEvent, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  Textarea,
} from '@vigilant-broccoli/react-lib';
import { JSON_CONTENT_TYPE } from '@vigilant-broccoli/common-js';
import {
  ALL_DAYS,
  describeDays,
  isDaily,
  toDateKey,
} from '@vigilant-broccoli/react-lib-tasks/recurrence';
import { TaskScheduleFields } from '@vigilant-broccoli/react-lib-tasks/task-schedule-fields';
import { RecurringTask, toDefaultTask } from './tasks.utils';
import { useTranslation } from '../i18n';

const RECURRING_TASKS_FILENAME = 'recurring-tasks.json';

const TAB = { RECURRING: 'recurring', IMPORT_EXPORT: 'import-export' } as const;

export type TaskDraft = Omit<RecurringTask, 'id'> & { id: string | null };

const createEmptyDraft = (): TaskDraft => ({
  id: null,
  title: '',
  days: ALL_DAYS,
  monthlyNth: null,
  monthlyDates: null,
  onceDate: toDateKey(new Date()),
});

const isValidSchedule = ({
  days,
  monthlyNth,
  monthlyDates,
  onceDate,
  annualDate,
}: TaskDraft) =>
  !!onceDate ||
  !!annualDate ||
  (monthlyDates
    ? monthlyDates.length > 0
    : days.length > 0 && (!monthlyNth || monthlyNth.length > 0));

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tasks: RecurringTask[];
  onSave: (task: TaskDraft) => void;
  onDelete: (id: string) => void;
  onImport: (tasks: unknown) => void;
};

export function TaskManagerDialog({
  open,
  onOpenChange,
  tasks,
  onSave,
  onDelete,
  onImport,
}: Props) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [tab, setTab] = useState<string>(TAB.RECURRING);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  const updateDraft = (update: (prev: TaskDraft) => TaskDraft) =>
    setDraft(prev => (prev ? update(prev) : prev));

  const canSave =
    !!draft && draft.title.trim() !== '' && isValidSchedule(draft);

  const handleExport = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(tasks.map(toDefaultTask), null, 2)], {
        type: JSON_CONTENT_TYPE,
      }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = RECURRING_TASKS_FILENAME;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setTab(TAB.RECURRING);
      setImportText('');
      setImportError(null);
    }
    onOpenChange(next);
  };

  const importJson = (json: string) => {
    try {
      onImport(JSON.parse(json));
      setImportText('');
      setImportError(null);
    } catch {
      setImportError(t('TASKS.NOT_VALID_JSON'));
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) importJson(await file.text());
  };

  const handleSave = () => {
    if (!draft) return;
    onSave({ ...draft, title: draft.title.trim() });
    setDraft(null);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          fullScreenOnMobile
          className="block max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto"
        >
          <DialogTitle className="mb-3 text-xl font-bold">
            {t('TASKS.MANAGE_TITLE')}
          </DialogTitle>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value={TAB.RECURRING} className="gap-2">
                <Repeat size={16} />
                {t('TABS.RECURRING_TASKS')}
              </TabsTrigger>
              <TabsTrigger value={TAB.IMPORT_EXPORT} className="gap-2">
                <ArrowDownUp size={16} />
                {t('TABS.IMPORT_EXPORT')}
              </TabsTrigger>
            </TabsList>
            <div className="pt-4">
              <TabsContent value={TAB.RECURRING}>
                <Button
                  variant="outline"
                  className="mb-3 w-full"
                  onClick={() => setDraft(createEmptyDraft())}
                >
                  <Plus size={14} />
                  {t('TASKS.ADD_TASK')}
                </Button>

                <div className="flex flex-col gap-1">
                  {tasks.map(task => (
                    <div
                      key={task.id}
                      className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-muted"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <Text size="2" className="max-w-full truncate">
                          {task.title}
                        </Text>
                        <Badge
                          size="1"
                          color={isDaily(task) ? 'blue' : 'purple'}
                        >
                          {describeDays(task)}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('TASKS.EDIT_ARIA', { title: task.title })}
                        onClick={() => setDraft(task)}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('TASKS.DELETE_ARIA', {
                          title: task.title,
                        })}
                        onClick={() => onDelete(task.id)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value={TAB.IMPORT_EXPORT}>
                <div className="flex flex-col gap-3">
                  <Button variant="outline" onClick={handleExport}>
                    <Download size={14} />
                    {t('TASKS.EXPORT')}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => importFileRef.current?.click()}
                  >
                    <Upload size={14} />
                    {t('TASKS.UPLOAD_FILE')}
                  </Button>
                  <input
                    ref={importFileRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <Text size="1" color="gray">
                    {t('TASKS.OR_PASTE')}
                  </Text>
                  <Textarea
                    rows={8}
                    value={importText}
                    placeholder='[{ "title": "Morning dog walk", "days": [0, 1, 2, 3, 4, 5, 6] }]'
                    onChange={e => {
                      setImportText(e.target.value);
                      setImportError(null);
                    }}
                  />
                  {importError && (
                    <Text size="1" color="red">
                      {importError}
                    </Text>
                  )}
                  <Button
                    disabled={!importText.trim()}
                    onClick={() => importJson(importText)}
                  >
                    {t('TASKS.IMPORT_TEXT')}
                  </Button>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={!!draft} onOpenChange={open => !open && setDraft(null)}>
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
                    updateDraft(prev => ({ ...prev, title: e.target.value }))
                  }
                  autoFocus
                />
                <TaskScheduleFields
                  schedule={draft}
                  onChange={update =>
                    updateDraft(prev => ({ ...prev, ...update(prev) }))
                  }
                />
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setDraft(null)}>
                    {t('COMMON.CANCEL')}
                  </Button>
                  <Button disabled={!canSave} onClick={handleSave}>
                    {draft.id ? t('COMMON.SAVE') : t('TASKS.ADD_TASK')}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
