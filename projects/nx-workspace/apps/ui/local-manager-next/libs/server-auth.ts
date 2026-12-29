import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
} from '@vigilant-broccoli/common-js';
import { supabase } from '../src/lib/supabase';

export type RequestUser = { email: string; name: string | null };

export const getRequestUser = async (
  request: Request,
): Promise<RequestUser | null> => {
  const auth = request.headers.get(AUTHORIZATION_HEADER);
  if (!auth?.startsWith(BEARER_PREFIX)) return null;
  const token = auth.slice(BEARER_PREFIX.length);

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user?.email) return null;
  const metadata = data.user.user_metadata ?? {};
  return {
    email: data.user.email,
    name: metadata.full_name ?? metadata.name ?? null,
  };
};

export const getUserEmail = async (request: Request): Promise<string | null> =>
  (await getRequestUser(request))?.email ?? null;
