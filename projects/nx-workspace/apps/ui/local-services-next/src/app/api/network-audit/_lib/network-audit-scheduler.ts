import { execFile } from 'child_process';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { dirname, join, resolve } from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const SYNC_INTERVAL_MS = 2 * 60 * 1000;
const SYNC_TIMEOUT_MS = 60 * 1000;
// PM2 starts with a minimal PATH that lacks Homebrew, where nmap lives.
const HOMEBREW_PATH = '/opt/homebrew/bin:/usr/local/bin';
const STATE_FILE = join(
  homedir(),
  '.local/share/vigilant-broccoli/network-audit.json',
);
// The app's cwd is apps/ui/local-services-next, five levels below the repo root.
const NETALERTX_DIR =
  process.env.NETWORK_AUDIT_DIR ??
  resolve(process.cwd(), '../../../../../infrastructure/local/netalertx');
const SYNC_SCRIPT = join(NETALERTX_DIR, 'sync-lan-devices.sh');

export interface NetworkAuditStatus {
  enabled: boolean;
  running: boolean;
  lastRunAt: string | null;
  lastError: string | null;
  lastDeviceCount: number | null;
  intervalSeconds: number;
}

interface SchedulerState {
  enabled: boolean;
  running: boolean;
  lastRunAt: string | null;
  lastError: string | null;
  lastDeviceCount: number | null;
  timer: NodeJS.Timeout | null;
}

// Instrumentation and each route are separate bundles; keeping the scheduler
// on globalThis ensures one timer per server process.
const globalScheduler = globalThis as typeof globalThis & {
  networkAuditScheduler?: SchedulerState;
};

const getState = (): SchedulerState => {
  globalScheduler.networkAuditScheduler ??= {
    enabled: true,
    running: false,
    lastRunAt: null,
    lastError: null,
    lastDeviceCount: null,
    timer: null,
  };
  return globalScheduler.networkAuditScheduler;
};

const readPersistedEnabled = async (): Promise<boolean> => {
  try {
    const { enabled } = JSON.parse(await readFile(STATE_FILE, 'utf8'));
    return enabled !== false;
  } catch {
    return true;
  }
};

const persistEnabled = async (enabled: boolean) => {
  await mkdir(dirname(STATE_FILE), { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify({ enabled }));
};

const DEVICE_COUNT_REGEX = /devices written:\s*(\d+)/;

export const runSync = async () => {
  const state = getState();
  if (state.running) return;
  state.running = true;
  try {
    const { stdout } = await execFileAsync('bash', [SYNC_SCRIPT], {
      timeout: SYNC_TIMEOUT_MS,
      env: { ...process.env, PATH: `${HOMEBREW_PATH}:${process.env.PATH}` },
    });
    state.lastDeviceCount = Number(stdout.match(DEVICE_COUNT_REGEX)?.[1]);
    state.lastError = null;
  } catch (err) {
    state.lastError = err instanceof Error ? err.message : String(err);
  } finally {
    state.lastRunAt = new Date().toISOString();
    state.running = false;
  }
};

const startTimer = () => {
  const state = getState();
  if (state.timer) return;
  state.timer = setInterval(runSync, SYNC_INTERVAL_MS);
  void runSync();
};

const stopTimer = () => {
  const state = getState();
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
};

export const startNetworkAuditScheduler = async () => {
  const state = getState();
  state.enabled = await readPersistedEnabled();
  if (state.enabled) startTimer();
};

export const setNetworkAuditEnabled = async (enabled: boolean) => {
  getState().enabled = enabled;
  await persistEnabled(enabled);
  if (enabled) startTimer();
  else stopTimer();
};

export const getNetworkAuditStatus = (): NetworkAuditStatus => {
  const { enabled, running, lastRunAt, lastError, lastDeviceCount } =
    getState();
  return {
    enabled,
    running,
    lastRunAt,
    lastError,
    lastDeviceCount,
    intervalSeconds: SYNC_INTERVAL_MS / 1000,
  };
};
