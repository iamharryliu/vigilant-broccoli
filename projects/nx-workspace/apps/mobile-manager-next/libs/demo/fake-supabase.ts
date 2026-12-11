import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { DEMO_ACCESS_TOKEN, DEMO_USER } from './demo-mode';

const SESSION_TTL_SECONDS = 60 * 60;
const AUTH_EVENT = {
  INITIAL_SESSION: 'INITIAL_SESSION',
  SIGNED_OUT: 'SIGNED_OUT',
} as const;
const SUBSCRIBED = 'SUBSCRIBED';

type AuthListener = (event: string, session: Session | null) => void;

const buildSession = (): Session =>
  ({
    access_token: DEMO_ACCESS_TOKEN,
    refresh_token: DEMO_ACCESS_TOKEN,
    token_type: 'bearer',
    expires_in: SESSION_TTL_SECONDS,
    expires_at: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    user: DEMO_USER,
  }) as Session;

// A single-device room: nothing is broadcast, but the notepad only loads once
// its channel reports SUBSCRIBED.
const channel = () => {
  const handle: Record<string, unknown> = {
    presenceState: () => ({}),
    on: () => handle,
    subscribe: (callback?: (status: string) => void) => {
      queueMicrotask(() => callback?.(SUBSCRIBED));
      return handle;
    },
    send: async () => 'ok',
    track: async () => 'ok',
    untrack: async () => 'ok',
    unsubscribe: async () => 'ok',
  };
  return handle;
};

// Browser stand-in for the Supabase client: starts signed in as the demo user,
// with no Supabase or Google round-trip.
export const createDemoSupabase = () => {
  let session: Session | null = buildSession();
  const listeners = new Set<AuthListener>();
  const emit = (event: string) =>
    listeners.forEach(listener => listener(event, session));

  return {
    channel,
    removeChannel: async () => 'ok',
    realtime: { setAuth: () => undefined },
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: (listener: AuthListener) => {
        listeners.add(listener);
        queueMicrotask(() => listener(AUTH_EVENT.INITIAL_SESSION, session));
        return {
          data: {
            subscription: { unsubscribe: () => listeners.delete(listener) },
          },
        };
      },
      // Every page load starts signed in, so returning home is the sign-in.
      signInWithOAuth: async () => {
        window.location.assign('/');
        return { data: {}, error: null };
      },
      signOut: async () => {
        session = null;
        emit(AUTH_EVENT.SIGNED_OUT);
        return { error: null };
      },
    },
  } as unknown as SupabaseClient;
};
