import { NextRequest } from 'next/server';
import {
  createServerClient,
  getBearerToken,
} from '../../../../../../libs/supabase-server';
import { toTaskList } from '../../../../../lib/task-lists';
import {
  RECURRING_TASKS_TABLE,
  badRequest,
  importRecurringTasks,
  isValidImportedTask,
  serverError,
  toRecurringTask,
} from '../../../../../lib/tasks-route';

export const runtime = 'nodejs';

export const POST = async (req: NextRequest) => {
  const supabase = createServerClient(getBearerToken(req));
  const { homeId, tasks, list: requestedList } = await req.json();
  const list = toTaskList(requestedList);
  if (!homeId) return badRequest('Missing homeId');
  if (!Array.isArray(tasks) || !tasks.every(isValidImportedTask))
    return badRequest(
      'tasks must be an array of { title, days, monthlyNth?, monthlyDates?, onceDate?, annualDate? } with weekdays 0-6',
    );

  const { error: importError } = await importRecurringTasks(
    supabase,
    homeId,
    list,
    tasks,
  );
  if (importError) return serverError(importError.message);

  const { data, error } = await supabase
    .from(RECURRING_TASKS_TABLE)
    .select('*')
    .eq('home_id', homeId)
    .eq('list', list)
    .order('position', { ascending: true });
  if (error) return serverError(error.message);

  return Response.json((data ?? []).map(toRecurringTask));
};
