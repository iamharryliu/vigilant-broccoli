import { PHASE_PRODUCTION_BUILD } from 'next/constants';

// Starts the connection collector at server boot so the map records traffic
// while no page is open, not just while one polls. The network audit sync
// starts here too, so NetAlertX's lease file stays fresh without a page open.
// The Node-only code sits in its own module behind a `NEXT_RUNTIME === 'nodejs'`
// condition: webpack drops that branch from the edge build (proxy.ts makes
// one), which otherwise fails to resolve `child_process` in `next dev`.
export async function register() {
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startBackgroundJobs } = await import('./instrumentation-node');
    await startBackgroundJobs();
  }
}
