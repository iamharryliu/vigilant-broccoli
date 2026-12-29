import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { IS_DEMO } from '../../libs/demo/demo-mode';
import { createFakeRealtimeClient } from '../../libs/demo/fake-realtime';

let _supabase: SupabaseClient | null = null;

export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    if (!_supabase) {
      _supabase = IS_DEMO
        ? createFakeRealtimeClient()
        : createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL as string,
            process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
            // Realtime/stateless client only — the react-lib auth client owns the
            // stored session. Two clients sharing one storage key means two
            // auto-refresh tickers racing on a rotating refresh token.
            {
              auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false,
              },
            },
          );
    }
    return (_supabase as never)[prop];
  },
});
