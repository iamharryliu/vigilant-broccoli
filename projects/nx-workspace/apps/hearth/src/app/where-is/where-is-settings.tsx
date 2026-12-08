'use client';

import { useState } from 'react';
import { Printer } from 'lucide-react';
import { ActionCard } from '@vigilant-broccoli/react-lib';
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
    <ActionCard
      title={t('WHERE_IS.PRINT_ALL_TITLE')}
      description={t('WHERE_IS.PRINT_ALL_DESCRIPTION')}
      actionLabel={t('WHERE_IS.PRINT')}
      actionIcon={<Printer size={14} />}
      actionDisabled={preparing || items.length === 0}
      onAction={handlePrintAll}
    >
      {areas && (
        <WhereIsPrintSheet areas={areas} onAfterPrint={() => setAreas(null)} />
      )}
    </ActionCard>
  );
};
