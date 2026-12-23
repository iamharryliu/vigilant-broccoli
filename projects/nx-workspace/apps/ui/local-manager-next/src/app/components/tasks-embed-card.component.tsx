'use client';

import { useRef } from 'react';
import {
  EMBED_SESSION,
  EMBED_STORAGE,
  EmbedStorage,
} from '@vigilant-broccoli/common-js';
import { VB_APP_URL } from '@vigilant-broccoli/infrastructure';
import { useEmbedSessionProvider } from '@vigilant-broccoli/react-lib-auth';
import { GoogleTasksComponent } from '@vigilant-broccoli/react-lib-tasks';
import {
  getSupabaseAccessToken,
  googleTasksAuth,
  signInWithGoogle,
  useAuth,
} from '../../../libs/auth';
import { IS_DEMO } from '../../../libs/demo/demo-mode';

// NEXT_PUBLIC_* must be read directly here for build-time inlining; set it to
// point at a local tasks-next.
const TASKS_URL = process.env.NEXT_PUBLIC_TASKS_URL || VB_APP_URL.TASKS.URL;
const TASKS_EMBED_PATH = 'embed';
const TASKS_FRAME_TITLE = 'Tasks';
// No allow-top-navigation, so the frame cannot redirect the manager; the
// sign-in popup needs allow-popups and must escape the sandbox to run Google
// sign-in normally.
const TASKS_FRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';

const getEmbedUrl = (storage: EmbedStorage, storageSelect: boolean) => {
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

type TasksCardProps = {
  storage?: EmbedStorage;
  // Shows a storage select in the frame's header; `storage` is its initial value.
  storageSelect?: boolean;
};

// The frame is chrome-less, so the border lives here to match the calendar
// panel's theme colours. `storage` picks where the frame keeps its tasks, and
// the frame borrows this app's session, so no second sign-in.
const TasksFrameCard = ({
  storage = EMBED_STORAGE.GOOGLE,
  storageSelect = false,
}: TasksCardProps) => {
  const embedUrl = getEmbedUrl(storage, storageSelect);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const session = useAuth();

  useEmbedSessionProvider({
    frameRef,
    frameOrigin: embedUrl.origin,
    accessToken: session?.access_token ?? null,
    getAccessToken: getSupabaseAccessToken,
    signIn: signInWithGoogle,
  });

  return (
    <div className="h-full overflow-hidden rounded-lg border border-gray-300 dark:border-gray-700">
      <iframe
        ref={frameRef}
        src={embedUrl.toString()}
        title={TASKS_FRAME_TITLE}
        sandbox={TASKS_FRAME_SANDBOX}
        className="h-full w-full border-0"
      />
    </div>
  );
};

// The hosted tasks-next frame would reach its real backend, so the demo
// renders the same checklist against this app's seeded /api/tasks routes.
export const TasksCard = (props: TasksCardProps) =>
  IS_DEMO ? (
    <GoogleTasksComponent
      auth={googleTasksAuth}
      enableDragDrop
      enableVoiceInput={false}
    />
  ) : (
    <TasksFrameCard {...props} />
  );
