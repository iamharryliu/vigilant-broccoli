import { Callout } from '@vigilant-broccoli/react-lib';
import { IS_DEMO } from '../../lib/photography.demo';
import { useTranslation } from '../i18n';

export const DemoNotice = () => {
  const { t } = useTranslation();
  return IS_DEMO ? (
    <Callout className="mb-6">{t('DEMO.NOTICE')}</Callout>
  ) : null;
};
