import { createChecklistHandlers } from '../../../../lib/checklist-route';
import { TASK_LIST } from '../../../../lib/task-lists';

export const runtime = 'nodejs';

const handlers = createChecklistHandlers(TASK_LIST.HOME_TASKS);

export const GET = handlers.GET;
export const POST = handlers.POST;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
