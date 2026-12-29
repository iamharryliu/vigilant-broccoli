'use client';

import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { JSON_CONTENT_TYPE } from '@vigilant-broccoli/common-js';
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  SettingsRow,
  Text,
} from '@vigilant-broccoli/react-lib';
import { HOME_DATA_EXPORT_GROUPS } from '../../lib/export-groups';
import { useAuth } from '../providers/auth-provider';
import { useTranslation } from '../i18n';

// Only these have an /api/<key>/import route.
const IMPORTABLE_KEYS: string[] = ['storage-manager', 'kitchen-planner'];

const EXPORT_OPTIONS = [
  { key: 'kitchen-planner', label: 'Kitchen Planner' },
  { key: 'storage-manager', label: 'Storage Manager' },
  ...HOME_DATA_EXPORT_GROUPS,
]
  .map(({ key, label }) => ({ key, label }))
  .sort((a, b) => a.label.localeCompare(b.label));

const IMPORT_OPTIONS = EXPORT_OPTIONS.filter(({ key }) =>
  IMPORTABLE_KEYS.includes(key),
);

const HOME_DATA_KEYS = HOME_DATA_EXPORT_GROUPS.map(({ key }) => key);

type Option = { key: string; label: string };

const downloadJson = (data: unknown, filename: string) => {
  const url = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : JSON.stringify(data)], {
      type: JSON_CONTENT_TYPE,
    }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const ROW_CLASS =
  'flex items-center gap-3 px-4 py-2 cursor-pointer hover:bg-gray-50';

type OptionListProps = {
  options: Option[];
  selected: Set<string>;
  onChange: (selected: Set<string>) => void;
};

function OptionList({ options, selected, onChange }: OptionListProps) {
  const { t } = useTranslation();
  const allSelected = options.every(({ key }) => selected.has(key));

  const toggle = (key: string) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(next);
  };

  return (
    <div className="border border-border rounded-lg divide-y divide-border">
      <label className={ROW_CLASS}>
        <Checkbox
          checked={allSelected}
          onCheckedChange={() =>
            onChange(
              allSelected ? new Set() : new Set(options.map(({ key }) => key)),
            )
          }
        />
        <Text size="2" weight="medium">
          {t('HOME_SETTINGS.EXPORT.SELECT_ALL')}
        </Text>
      </label>
      {options.map(({ key, label }) => (
        <label key={key} className={ROW_CLASS}>
          <Checkbox
            checked={selected.has(key)}
            onCheckedChange={() => toggle(key)}
          />
          <Text size="2">{label}</Text>
        </label>
      ))}
    </div>
  );
}

type DataDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
};

function DataDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: DataDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        fullScreenOnMobile
        className="block max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto"
      >
        <DialogTitle className="mb-1 text-xl font-bold">{title}</DialogTitle>
        <DialogDescription className="mb-3">{description}</DialogDescription>
        <div className="space-y-3">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

type Props = {
  homeId: number;
};

export function DataTransferRows({ homeId }: Props) {
  const { t } = useTranslation();
  const session = useAuth();
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportSelected, setExportSelected] = useState<Set<string>>(new Set());
  const [importSelected, setImportSelected] = useState<Set<string>>(new Set());
  const importFileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    if (!session?.access_token) return;
    for (const key of exportSelected) {
      const filename = `${key}-export-${homeId}-${Date.now()}.json`;
      const url = HOME_DATA_KEYS.includes(key)
        ? `/api/home-data/export?group=${key}&homeId=${homeId}`
        : `/api/${key}/export?homeId=${homeId}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      downloadJson(await res.text(), filename);
    }
    setExportOpen(false);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session) return;
    const importData = JSON.parse(await file.text());
    for (const key of importSelected) {
      await fetch(`/api/${key}/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          importData,
          homeId,
          userId: session.user.id,
        }),
      });
    }
    if (importFileRef.current) importFileRef.current.value = '';
    setImportOpen(false);
  };

  return (
    <>
      <SettingsRow
        label={t('HOME_SETTINGS.EXPORT.TITLE')}
        description={t('HOME_SETTINGS.EXPORT.EXPORT_DESCRIPTION')}
      >
        <Button variant="outline" onClick={() => setExportOpen(true)}>
          <Download size={14} />
          {t('HOME_SETTINGS.EXPORT.EXPORT')}
        </Button>
        <DataDialog
          open={exportOpen}
          onOpenChange={setExportOpen}
          title={t('HOME_SETTINGS.EXPORT.TITLE')}
          description={t('HOME_SETTINGS.EXPORT.EXPORT_DESCRIPTION')}
        >
          <OptionList
            options={EXPORT_OPTIONS}
            selected={exportSelected}
            onChange={setExportSelected}
          />
          <Button onClick={handleExport} disabled={exportSelected.size === 0}>
            {t('HOME_SETTINGS.EXPORT.EXPORT')}
          </Button>
        </DataDialog>
      </SettingsRow>

      <SettingsRow
        label={t('HOME_SETTINGS.EXPORT.IMPORT_TITLE')}
        description={t('HOME_SETTINGS.EXPORT.IMPORT_DESCRIPTION')}
      >
        <Button variant="outline" onClick={() => setImportOpen(true)}>
          <Upload size={14} />
          {t('HOME_SETTINGS.EXPORT.IMPORT')}
        </Button>
        <DataDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          title={t('HOME_SETTINGS.EXPORT.IMPORT_TITLE')}
          description={t('HOME_SETTINGS.EXPORT.IMPORT_DESCRIPTION')}
        >
          <OptionList
            options={IMPORT_OPTIONS}
            selected={importSelected}
            onChange={setImportSelected}
          />
          <Button
            onClick={() => importFileRef.current?.click()}
            disabled={importSelected.size === 0}
          >
            {t('HOME_SETTINGS.EXPORT.CHOOSE_FILE')}
          </Button>
          <input
            ref={importFileRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
        </DataDialog>
      </SettingsRow>
    </>
  );
}
