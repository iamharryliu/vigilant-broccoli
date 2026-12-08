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
import { resolveOnceDate, toOneOffTaskRow } from '../../../../lib/one-off-task';
import { TASK_LIST, TaskListKey } from '../../../../lib/task-lists';

export const runtime = 'nodejs';

const KITCHEN_BOARD_KEY = 'kitchen';
const HOME_BOARD_CONFLICT = 'home_id,board_key';
const MAX_IMPORT_ITEMS = 500;

interface ImportChecklistItem {
  name: string;
  completed?: boolean;
  completedAt?: string | null;
  position?: number;
}

interface KitchenPlannerImport {
  version: number;
  groceryItems?: ImportChecklistItem[];
  kitchenChoreItems?: ImportChecklistItem[];
  kitchenNotes?: string;
}

// A completed item becomes an archived task with one completion, so it stays in
// Completed under its title without a pending occurrence.
const insertChecklistItems = async (
  supabase: ReturnType<typeof createServerClient>,
  list: TaskListKey,
  homeId: number,
  items: ImportChecklistItem[],
  onceDate: string,
) => {
  let imported = 0;

  for (const item of items) {
    const completedAt = item.completed
      ? (item.completedAt ?? new Date().toISOString())
      : null;
    const { data: task, error } = await supabase
      .from(RECURRING_TASKS_TABLE)
      .insert({
        ...toOneOffTaskRow({
          homeId,
          list,
          title: item.name,
          onceDate,
          position: item.position ?? 0,
        }),
        archived_at: completedAt,
      })
      .select('id')
      .single();
    if (error) continue;

    if (completedAt) {
      await supabase.from(RECURRING_TASK_COMPLETIONS_TABLE).insert({
        task_id: task.id,
        home_id: homeId,
        date: completedAt.slice(0, 10),
        created_at: completedAt,
      });
    }
    imported++;
  }

  return imported;
};

const validateImport = (
  homeId: number,
  groceryItems: ImportChecklistItem[],
  kitchenChoreItems: ImportChecklistItem[],
  kitchenNotes: string | undefined,
) => {
  if (!homeId) return 'homeId is required.';

  if (
    !groceryItems.length &&
    !kitchenChoreItems.length &&
    kitchenNotes === undefined
  ) {
    return 'No data to import.';
  }

  if (
    groceryItems.length > MAX_IMPORT_ITEMS ||
    kitchenChoreItems.length > MAX_IMPORT_ITEMS
  ) {
    return `Cannot import more than ${MAX_IMPORT_ITEMS} items at once.`;
  }

  return null;
};

export async function POST(request: NextRequest) {
  const { importData, homeId, date } = (await request.json()) as {
    importData: KitchenPlannerImport;
    homeId: number;
    /** The client's local day, so imported items are pending in its timezone. */
    date?: string;
  };
  const onceDate = resolveOnceDate(date);
  const supabase = createServerClient(getBearerToken(request));

  const groceryItems = importData?.groceryItems ?? [];
  const kitchenChoreItems = importData?.kitchenChoreItems ?? [];
  const kitchenNotes = importData?.kitchenNotes;

  const validationError = validateImport(
    homeId,
    groceryItems,
    kitchenChoreItems,
    kitchenNotes,
  );
  if (validationError) {
    return Response.json(
      { error: validationError },
      { status: HTTP_STATUS_CODES.BAD_REQUEST },
    );
  }

  const [importedGroceryItems, importedKitchenChoreItems] = await Promise.all([
    insertChecklistItems(
      supabase,
      TASK_LIST.GROCERY,
      homeId,
      groceryItems,
      onceDate,
    ),
    insertChecklistItems(
      supabase,
      TASK_LIST.KITCHEN_TASKS,
      homeId,
      kitchenChoreItems,
      onceDate,
    ),
  ]);

  if (kitchenNotes !== undefined) {
    await supabase.from('whiteboards').upsert(
      {
        home_id: homeId,
        board_key: KITCHEN_BOARD_KEY,
        content: kitchenNotes,
        // Any stored Yjs state describes the replaced text; clients reseed
        // from content when it is null.
        yjs_state: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: HOME_BOARD_CONFLICT },
    );
  }

  return Response.json({
    success: true,
    imported: {
      groceryItems: importedGroceryItems,
      kitchenChoreItems: importedKitchenChoreItems,
      kitchenNotes: kitchenNotes !== undefined,
    },
  });
}
