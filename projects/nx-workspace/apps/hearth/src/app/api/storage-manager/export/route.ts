import { NextRequest } from 'next/server';
import {
  createServerClient,
  getBearerToken,
} from '../../../../../libs/supabase-server';
import { getImageUrl } from '../r2';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';

export const runtime = 'nodejs';

interface ExportItem {
  title: string;
  description: string;
  tags: string[];
  room: string | null;
  createdAt: string;
  images: { base64: string; mimeType: string; sortOrder: number }[];
  notes: { text: string; category: string | null; createdAt: string }[];
}

export interface WhereIsExport {
  version: 1;
  exportedAt: string;
  homeId: number;
  rooms: string[];
  items: ExportItem[];
}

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

  const [{ data: items }, { data: rooms }] = await Promise.all([
    supabase
      .from('where_is_items')
      .select('*, where_is_images(*), where_is_notes(*)')
      .eq('home_id', homeId)
      .order('created_at', { ascending: false }),
    supabase
      .from('where_is_rooms')
      .select('id, name')
      .eq('home_id', homeId)
      .order('name'),
  ]);
  const roomNameById = new Map(
    (rooms ?? []).map(room => [room.id as string, room.name as string]),
  );

  const exportItems: ExportItem[] = await Promise.all(
    (items ?? []).map(async item => {
      const sortedImages = (
        item.where_is_images as {
          r2_key: string;
          mime_type: string;
          sort_order: number;
        }[]
      ).sort((a, b) => a.sort_order - b.sort_order);

      const images = await Promise.all(
        sortedImages.map(async img => {
          const url = await getImageUrl(img.r2_key);
          const res = await fetch(url);
          const buffer = Buffer.from(await res.arrayBuffer());
          return {
            base64: buffer.toString('base64'),
            mimeType: img.mime_type,
            sortOrder: img.sort_order,
          };
        }),
      );

      return {
        title: item.title,
        description: item.description,
        tags: item.tags,
        room: roomNameById.get(item.room_id) ?? null,
        createdAt: item.created_at,
        images,
        notes: (
          item.where_is_notes as {
            text: string;
            category: string | null;
            created_at: string;
          }[]
        )
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(note => ({
            text: note.text,
            category: note.category,
            createdAt: note.created_at,
          })),
      };
    }),
  );

  const exportData: WhereIsExport = {
    version: 1,
    exportedAt: new Date().toISOString(),
    homeId: Number(homeId),
    rooms: [...roomNameById.values()],
    items: exportItems,
  };

  return new Response(JSON.stringify(exportData), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="storage-manager-export-${homeId}-${Date.now()}.json"`,
    },
  });
}
