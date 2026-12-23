import { NextRequest, NextResponse } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { isDevSandboxPath } from './lib/dev-sandbox';
import { DEMO_DISABLED_MESSAGE, IS_DEMO } from '../libs/demo/demo-mode';

const NOT_FOUND_PATH = '/dev-sandbox-not-found';
const API_PREFIX = '/api/';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Only the routes listed in the API matcher entries below reach this branch;
  // they need Claude, R2 or the media service, none of which the demo has.
  if (pathname.startsWith(API_PREFIX)) {
    return IS_DEMO
      ? NextResponse.json(
          { error: DEMO_DISABLED_MESSAGE },
          { status: HTTP_STATUS_CODES.FORBIDDEN },
        )
      : NextResponse.next();
  }
  if (process.env.NODE_ENV === 'production' && isDevSandboxPath(pathname)) {
    // A path with no route renders the app's 404 page with a 404 status.
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/|api/|.*\\..*).*)',
    '/api/docs/upload-url',
    '/api/kitchen-planner/chat',
    '/api/kitchen-planner/extract-ingredients',
    '/api/kitchen-planner/recipes/:id/generate-tags',
    '/api/price-tracker/analyze',
    '/api/receipts/analyze',
    '/api/receipts/upload-url',
    '/api/storage-manager/analyze',
    '/api/storage-manager/reanalyze',
    '/api/storage-manager/upload-url',
    '/api/whiteboard/assistant',
  ],
};
