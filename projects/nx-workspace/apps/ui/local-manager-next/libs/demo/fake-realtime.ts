import type { SupabaseClient } from '@supabase/supabase-js';

const SUBSCRIBED_STATUS = 'SUBSCRIBED';

// A channel with no peers: it reports SUBSCRIBED so callers treat the
// connection as live, and every send or presence update goes nowhere.
const createChannel = () => {
  const channel = {
    on: () => channel,
    subscribe: (callback?: (status: string) => void) => {
      if (callback) queueMicrotask(() => callback(SUBSCRIBED_STATUS));
      return channel;
    },
    presenceState: () => ({}),
    track: async () => 'ok',
    untrack: async () => 'ok',
    send: async () => 'ok',
    unsubscribe: async () => 'ok',
  };
  return channel;
};

// Covers only the realtime calls the app's browser client makes (notepad
// broadcast, event-calendar change feed, live-locations presence).
export const createFakeRealtimeClient = (): SupabaseClient =>
  ({
    channel: createChannel,
    removeChannel: async () => 'ok',
    realtime: { setAuth: async () => undefined },
  }) as unknown as SupabaseClient;
