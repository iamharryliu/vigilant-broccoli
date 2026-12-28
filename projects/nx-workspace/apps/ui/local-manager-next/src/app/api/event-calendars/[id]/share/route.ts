import { NextRequest, NextResponse } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { getUserEmail } from '../../../../../../libs/server-auth';
import { getEventCalendar } from '../../../../../lib/event-calendars.db';
import {
  getCalendarAdminClient,
  SHARE_ROLES,
  ShareRole,
  shareGoogleCalendar,
} from '../../../../../lib/google-calendar-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_EMAILS = 20;
const EMAILS_ERROR = `Provide between 1 and ${MAX_EMAILS} email addresses`;
const ROLE_ERROR = `Role must be one of: ${SHARE_ROLES.join(', ')}`;

type RouteContext = { params: Promise<{ id: string }> };

const errorResponse = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

export async function POST(request: NextRequest, { params }: RouteContext) {
  const userEmail = await getUserEmail(request);
  if (!userEmail) {
    return errorResponse('Unauthorized', HTTP_STATUS_CODES.UNAUTHORIZED);
  }

  const { emails, role } = await request.json();
  if (
    !Array.isArray(emails) ||
    !emails.length ||
    emails.length > MAX_EMAILS ||
    !emails.every(email => typeof email === 'string' && email.trim())
  ) {
    return errorResponse(EMAILS_ERROR, HTTP_STATUS_CODES.BAD_REQUEST);
  }
  if (!SHARE_ROLES.includes(role)) {
    return errorResponse(ROLE_ERROR, HTTP_STATUS_CODES.BAD_REQUEST);
  }

  const { id } = await params;
  const eventCalendar = await getEventCalendar(id);
  if (!eventCalendar) {
    return errorResponse('Calendar not found', HTTP_STATUS_CODES.INVALID_PATH);
  }

  try {
    const results = await shareGoogleCalendar(
      getCalendarAdminClient(),
      eventCalendar.googleCalendarId,
      [...new Set(emails.map((email: string) => email.trim()))],
      role as ShareRole,
    );
    return NextResponse.json({ results });
  } catch (error) {
    console.error('[event-calendars/share]', error);
    return errorResponse(
      error instanceof Error ? error.message : 'Unexpected error',
      HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
    );
  }
}
