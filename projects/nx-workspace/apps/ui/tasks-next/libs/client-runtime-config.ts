import { RUNTIME_CONFIG } from '../src/app/app.const';
import { IS_PREVIEW } from './preview-mode';
import type { ClientRuntimeConfig } from './runtime-config';

const MISSING_CONFIG_ERROR = `${RUNTIME_CONFIG.PATH} did not load before the app`;

// The static preview has no /runtime-config.js, and nothing in it signs in, so
// the auth client only needs values that construct it.
const PREVIEW_CONFIG: ClientRuntimeConfig = {
  supabaseUrl: 'https://preview.invalid',
  supabasePublishableKey: 'preview',
  frameAncestors: [],
};

const readConfig = (): ClientRuntimeConfig => {
  if (IS_PREVIEW) return PREVIEW_CONFIG;
  const config = (
    window as unknown as Record<string, ClientRuntimeConfig | undefined>
  )[RUNTIME_CONFIG.GLOBAL];
  if (!config) throw new Error(MISSING_CONFIG_ERROR);
  return config;
};

export const getSupabaseUrl = () => readConfig().supabaseUrl;
export const getSupabasePublishableKey = () =>
  readConfig().supabasePublishableKey;
export const getFrameAncestors = () => readConfig().frameAncestors;
