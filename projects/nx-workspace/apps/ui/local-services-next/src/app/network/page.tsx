'use client';

import { useDocumentTitle } from '@vigilant-broccoli/react-lib';
import { APP_NAME } from '../app.const';
import { NetworkMapComponent } from '../components/network-map/network-map.component';
import { useTranslation } from '../i18n';

export default function Page() {
  const { t } = useTranslation();
  useDocumentTitle(`${t('NETWORK.TITLE')} | ${APP_NAME}`);

  return (
    <div className="p-4">
      <NetworkMapComponent />
    </div>
  );
}
