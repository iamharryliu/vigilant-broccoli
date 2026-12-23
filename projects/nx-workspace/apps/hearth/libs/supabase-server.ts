import { createClient } from '@supabase/supabase-js';
import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
} from '@vigilant-broccoli/common-js';
import { IS_DEMO } from './demo/demo-mode';
import { createServerFake } from './demo/fake-supabase';
import { DEMO_TOKEN } from './demo/seed';

export const getBearerToken = (request: Request) => {
  const header = request.headers.get(AUTHORIZATION_HEADER) ?? '';
  return header.startsWith(BEARER_PREFIX)
    ? header.slice(BEARER_PREFIX.length)
    : '';
};

export const createServerClient = (accessToken: string) =>
  IS_DEMO
    ? createServerFake(accessToken)
    : createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL as string,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
        {
          global: {
            headers: { Authorization: `${BEARER_PREFIX}${accessToken}` },
          },
        },
      );

export const createAdminClient = () =>
  IS_DEMO
    ? createServerFake(DEMO_TOKEN)
    : createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL as string,
        process.env.SUPABASE_SECRET_KEY as string,
        { auth: { autoRefreshToken: false, persistSession: false } },
      );
