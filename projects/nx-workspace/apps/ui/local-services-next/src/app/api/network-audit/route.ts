import { NextRequest, NextResponse } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  getNetworkAuditStatus,
  runSync,
  setNetworkAuditEnabled,
} from './_lib/network-audit-scheduler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ERR_INVALID_BODY = 'Invalid request body';

export async function GET() {
  return NextResponse.json(getNetworkAuditStatus());
}

// Body: { enabled?: boolean } toggles the scheduled sync; { refresh: true }
// runs one sync now and returns once it finishes.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { error: ERR_INVALID_BODY },
      { status: HTTP_STATUS_CODES.BAD_REQUEST },
    );
  }
  const { enabled, refresh } = body as { enabled?: unknown; refresh?: unknown };
  if (typeof enabled === 'boolean') await setNetworkAuditEnabled(enabled);
  if (refresh === true) await runSync();
  return NextResponse.json(getNetworkAuditStatus());
}
