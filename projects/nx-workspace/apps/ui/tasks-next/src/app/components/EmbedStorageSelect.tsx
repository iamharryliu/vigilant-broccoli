'use client';

import { Cloud, Database, HardDrive } from 'lucide-react';
import { EMBED_STORAGE, EmbedStorage } from '@vigilant-broccoli/common-js';
import { Select } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';

const OPTIONS = [
  EMBED_STORAGE.GOOGLE,
  EMBED_STORAGE.DATABASE,
  EMBED_STORAGE.LOCAL,
];

const LABEL_KEY = {
  [EMBED_STORAGE.GOOGLE]: 'MODE.GOOGLE',
  [EMBED_STORAGE.DATABASE]: 'MODE.DATABASE',
  [EMBED_STORAGE.LOCAL]: 'MODE.LOCAL',
} as const;

const ICON = {
  [EMBED_STORAGE.GOOGLE]: <Cloud size={16} />,
  [EMBED_STORAGE.DATABASE]: <Database size={16} />,
  [EMBED_STORAGE.LOCAL]: <HardDrive size={16} />,
};

// Frame-local: the frame's own browser storage is partitioned, so the choice
// lives in state and the embedder's `storage` param seeds it on each load.
export function EmbedStorageSelect({
  value,
  onChange,
}: {
  value: EmbedStorage;
  onChange: (storage: EmbedStorage) => void;
}) {
  const { t } = useTranslation();
  return (
    <Select
      aria-label={t('SETTINGS.STORAGE.TITLE')}
      value={value}
      options={OPTIONS}
      onValueChange={onChange}
      renderItem={option => (
        <span className="flex items-center gap-2">
          {ICON[option]}
          {t(LABEL_KEY[option])}
        </span>
      )}
    />
  );
}
