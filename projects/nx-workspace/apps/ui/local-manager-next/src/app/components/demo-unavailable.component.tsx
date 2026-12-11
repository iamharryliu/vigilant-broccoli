'use client';

import { FlaskConical } from 'lucide-react';
import { Heading, Text } from '@vigilant-broccoli/react-lib';
import { SIDEBAR_ROUTE } from '../app.const';
import { usePageTitle } from '../use-page-title';

const ICON_SIZE = 32;
const GITHUB_MANAGER_PATH = '/github-manager';

type DemoUnavailableRoute = { path: string; title: string; reason: string };

// Pages whose whole purpose is a local service, local hardware or GitHub
// admin; the demo shows this notice instead (docs/features/demo.md).
const DEMO_UNAVAILABLE_ROUTES: DemoUnavailableRoute[] = [
  {
    ...SIDEBAR_ROUTE.DOCS,
    reason: 'Docs frames the docs-md container on the local k3s cluster.',
  },
  {
    ...SIDEBAR_ROUTE.HARDWARE,
    reason: 'Hardware reads an Arduino plugged into this computer.',
  },
  {
    ...SIDEBAR_ROUTE.JOB_HUNT,
    reason: 'Job Hunt frames the job-hunt-next container on the local cluster.',
  },
  {
    ...SIDEBAR_ROUTE.MUSIC,
    reason: 'Music frames the music-next zone running under PM2.',
  },
  {
    ...SIDEBAR_ROUTE.NETWORK_AUDIT,
    reason: 'Network Audit frames the NetAlertX container scanning this LAN.',
  },
  {
    ...SIDEBAR_ROUTE.STATUS,
    reason:
      'Status frames the live Upptime page, which monitors the real services.',
  },
  {
    path: GITHUB_MANAGER_PATH,
    title: 'GitHub Manager',
    reason: 'GitHub Manager changes real organization teams and members.',
  },
];

export const findDemoUnavailableRoute = (pathname: string) =>
  DEMO_UNAVAILABLE_ROUTES.find(
    route => pathname === route.path || pathname.startsWith(`${route.path}/`),
  );

export const DemoUnavailable = ({
  title,
  reason,
}: {
  title: string;
  reason: string;
}) => (
  <div className="flex h-full min-h-[20rem] flex-col items-center justify-center gap-3 p-6 text-center">
    <FlaskConical
      size={ICON_SIZE}
      className="text-gray-400 dark:text-gray-500"
    />
    <Heading as="h2" size="5">
      {title} is not available in the demo
    </Heading>
    <Text color="gray">{reason}</Text>
  </div>
);

export const DemoUnavailablePage = (route: DemoUnavailableRoute) => {
  usePageTitle(route.title);
  return <DemoUnavailable title={route.title} reason={route.reason} />;
};
