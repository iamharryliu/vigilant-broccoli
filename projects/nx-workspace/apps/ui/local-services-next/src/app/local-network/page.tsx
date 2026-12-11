'use client';

import { useDocumentTitle } from '@vigilant-broccoli/react-lib';
import { APP_NAME } from '../app.const';
import { LanDevicesComponent } from '../components/lan-devices.component';
import { LocalConnectionsComponent } from '../components/local-connections.component';
import { NetworkAuditComponent } from '../components/network-audit.component';
import { useTranslation } from '../i18n';

export default function Page() {
  const { t } = useTranslation();
  useDocumentTitle(`${t('LOCAL_NETWORK.TITLE')} | ${APP_NAME}`);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
      <div className="flex flex-col gap-4">
        <NetworkAuditComponent />
      </div>
      <div className="flex flex-col gap-4">
        <LanDevicesComponent />
      </div>
      <div className="flex flex-col gap-4">
        <LocalConnectionsComponent />
      </div>
    </div>
  );
}
