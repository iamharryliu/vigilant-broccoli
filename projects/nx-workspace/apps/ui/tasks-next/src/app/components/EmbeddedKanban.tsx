'use client';

import { useEffect } from 'react';
import { EMBED_STORAGE, EmbedStorage } from '@vigilant-broccoli/common-js';
import {
  GoogleTasksComponent,
  KanbanBoards,
} from '@vigilant-broccoli/react-lib-tasks';
import { embedTasksAuth, setSession } from '../../../libs/auth';
import { withDbStorage } from '../../../libs/db-tasks-auth';
import {
  GOOGLE_KANBAN_STORE,
  KANBAN_STORE_BY_MODE,
  PARENT_SESSION_DATABASE_KANBAN_STORE,
  PARENT_SESSION_GOOGLE_KANBAN_STORE,
} from '../../../libs/kanban-store';
import {
  parentSessionDbTasksAuth,
  parentSessionTasksAuth,
} from '../../../libs/parent-session';
import { STORAGE_MODE } from '../../../libs/storage-mode';
import { localTasksAuth } from '../../../libs/local-mode';
import { listenForPopupSession } from '../../../libs/sign-in-popup';

const EMBED_DB_TASKS_AUTH = withDbStorage(embedTasksAuth);

export function EmbeddedKanban({
  parentSession,
  storage,
}: {
  parentSession: boolean;
  storage: EmbedStorage;
}) {
  const isDatabase = storage === EMBED_STORAGE.DATABASE;
  const isLocal = storage === EMBED_STORAGE.LOCAL;
  const auth = isLocal
    ? localTasksAuth
    : parentSession
      ? isDatabase
        ? parentSessionDbTasksAuth
        : parentSessionTasksAuth
      : isDatabase
        ? EMBED_DB_TASKS_AUTH
        : embedTasksAuth;
  const store = isLocal
    ? KANBAN_STORE_BY_MODE[STORAGE_MODE.LOCAL]
    : parentSession
      ? isDatabase
        ? PARENT_SESSION_DATABASE_KANBAN_STORE
        : PARENT_SESSION_GOOGLE_KANBAN_STORE
      : isDatabase
        ? KANBAN_STORE_BY_MODE[STORAGE_MODE.DATABASE]
        : GOOGLE_KANBAN_STORE;
  const isSignedIn = auth.useAuthStatus() === 'authenticated';

  useEffect(() => {
    if (parentSession) return;
    return listenForPopupSession(tokens => void setSession(tokens));
  }, [parentSession]);

  return (
    <main className="h-dvh">
      {isSignedIn ? (
        <KanbanBoards
          auth={auth}
          store={store}
          enableRecurrence={isDatabase || isLocal}
          canDeleteFirstList={isDatabase || isLocal}
        />
      ) : (
        // The list's sign-in prompt; the board needs a signed-in store.
        <GoogleTasksComponent
          auth={auth}
          wrapInCard={false}
          enableVoiceInput={false}
        />
      )}
    </main>
  );
}
