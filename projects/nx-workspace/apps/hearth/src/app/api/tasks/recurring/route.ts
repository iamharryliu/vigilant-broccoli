import { NextRequest } from 'next/server';
import {
  createServerClient,
  getBearerToken,
} from '../../../../../libs/supabase-server';
import { toTaskList } from '../../../../lib/task-lists';
import {
  RECURRING_TASKS_TABLE,
  badRequest,
  isValidMonthlyDates,
  isValidAnnualDate,
  isValidMonthlyNth,
  isValidOnceDate,
  serverError,
  toRecurringTask,
} from '../../../../lib/tasks-route';

export const runtime = 'nodejs';

const INVALID_MONTHLY_NTH =
  'monthlyNth must be null or a non-empty array of 1-4 or -1';

const INVALID_MONTHLY_DATES =
  'monthlyDates must be null or a non-empty array of 1-31';

const INVALID_ONCE_DATE = 'onceDate must be null or a YYYY-MM-DD date';

const INVALID_ANNUAL_DATE = 'annualDate must be null or a valid MM-DD date';

const UPDATABLE_COLUMNS = {
  title: 'title',
  days: 'days',
  monthlyNth: 'monthly_nth',
  monthlyDates: 'monthly_dates',
  onceDate: 'once_date',
  annualDate: 'annual_date',
  assignedUserId: 'assigned_user_id',
};

const getSupabase = (req: NextRequest) =>
  createServerClient(getBearerToken(req));

export const GET = async (req: NextRequest) => {
  const { searchParams } = new URL(req.url);
  const homeId = searchParams.get('homeId');
  if (!homeId) return badRequest('Missing homeId');
  const list = toTaskList(searchParams.get('list'));
  const { data, error } = await getSupabase(req)
    .from(RECURRING_TASKS_TABLE)
    .select('*')
    .eq('home_id', homeId)
    .eq('list', list)
    .order('position', { ascending: true });
  if (error) return serverError(error.message);

  return Response.json((data ?? []).map(toRecurringTask));
};

export const POST = async (req: NextRequest) => {
  const supabase = getSupabase(req);
  const {
    homeId,
    title,
    days,
    monthlyNth = null,
    monthlyDates = null,
    onceDate = null,
    annualDate = null,
    list: requestedList,
  } = await req.json();
  const list = toTaskList(requestedList);
  if (!homeId || !title || !Array.isArray(days))
    return badRequest('homeId, title and days are required');
  if (!isValidMonthlyNth(monthlyNth)) return badRequest(INVALID_MONTHLY_NTH);
  if (!isValidMonthlyDates(monthlyDates))
    return badRequest(INVALID_MONTHLY_DATES);
  if (!isValidOnceDate(onceDate)) return badRequest(INVALID_ONCE_DATE);
  if (!isValidAnnualDate(annualDate)) return badRequest(INVALID_ANNUAL_DATE);

  // New tasks land above every existing one.
  const { data: firstTask, error: positionError } = await supabase
    .from(RECURRING_TASKS_TABLE)
    .select('position')
    .eq('home_id', homeId)
    .eq('list', list)
    .order('position', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (positionError) return serverError(positionError.message);

  const { data, error } = await supabase
    .from(RECURRING_TASKS_TABLE)
    .insert({
      home_id: homeId,
      list,
      title,
      days,
      monthly_nth: monthlyNth,
      monthly_dates: monthlyDates,
      once_date: onceDate,
      annual_date: annualDate,
      position: (firstTask?.position ?? 1) - 1,
    })
    .select()
    .single();
  if (error) return serverError(error.message);

  return Response.json(toRecurringTask(data));
};

export const PATCH = async (req: NextRequest) => {
  const supabase = getSupabase(req);
  const body = await req.json();

  if (Array.isArray(body.order)) {
    const results = await Promise.all(
      body.order.map(({ id, position }: { id: string; position: number }) =>
        supabase.from(RECURRING_TASKS_TABLE).update({ position }).eq('id', id),
      ),
    );
    const error = results.find(result => result.error)?.error;
    if (error) return serverError(error.message);
    return Response.json({ success: true });
  }

  if (!body.id) return badRequest('Missing id');
  if (body.monthlyNth !== undefined && !isValidMonthlyNth(body.monthlyNth))
    return badRequest(INVALID_MONTHLY_NTH);
  if (
    body.monthlyDates !== undefined &&
    !isValidMonthlyDates(body.monthlyDates)
  )
    return badRequest(INVALID_MONTHLY_DATES);
  if (body.onceDate !== undefined && !isValidOnceDate(body.onceDate))
    return badRequest(INVALID_ONCE_DATE);
  if (body.annualDate !== undefined && !isValidAnnualDate(body.annualDate))
    return badRequest(INVALID_ANNUAL_DATE);

  const updates = {
    updated_at: new Date().toISOString(),
    ...Object.fromEntries(
      Object.entries(UPDATABLE_COLUMNS)
        .filter(([field]) => body[field] !== undefined)
        .map(([field, column]) => [column, body[field]]),
    ),
  };

  const { data, error } = await supabase
    .from(RECURRING_TASKS_TABLE)
    .update(updates)
    .eq('id', body.id)
    .select()
    .single();
  if (error) return serverError(error.message);

  return Response.json(toRecurringTask(data));
};

export const DELETE = async (req: NextRequest) => {
  const supabase = getSupabase(req);
  const { id } = await req.json();
  if (!id) return badRequest('Missing id');

  // Archived rather than deleted: completions cascade from the task row, and
  // the completed history must outlive the task.
  const now = new Date().toISOString();
  const { error } = await supabase
    .from(RECURRING_TASKS_TABLE)
    .update({ archived_at: now, assigned_user_id: null, updated_at: now })
    .eq('id', id);
  if (error) return serverError(error.message);

  return Response.json({ success: true, archivedAt: now });
};
