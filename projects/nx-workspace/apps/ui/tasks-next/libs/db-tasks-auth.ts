import type { GoogleTasksAuthAdapter } from '@vigilant-broccoli/react-lib-tasks';
import { API_ENDPOINT } from '../src/app/app.const';
import { authFetch, signInWithGoogle, useAuthStatus } from './auth';

// Talks to the same /api/tasks* contract under /api/db-tasks, so the component
// runs unchanged on top of any session.
export const withDbStorage = (
  auth: GoogleTasksAuthAdapter,
): GoogleTasksAuthAdapter => ({
  ...auth,
  authFetch: (input, init) =>
    auth.authFetch(
      String(input).replace(API_ENDPOINT.TASKS, API_ENDPOINT.DB_TASKS),
      init,
    ),
});

// Database mode signs in with Google like Google mode.
export const dbTasksAuth = withDbStorage({
  authFetch,
  useAuthStatus,
  signInWithGoogle,
});
