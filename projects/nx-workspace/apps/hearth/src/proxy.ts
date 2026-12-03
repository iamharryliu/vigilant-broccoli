import { NextRequest, NextResponse } from 'next/server';
import { isDevSandboxPath } from './lib/dev-sandbox';

const NOT_FOUND_PATH = '/dev-sandbox-not-found';

export function proxy(request: NextRequest) {
  if (
    process.env.NODE_ENV === 'production' &&
    isDevSandboxPath(request.nextUrl.pathname)
  ) {
    // A path with no route renders the app's 404 page with a 404 status.
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/|api/|.*\\..*).*)'],
};
