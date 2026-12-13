import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { isOwnerEmail } from '../libs/auth-policy';

const unauthorized = (): NextResponse =>
  NextResponse.json(
    { error: 'Unauthorized' },
    { status: HTTP_STATUS_CODES.UNAUTHORIZED },
  );

const forbidden = (): NextResponse =>
  NextResponse.json(
    { error: 'Forbidden' },
    { status: HTTP_STATUS_CODES.FORBIDDEN },
  );

// These routes shell out to the host's gcloud, aws, fly, wrangler and
// terraform CLIs and the credentials route returns Vault and RabbitMQ
// secrets, so every one requires the owner's Supabase session. A valid session
// alone is not enough: the Supabase project is shared with Hearth, whose
// signup is open to anyone.
export async function proxy(request: NextRequest) {
  const auth = request.headers.get(AUTHORIZATION_HEADER);
  if (!auth?.startsWith(BEARER_PREFIX)) return unauthorized();
  const token = auth.slice(BEARER_PREFIX.length);

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
  );
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return unauthorized();
  if (!isOwnerEmail(data.user.email)) return forbidden();

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
