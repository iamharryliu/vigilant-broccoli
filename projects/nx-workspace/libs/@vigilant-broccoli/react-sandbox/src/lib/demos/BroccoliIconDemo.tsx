import { BroccoliIcon, Text } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

const SIZES = [16, 24, 32, 48] as const;

export const BroccoliIconDemo = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <DemoSection title={t('BROCCOLI_ICON.SIZES')}>
        <div className="flex items-end gap-4">
          {SIZES.map(size => (
            <BroccoliIcon key={size} size={size} aria-label={`${size}px`} />
          ))}
        </div>
      </DemoSection>
      <DemoSection title={t('BROCCOLI_ICON.COLOR')}>
        <Text size="2" className="flex items-center gap-2 text-green-600">
          <BroccoliIcon size={20} aria-hidden />
          {t('BROCCOLI_ICON.COLOR_NOTE')}
        </Text>
      </DemoSection>
    </div>
  );
};
