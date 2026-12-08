import { BackToTopButton, Text } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

export const BackToTopButtonDemo = () => {
  const { t } = useTranslation();
  return (
    <DemoSection title={t('BACK_TO_TOP.TITLE')}>
      <Text size="2" color="gray">
        {t('BACK_TO_TOP.NOTE')}
      </Text>
      <div className="h-[150vh]" aria-hidden />
      <BackToTopButton label={t('BACK_TO_TOP.LABEL')} threshold={200} />
    </DemoSection>
  );
};
