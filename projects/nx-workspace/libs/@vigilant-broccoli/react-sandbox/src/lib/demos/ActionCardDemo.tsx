import { ActionCard } from '@vigilant-broccoli/react-lib';
import { Printer } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

export const ActionCardDemo = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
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
      <DemoSection title={t('DEMO_SECTION.ACTION_CARD.WITH_CONTENT')}>
        <ActionCard
          title="Print preview"
          description="Expands to show what will print."
          actionLabel="Preview"
          actionIcon={<Printer size={14} />}
          onAction={() => setIsOpen(open => !open)}
          actionProps={{ 'aria-expanded': isOpen }}
          contentOpen={isOpen}
          content={<p>Label contents render here.</p>}
        />
      </DemoSection>
    </div>
  );
};
