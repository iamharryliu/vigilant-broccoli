import { createClient } from '@supabase/supabase-js';
import { IS_DEMO } from './demo/demo-mode';
import { createDemoSupabase } from './demo/fake-supabase';

export const supabase = IS_DEMO
  ? createDemoSupabase()
  : createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
    );
