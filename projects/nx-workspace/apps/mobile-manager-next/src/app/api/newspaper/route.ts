import { NextRequest, NextResponse } from 'next/server';
import { getNewspaper } from '@vigilant-broccoli/newspaper';
import { requireAuth } from '../../../../libs/api-auth';
// Bundled at build time so the deployed function needs no workspace files.
import workspacePackage from '../../../../../../package.json';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  return NextResponse.json(await getNewspaper({ manifest: workspacePackage }));
}
