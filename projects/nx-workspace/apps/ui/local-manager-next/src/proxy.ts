import { NextResponse } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';

// Most API routes have no auth and rely on the loopback bind. A DNS rebinding
// page gets past it by sending its own hostname, and any page the browser
// visits can send a no-cors `text/plain` or form POST to 127.0.0.1 that the
// routes' `request.json()` still parses. The matcher runs this proxy only for
// hosts outside the allowlist and for API requests a browser marks as coming
// from another origin, so real requests never pass through it and upload
// bodies are not buffered.
export function proxy() {
  return NextResponse.json(
    { error: 'Forbidden' },
    { status: HTTP_STATUS_CODES.FORBIDDEN },
  );
}

// Must be a literal for Next's static analysis. Mirrors the hosts in
// libs/@vigilant-broccoli/infrastructure/src/lib/local-manager-origins.json:
// the Traefik host, the PM2 bind (1337) and `next dev` (3000).
export const config = {
  matcher: [
    {
      source: '/:path*',
      missing: [
        {
          type: 'header',
          key: 'host',
          value:
            '(manager\\.vigilant-broccoli\\.internal|127\\.0\\.0\\.1:(1337|3000)|localhost:(1337|3000))',
        },
      ],
    },
    // Zone apps under their basePath guard their own /api with a Bearer token.
    {
      source: '/api/:path*',
      has: [
        {
          type: 'header',
          key: 'sec-fetch-site',
          value: '(cross-site|same-site)',
        },
      ],
    },
  ],
};
