'use client';

import { useEffect, useState } from 'react';
import {
  Cloud,
  FlaskConical,
  KeyRound,
  Laptop,
  ListTodo,
  Network,
  Router,
  Type,
  Users,
} from 'lucide-react';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@vigilant-broccoli/react-lib';
import { GithubTeamManager } from '../../components/github-manager.component';
import { FeatureSandboxPage } from '../../components/pages/FeatureSandboxPage';
import { ApiKeysComponent } from '../../components/api-keys.component';
import { TodoListComponent } from '../../components/todo-list.component';
import { DemoUnavailable } from '../../components/demo-unavailable.component';
import { IS_DEMO } from '../../../../libs/demo/demo-mode';
import { VB_APP_URL } from '@vigilant-broccoli/infrastructure';
import { SIDEBAR_ROUTE } from '../../app.const';
import { usePageTitle } from '../../use-page-title';

const TAB = {
  LOCAL: 'local',
  NETWORK: 'network',
  LOCAL_NETWORK: 'local-network',
  CLOUD: 'cloud',
  TEAM_MANAGEMENT: 'team-management',
  TEXT_TOOLS: 'text-tools',
  API_KEYS: 'api-keys',
  TODO: 'todo',
  FEATURE_SANDBOX: 'feature-sandbox',
} as const;

type Tab = (typeof TAB)[keyof typeof TAB];

const TAB_STORAGE_KEY = 'dev-dashboard-tab';

// Served by local-services-next through the rewrite in next.config.js.
const LOCAL_SERVICES_PATH = '/dev-dashboard/local';
const NETWORK_PATH = `${LOCAL_SERVICES_PATH}/network`;
const LOCAL_NETWORK_PATH = `${LOCAL_SERVICES_PATH}/local-network`;

// Served by cloud-services-next through the rewrite in next.config.js.
const CLOUD_SERVICES_PATH = '/dev-dashboard/cloud';

// Static Pages app; its _headers frame-ancestors allows only the manager origin.
const TEXT_TOOLS_URL = VB_APP_URL.TEXT_TOOLS.URL;

const DEMO_REASON = {
  LOCAL: 'Local frames the local-services-next zone running under PM2.',
  NETWORK:
    "Network frames local-services-next's Connection Map, which reads this computer's live connections.",
  LOCAL_NETWORK:
    'Local Network frames local-services-next, which reads the LAN through NetAlertX.',
  CLOUD:
    'Cloud Services frames the cloud-services-next zone running under PM2.',
  TEAM_MANAGEMENT: 'Team Management changes real GitHub organization teams.',
  FEATURE_SANDBOX:
    'The sandbox exercises live services: storage, Stripe, the socket server, LLMs and speech.',
};

