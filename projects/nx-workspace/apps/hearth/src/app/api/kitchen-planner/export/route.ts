import { NextRequest } from 'next/server';
import {
  createServerClient,
  getBearerToken,
} from '../../../../../libs/supabase-server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  RECURRING_TASKS_TABLE,
  RECURRING_TASK_COMPLETIONS_TABLE,
} from '../../../../lib/tasks-route';
import { TASK_LIST, TaskListKey } from '../../../../lib/task-lists';

export const runtime = 'nodejs';

const KITCHEN_BOARD_KEY = 'kitchen';

interface ExportChecklistItem {
  name: string;
  completed: boolean;
  completedAt: string | null;
  position: number;
}

export interface KitchenPlannerExport {
  version: 1;
  exportedAt: string;
  homeId: number;
  groceryItems: ExportChecklistItem[];
  kitchenChoreItems: ExportChecklistItem[];
  kitchenNotes: string;
}

// One-off items are the list's single-occurrence tasks; a completion marks one
// done, and an archived task without one was deleted.
const fetchItems = async (
  supabase: ReturnType<typeof createServerClient>,
  homeId: string,
  list: TaskListKey,
): Promise<ExportChecklistItem[]> => {
  const { data: tasks } = await supabase
    .from(RECURRING_TASKS_TABLE)
    .select('id, title, position, archived_at')
    .eq('home_id', homeId)
    .eq('list', list)
    .not('once_date', 'is', null)
    .order('position', { ascending: true });
  if (!tasks?.length) return [];

  const { data: completions } = await supabase
    .from(RECURRING_TASK_COMPLETIONS_TABLE)
    .select('task_id, created_at')
    .eq('home_id', homeId)
    .in(
      'task_id',
      tasks.map(({ id }) => id),
    );
  const completedAt = new Map(
    (completions ?? []).map(row => [row.task_id, row.created_at as string]),
  );

  return tasks.flatMap(task => {
    const done = completedAt.get(task.id) ?? null;
    if (task.archived_at && !done) return [];
    return [
      {
        name: task.title as string,
        completed: !!done,
        completedAt: done,
        position: task.position as number,
      },
    ];
  });
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const homeId = searchParams.get('homeId');
  const supabase = createServerClient(getBearerToken(request));

  if (!homeId) {
    return Response.json(
      { error: 'homeId is required.' },
      { status: HTTP_STATUS_CODES.BAD_REQUEST },
    );
  }

  const [groceryItems, kitchenChoreItems, { data: whiteboard }] =
    await Promise.all([
      fetchItems(supabase, homeId, TASK_LIST.GROCERY),
      fetchItems(supabase, homeId, TASK_LIST.KITCHEN_TASKS),
      supabase
        .from('whiteboards')
        .select('content')
        .eq('home_id', homeId)
        .eq('board_key', KITCHEN_BOARD_KEY)
        .maybeSingle(),
    ]);

  const exportData: KitchenPlannerExport = {
    version: 1,
    exportedAt: new Date().toISOString(),
    homeId: Number(homeId),
    groceryItems,
    kitchenChoreItems,
    kitchenNotes: whiteboard?.content ?? '',
  };

  return new Response(JSON.stringify(exportData), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="kitchen-planner-export-${homeId}-${Date.now()}.json"`,
    },
  });
}
