import { SPINNER_SIZE, Spinner } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

export const SpinnerDemo = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <DemoSection title={t('DEMO_SECTION.SPINNER.SIZES')}>
        <div className="flex items-center gap-4">
          <Spinner size={SPINNER_SIZE.SM} />
          <Spinner size={SPINNER_SIZE.MD} />
          <Spinner size={SPINNER_SIZE.LG} />
        </div>
      </DemoSection>
      <DemoSection title={t('DEMO_SECTION.SPINNER.CENTERED')}>
        <div className="rounded-lg border border-border">
          <Spinner centered size={SPINNER_SIZE.LG} className="min-h-40" />
        </div>
      </DemoSection>
    </div>
  );
};
