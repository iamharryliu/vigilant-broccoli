'use client';

import { useRef } from 'react';
import {
  EMBED_SESSION,
  EMBED_STORAGE,
  EmbedStorage,
} from '@vigilant-broccoli/common-js';
import { VB_APP_URL } from '@vigilant-broccoli/infrastructure';
import { useEmbedSessionProvider } from '@vigilant-broccoli/react-lib-auth';
import {
  GoogleTasksComponent,
  type GoogleTasksAuthAdapter,
} from '@vigilant-broccoli/react-lib-tasks';
import {
  authFetch,
  getSupabaseAccessToken,
  signInWithGoogle,
  useAuth,
  useAuthStatus,
} from '../providers/auth-provider';
import { IS_DEMO } from '../../../libs/demo/demo-mode';

// NEXT_PUBLIC_* must be read directly here for build-time inlining; set it to
// point at a local tasks-next.
const TASKS_URL = process.env.NEXT_PUBLIC_TASKS_URL || VB_APP_URL.TASKS.URL;
const TASKS_EMBED_PATH = 'embed';
const TASKS_FRAME_TITLE = 'Tasks';
// No allow-top-navigation, so the frame cannot redirect the app. The popup
// flags are the embed's documented set, for its own popup sign-in should the
// session handoff ever be dropped.
const TASKS_FRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';

const getTasksEmbedUrl = (storage: EmbedStorage, storageSelect: boolean) => {
  const url = new URL(TASKS_EMBED_PATH, TASKS_URL);
  url.searchParams.set(EMBED_SESSION.PARAM, EMBED_SESSION.PARENT);
  url.searchParams.set(EMBED_STORAGE.PARAM, storage);
  if (storageSelect) {
    url.searchParams.set(
      EMBED_STORAGE.SELECT_PARAM,
      EMBED_STORAGE.SELECT_ENABLED,
    );
  }
  return url;
};
const TASKS_ORIGIN = new URL(TASKS_URL).origin;

const DEMO_TASKS_AUTH: GoogleTasksAuthAdapter = {
  authFetch,
  useAuthStatus,
  signInWithGoogle,
};

// tasks-next is a separate deployment with its own backend, so the demo
// renders the same task UI against this app's in-memory /api/tasks instead.
const DemoTasksView = () => (
  <GoogleTasksComponent auth={DEMO_TASKS_AUTH} enableDragDrop />
);

// The frame borrows this app's session (`?session=parent`), so signing in here
// signs the Tasks tab in too; its sign-in and Reconnect Google buttons run
// this app's Google sign-in, which already requests the Tasks scope. The embed
// is chrome-less, so the border lives here to match the calendar frame in
// home-view.tsx.
const TasksFrame = ({
  storage = EMBED_STORAGE.GOOGLE,
  storageSelect = false,
}: {
  storage?: EmbedStorage;
  // Shows a storage select in the frame's header; `storage` is its initial value.
  storageSelect?: boolean;
}) => {
  const tasksEmbedUrl = getTasksEmbedUrl(storage, storageSelect);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const session = useAuth();

  useEmbedSessionProvider({
    frameRef,
    frameOrigin: TASKS_ORIGIN,
    accessToken: session?.access_token ?? null,
    getAccessToken: getSupabaseAccessToken,
    signIn: signInWithGoogle,
  });

  return (
    <div className="h-full w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
      <iframe
        ref={frameRef}
        src={tasksEmbedUrl.toString()}
        title={TASKS_FRAME_TITLE}
        sandbox={TASKS_FRAME_SANDBOX}
        className="h-full w-full border-0"
      />
    </div>
  );
};

export const GoogleTasksView = IS_DEMO ? DemoTasksView : TasksFrame;
