import { startConnectionCollector } from './app/api/network-monitor/_lib/connection-collector';
import { startNetworkAuditScheduler } from './app/api/network-audit/_lib/network-audit-scheduler';

export const startBackgroundJobs = async () => {
  startConnectionCollector();
  await startNetworkAuditScheduler();
};