const isTab = (value: string | null): value is Tab =>
  Object.values(TAB).includes(value as Tab);

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.DEV_DASHBOARD.title);
  const [activeTab, setActiveTab] = useState<Tab>(TAB.LOCAL);

  useEffect(() => {
    const storedTab = localStorage.getItem(TAB_STORAGE_KEY);
    if (isTab(storedTab)) setActiveTab(storedTab);
  }, []);

  const handleTabChange = (value: string) => {
    if (!isTab(value)) return;
    setActiveTab(value);
    localStorage.setItem(TAB_STORAGE_KEY, value);
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="h-full flex flex-col"
    >
      <TabsList>
        <TabsTrigger value={TAB.LOCAL} className="gap-2">
          <Laptop size={16} />
          Local
        </TabsTrigger>
        <TabsTrigger value={TAB.NETWORK} className="gap-2">
          <Network size={16} />
          Network
        </TabsTrigger>
        <TabsTrigger value={TAB.LOCAL_NETWORK} className="gap-2">
          <Router size={16} />
          Local Network
        </TabsTrigger>
        <TabsTrigger value={TAB.CLOUD} className="gap-2">
          <Cloud size={16} />
          Cloud Services
        </TabsTrigger>
        <TabsTrigger value={TAB.TEAM_MANAGEMENT} className="gap-2">
          <Users size={16} />
          Team Management
        </TabsTrigger>
        <TabsTrigger value={TAB.TEXT_TOOLS} className="gap-2">
          <Type size={16} />
          Text Tools
        </TabsTrigger>
        <TabsTrigger value={TAB.API_KEYS} className="gap-2">
          <KeyRound size={16} />
          API Keys
        </TabsTrigger>
        <TabsTrigger value={TAB.TODO} className="gap-2">
          <ListTodo size={16} />
          Todo
        </TabsTrigger>
        <TabsTrigger value={TAB.FEATURE_SANDBOX} className="gap-2">
          <FlaskConical size={16} />
          Feature Sandbox
        </TabsTrigger>
      </TabsList>
      <TabsContent value={TAB.LOCAL} className="pt-4 flex-1 min-h-0">
        {IS_DEMO ? (
          <DemoUnavailable title="Local" reason={DEMO_REASON.LOCAL} />
        ) : (
          <iframe
            src={LOCAL_SERVICES_PATH}
            title="Local"
            className="block h-full min-h-[40rem] w-full border-0"
          />
        )}
      </TabsContent>
      <TabsContent value={TAB.NETWORK} className="pt-4 flex-1 min-h-0">
        {IS_DEMO ? (
          <DemoUnavailable title="Network" reason={DEMO_REASON.NETWORK} />
        ) : (
          <iframe
            src={NETWORK_PATH}
            title="Network"
            className="block h-full min-h-[40rem] w-full border-0"
          />
        )}
      </TabsContent>
      <TabsContent value={TAB.LOCAL_NETWORK} className="pt-4 flex-1 min-h-0">
        {IS_DEMO ? (
          <DemoUnavailable
            title="Local Network"
            reason={DEMO_REASON.LOCAL_NETWORK}
          />
        ) : (
          <iframe
            src={LOCAL_NETWORK_PATH}
            title="Local Network"
            className="block h-full min-h-[40rem] w-full border-0"
          />
        )}
      </TabsContent>
      <TabsContent value={TAB.CLOUD} className="pt-4 flex-1 min-h-0">
        {IS_DEMO ? (
          <DemoUnavailable title="Cloud Services" reason={DEMO_REASON.CLOUD} />
        ) : (
          <iframe
            src={CLOUD_SERVICES_PATH}
            title="Cloud Services"
            className="block h-full min-h-[40rem] w-full border-0"
          />
        )}
      </TabsContent>
      <TabsContent value={TAB.TEAM_MANAGEMENT} className="pt-4 flex-1 min-h-0">
        {IS_DEMO ? (
          <DemoUnavailable
            title="Team Management"
            reason={DEMO_REASON.TEAM_MANAGEMENT}
          />
        ) : (
          <div className="grid grid-cols-3 gap-4">
            <GithubTeamManager />
          </div>
        )}
      </TabsContent>
      <TabsContent value={TAB.TEXT_TOOLS} className="pt-4 flex-1 min-h-0">
        <iframe
          src={TEXT_TOOLS_URL}
          title="Text Tools"
          className="block h-full min-h-[40rem] w-full border-0"
        />
      </TabsContent>
      <TabsContent value={TAB.API_KEYS} className="pt-4 flex-1 min-h-0">
        <ApiKeysComponent />
      </TabsContent>
      <TabsContent
        value={TAB.TODO}
        className="pt-4 flex-1 min-h-0 overflow-y-auto"
      >
        <TodoListComponent />
      </TabsContent>
      <TabsContent
        value={TAB.FEATURE_SANDBOX}
        className="pt-4 flex-1 min-h-0 overflow-y-auto"
      >
        {IS_DEMO ? (
          <DemoUnavailable
            title="Feature Sandbox"
            reason={DEMO_REASON.FEATURE_SANDBOX}
          />
        ) : (
          <FeatureSandboxPage />
        )}
      </TabsContent>
    </Tabs>
  );
}
