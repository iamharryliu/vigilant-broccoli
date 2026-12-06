import { NextRequest } from 'next/server';
import {
  createServerClient,
  getBearerToken,
} from '../../../../../libs/supabase-server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { LIST_ITEMS_TABLE } from '../../../../lib/checklist-route';
import { TASK_LIST } from '../../../../lib/task-lists';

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

const toExportItem = (row: Record<string, unknown>): ExportChecklistItem => ({
  name: row.name as string,
  completed: row.completed as boolean,
  completedAt: (row.completed_at as string | null) ?? null,
  position: row.position as number,
});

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

  const [
    { data: groceryItems },
    { data: kitchenChoreItems },
    { data: whiteboard },
  ] = await Promise.all([
    supabase
      .from(LIST_ITEMS_TABLE)
      .select('*')
      .eq('home_id', homeId)
      .eq('list', TASK_LIST.GROCERY)
      .order('position', { ascending: true }),
    supabase
      .from(LIST_ITEMS_TABLE)
      .select('*')
      .eq('home_id', homeId)
      .eq('list', TASK_LIST.KITCHEN_TASKS)
      .order('position', { ascending: true }),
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
    groceryItems: (groceryItems ?? []).map(toExportItem),
    kitchenChoreItems: (kitchenChoreItems ?? []).map(toExportItem),
    kitchenNotes: whiteboard?.content ?? '',
  };

  return new Response(JSON.stringify(exportData), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="kitchen-planner-export-${homeId}-${Date.now()}.json"`,
    },
  });
}
