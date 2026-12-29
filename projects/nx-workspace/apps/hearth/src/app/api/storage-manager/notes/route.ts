import { NextRequest } from 'next/server';
import {
  createServerClient,
  getBearerToken,
} from '../../../../../libs/supabase-server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  WHERE_IS_NOTE_CATEGORY,
  WhereIsNote,
  WhereIsNoteCategory,
} from '../../../../lib/types';

const NOTE_CATEGORIES: string[] = Object.values(WHERE_IS_NOTE_CATEGORY);
const ERROR_TEXT_REQUIRED = 'A note is required.';
const ERROR_INVALID_CATEGORY = 'Unknown note category.';

interface NoteRow {
  id: string;
  text: string;
  category: WhereIsNoteCategory | null;
  created_at: string;
}

const toWhereIsNote = (row: NoteRow): WhereIsNote => ({
  id: row.id,
  text: row.text,
  category: row.category,
  createdAt: row.created_at,
});

const badRequest = (error: string) =>
  Response.json({ error }, { status: HTTP_STATUS_CODES.BAD_REQUEST });

export async function POST(request: NextRequest) {
  const { itemId, homeId, userId, text, category } = (await request.json()) as {
    itemId: string;
    homeId: number;
    userId: string;
    text: string;
    category?: string | null;
  };
  const trimmed = text?.trim();
  if (!trimmed) return badRequest(ERROR_TEXT_REQUIRED);
  if (category && !NOTE_CATEGORIES.includes(category))
    return badRequest(ERROR_INVALID_CATEGORY);
  const supabase = createServerClient(getBearerToken(request));

  const { data, error } = await supabase
    .from('where_is_notes')
    .insert({
      item_id: itemId,
      home_id: homeId,
      user_id: userId,
      text: trimmed,
      category: category || null,
    })
    .select('id, text, category, created_at')
    .single();

  if (error)
    return Response.json(
      { error: error.message },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  return Response.json(toWhereIsNote(data));
}

export async function DELETE(request: NextRequest) {
  const { id } = (await request.json()) as { id: string };
  const supabase = createServerClient(getBearerToken(request));

  const { error } = await supabase.from('where_is_notes').delete().eq('id', id);

  if (error)
    return Response.json(
      { error: error.message },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  return Response.json({ success: true });
}
