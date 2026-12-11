import { NextRequest, NextResponse } from 'next/server';
import { IS_DEMO } from '../libs/demo/demo-mode';
import { handleDemoApiRequest } from '../libs/demo/demo-api';

// The demo answers every API route here, so the route modules (and their
// Supabase, Google and VB Express clients) never load.
export function proxy(request: NextRequest) {
  return IS_DEMO ? handleDemoApiRequest(request) : NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};
