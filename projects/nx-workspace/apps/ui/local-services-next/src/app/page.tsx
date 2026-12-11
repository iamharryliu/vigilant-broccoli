'use client';

import { useEffect, useState } from 'react';
import { Globe, Laptop, Router } from 'lucide-react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useDocumentTitle,
} from '@vigilant-broccoli/react-lib';
import { APP_NAME } from './app.const';
import { DockerStatusComponent } from './components/docker-status.component';
import { LanDevicesComponent } from './components/lan-devices.component';
import { LocalConnectionsComponent } from './components/local-connections.component';
import { LocalCredentialsComponent } from './components/local-credentials.component';
import { LocalServicesComponent } from './components/local-services.component';
import { MachineStatsComponent } from './components/machine-stats.component';
import { NetworkAuditComponent } from './components/network-audit.component';
import { NetworkMapComponent } from './components/network-map/network-map.component';
import { PM2StatusComponent } from './components/pm2-status.component';
import { PublicIpComponent } from './components/public-ip.component';
import { TailscaleMachinesComponent } from './components/tailscale-machines.component';
import { WireguardStatusComponent } from './components/wireguard-status.component';
import { useTranslation } from './i18n';

const TAB = {
  MACHINE: 'machine',
  LAN: 'lan',
  CONNECTION_MAP: 'connection-map',
} as const;
type Tab = (typeof TAB)[keyof typeof TAB];
const TAB_STORAGE_KEY = 'local-page-tab';
const SCROLL_COLUMN_CLASS = 'flex min-h-0 flex-col gap-4 overflow-y-auto';

const isTab = (value: string | null): value is Tab =>
  Object.values(TAB).includes(value as Tab);

// Everything fits the frame's height: columns and cards scroll inside instead
// of the page.
export default function Page() {
  const { t } = useTranslation();
  useDocumentTitle(`${t('LOCAL.TITLE')} | ${APP_NAME}`);
  const [tab, setTab] = useState<Tab>(TAB.MACHINE);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(TAB_STORAGE_KEY);
      if (isTab(stored)) setTab(stored);
    } catch {
      // Storage can be blocked in the iframe; the default tab is fine.
    }
  }, []);

  const handleTabChange = (value: string) => {
    if (!isTab(value)) return;
    setTab(value);
    try {
      localStorage.setItem(TAB_STORAGE_KEY, value);
    } catch {
      // The choice then lasts only this visit.
    }
  };

  return (
    <div className="grid h-dvh grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,2fr)] gap-4 overflow-hidden p-4 lg:grid-cols-3 lg:grid-rows-1">
      <div className={SCROLL_COLUMN_CLASS}>
        <PublicIpComponent />
        <MachineStatsComponent />
        <LocalCredentialsComponent />
        <WireguardStatusComponent />
        <TailscaleMachinesComponent />
        <NetworkAuditComponent />
      </div>
      <Tabs
        value={tab}
        onValueChange={handleTabChange}
        className="flex min-h-0 flex-col lg:col-span-2"
      >
        <TabsList>
          <TabsTrigger value={TAB.MACHINE} className="gap-2">
            <Laptop size={16} />
            {t('LOCAL.MACHINE_TAB')}
          </TabsTrigger>
          <TabsTrigger value={TAB.LAN} className="gap-2">
            <Router size={16} />
            {t('LOCAL.LAN_TAB')}
          </TabsTrigger>
          <TabsTrigger value={TAB.CONNECTION_MAP} className="gap-2">
            <Globe size={16} />
            {t('LOCAL.CONNECTION_MAP_TAB')}
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value={TAB.MACHINE}
          className="mt-3 min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-4 data-[state=active]:grid md:grid-cols-2 md:grid-rows-1"
        >
          <div className="min-h-0">
            <LocalServicesComponent />
          </div>
          <div className="grid min-h-0 grid-rows-2 gap-4">
            <div className="min-h-0">
              <DockerStatusComponent />
            </div>
            <div className="min-h-0">
              <PM2StatusComponent />
            </div>
          </div>
        </TabsContent>
        <TabsContent
          value={TAB.LAN}
          className="mt-3 min-h-0 flex-1 grid-cols-1 grid-rows-2 gap-4 data-[state=active]:grid md:grid-cols-2 md:grid-rows-1"
        >
          <LanDevicesComponent />
          <LocalConnectionsComponent />
        </TabsContent>
        <TabsContent
          value={TAB.CONNECTION_MAP}
          className="mt-3 min-h-0 flex-1 flex-col data-[state=active]:flex"
        >
          <NetworkMapComponent />
        </TabsContent>
      </Tabs>
    </div>
  );
}
