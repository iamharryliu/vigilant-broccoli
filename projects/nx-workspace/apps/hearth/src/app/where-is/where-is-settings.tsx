'use client';

import { useState } from 'react';
import { IconButton, Text } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { generateQrDataUrl, whereIsShareUrl } from './where-is-qr';
import {
  PrintableStorageArea,
  WhereIsPrintSheet,
} from './where-is-print-sheet';

type Props = {
  items: { id: string; title: string }[];
};

export const WhereIsSettings = ({ items }: Props) => {
  const { t } = useTranslation();
  const [preparing, setPreparing] = useState(false);
  const [areas, setAreas] = useState<PrintableStorageArea[] | null>(null);

  const handlePrintAll = async () => {
    setPreparing(true);
    const sorted = [...items].sort((a, b) => a.title.localeCompare(b.title));
    const qrDataUrls = await Promise.all(
      sorted.map(({ id }) => generateQrDataUrl(whereIsShareUrl(id))),
    );
    setAreas(
      sorted.map(({ id, title }, index) => ({
        id,
        title,
        qrDataUrl: qrDataUrls[index],
      })),
    );
    setPreparing(false);
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <Text size="3" weight="bold" as="p">
          {t('WHERE_IS.PRINT_ALL_TITLE')}
        </Text>
        <Text size="2" color="gray" as="p">
          {t('WHERE_IS.PRINT_ALL_DESCRIPTION')}
        </Text>
      </div>
      <IconButton
        variant="outline"
        icon="printer"
        aria-label={t('WHERE_IS.PRINT_ALL')}
        title={t('WHERE_IS.PRINT_ALL')}
        disabled={preparing || items.length === 0}
        onClick={handlePrintAll}
      />
      {areas && (
        <WhereIsPrintSheet areas={areas} onAfterPrint={() => setAreas(null)} />
      )}
    </div>
  );
};
