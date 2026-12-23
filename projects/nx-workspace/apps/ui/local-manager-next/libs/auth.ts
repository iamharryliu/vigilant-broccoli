import { createSupabaseAuth } from '@vigilant-broccoli/react-lib-auth';
import { GoogleTasksAuthAdapter } from '@vigilant-broccoli/react-lib-tasks';
import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
  CONTENT_TYPE_HEADER,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import { API_ENDPOINTS } from '../src/app/constants/api-endpoints';
import { createDemoAuth } from './demo/demo-auth';
import { IS_DEMO } from './demo/demo-mode';

// Adding a scope makes existing users sign in again once to grant it.
const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/gmail.settings.basic',
].join(' ');

const persistGoogleRefreshToken = async ({
  refreshToken,
  accessToken,
}: {
  refreshToken: string;
  accessToken: string | null;
}) => {
  if (!accessToken) return;
  await fetch(API_ENDPOINTS.GOOGLE_TOKEN, {
    method: 'POST',
    headers: {
      [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE,
      [AUTHORIZATION_HEADER]: `${BEARER_PREFIX}${accessToken}`,
    },
    body: JSON.stringify({ refreshToken }),
  });
};

export const {
  AuthProvider,
  AuthCallbackPage,
  useAuth,
  useAuthStatus,
  signInWithGoogle,
  signOut,
  getSupabaseAccessToken,
  buildAuthHeaders,
  authFetch,
} = IS_DEMO
  ? createDemoAuth()
  : createSupabaseAuth({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
      googleScopes: GOOGLE_SCOPES,
      offlineAccess: true,
      onProviderRefreshToken: persistGoogleRefreshToken,
      routes: {
        home: '/',
        login: '/login',
        callback: '/auth/callback',
      },
    });

export const googleTasksAuth: GoogleTasksAuthAdapter = {
  authFetch,
  useAuthStatus,
  signInWithGoogle,
};
