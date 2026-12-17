import { NextRequest, NextResponse } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { getUserEmail } from '../../../../../../libs/server-auth';
import { getEventCalendar } from '../../../../../lib/event-calendars.db';
import {
  clearGoogleCalendarEvents,
  getCalendarAdminClient,
} from '../../../../../lib/google-calendar-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const userEmail = await getUserEmail(request);
  if (!userEmail)
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: HTTP_STATUS_CODES.UNAUTHORIZED },
    );

  const { id } = await params;
  const existing = await getEventCalendar(id);
  if (!existing)
    return NextResponse.json(
      { error: 'Calendar not found' },
      { status: HTTP_STATUS_CODES.INVALID_PATH },
    );

  try {
    const removed = await clearGoogleCalendarEvents(
      getCalendarAdminClient(),
      existing.googleCalendarId,
    );
    return NextResponse.json({ removed });
  } catch (error) {
    console.error('[event-calendars]', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unexpected error' },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  }
}
