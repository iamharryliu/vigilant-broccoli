import {
  FEEDBACK_APP,
  FEEDBACK_STATUS,
  FEEDBACK_TYPE,
} from '@vigilant-broccoli/common-js';
import type { AgentSolveOption } from './agent-solve';

export const ALL_FILTER = 'all';

export const FEEDBACK_APP_OPTIONS = [
  ALL_FILTER,
  ...Object.values(FEEDBACK_APP),
] as string[];
export const FEEDBACK_STATUS_OPTIONS = [
  ALL_FILTER,
  ...Object.values(FEEDBACK_STATUS),
] as string[];
export const FEEDBACK_TYPE_OPTIONS = [
  ALL_FILTER,
  ...Object.values(FEEDBACK_TYPE),
] as string[];

export const FEEDBACK_TYPE_LABELS: Record<string, string> = {
  [ALL_FILTER]: 'All types',
  [FEEDBACK_TYPE.BUG]: 'Bug',
  [FEEDBACK_TYPE.UI]: 'UI',
  [FEEDBACK_TYPE.IDEA]: 'Idea',
};

export const FEEDBACK_STATUS_LABELS: Record<string, string> = {
  [ALL_FILTER]: 'All statuses',
  [FEEDBACK_STATUS.OPEN]: 'Open',
  [FEEDBACK_STATUS.TRIAGED]: 'Triaged',
  [FEEDBACK_STATUS.IN_PROGRESS]: 'In progress',
  [FEEDBACK_STATUS.CLOSED]: 'Closed',
};

export const FEEDBACK_APP_LABELS: Record<string, string> = {
  [ALL_FILTER]: 'All apps',
  [FEEDBACK_APP.HEARTH]: 'Hearth',
  [FEEDBACK_APP.JOB_HUNT]: 'Job Hunt',
  [FEEDBACK_APP.LOCAL_MANAGER]: 'Local Manager',
  [FEEDBACK_APP.MOBILE_MANAGER]: 'Mobile Manager',
};

export type FeedbackTicket = {
  id: string;
  app: string;
  type: string;
  message: string;
  url: string;
  userAgent: string;
  consoleErrors: string[];
  status: string;
  solveOption: AgentSolveOption | null;
  agentRunId: string | null;
  prUrl: string | null;
  createdAt: string;
};
