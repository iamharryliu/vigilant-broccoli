'use client';

import { createContext, createElement, ReactNode, useContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
  CONTENT_TYPE_HEADER,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import type { SupabaseAuth } from '@vigilant-broccoli/react-lib-auth';
import { DEMO_USER } from './demo-mode';

const DEMO_ACCESS_TOKEN = 'demo-access-token';
const SESSION_LIFETIME_S = 24 * 60 * 60;

const DEMO_SESSION: Session = {
  access_token: DEMO_ACCESS_TOKEN,
  refresh_token: 'demo-refresh-token',
  expires_in: SESSION_LIFETIME_S,
  token_type: 'bearer',
  user: {
    id: DEMO_USER.ID,
    email: DEMO_USER.EMAIL,
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00.000Z',
    app_metadata: { provider: 'google' },
    user_metadata: { full_name: DEMO_USER.NAME },
  },
};

const DemoSessionContext = createContext<Session>(DEMO_SESSION);

const noop = async () => undefined;

const buildAuthHeaders: SupabaseAuth['buildAuthHeaders'] = async options => ({
  [AUTHORIZATION_HEADER]: `${BEARER_PREFIX}${DEMO_ACCESS_TOKEN}`,
  ...(options?.json ? { [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE } : {}),
});

// Same surface as createSupabaseAuth, signed in as the fictional demo user
// without ever contacting Supabase or Google.
export const createDemoAuth = (): SupabaseAuth => ({
  AuthProvider: ({ children }: { children: ReactNode }) =>
    createElement(
      DemoSessionContext.Provider,
      { value: DEMO_SESSION },
      children,
    ),
  AuthCallbackPage: () => null,
  useAuth: () => useContext(DemoSessionContext),
  useAuthStatus: () => 'authenticated',
  signInWithGoogle: noop,
  signOut: noop,
  getSupabaseAccessToken: async () => DEMO_ACCESS_TOKEN,
  buildAuthHeaders,
  authFetch: async (input, init = {}) =>
    fetch(input, {
      ...init,
      headers: {
        ...(await buildAuthHeaders({ json: typeof init.body === 'string' })),
        ...init.headers,
      },
    }),
  setSession: noop,
});
