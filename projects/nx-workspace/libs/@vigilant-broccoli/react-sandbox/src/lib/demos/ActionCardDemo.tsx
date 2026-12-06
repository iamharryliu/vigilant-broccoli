import { ActionCard } from '@vigilant-broccoli/react-lib';
import { Printer } from 'lucide-react';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

export const ActionCardDemo = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <DemoSection title={t('DEMO_SECTION.ACTION_CARD.WITH_DESCRIPTION')}>
        <ActionCard
          title="Print all labels"
          description="Prints a QR label for every storage area."
          actionLabel="Print"
          actionIcon={<Printer size={14} />}
          onAction={() => undefined}
        />
      </DemoSection>
      <DemoSection title={t('DEMO_SECTION.ACTION_CARD.DISABLED')}>
        <ActionCard
          title="Print all labels"
          description="There are no storage areas to print."
          actionLabel="Print"
          actionIcon={<Printer size={14} />}
          actionDisabled
          onAction={() => undefined}
        />
      </DemoSection>
    </div>
  );
};
