'use client';

import { useEffect } from 'react';
import { EMBED_STORAGE, EmbedStorage } from '@vigilant-broccoli/common-js';
import { GoogleTasksComponent } from '@vigilant-broccoli/react-lib-tasks';
import { embedTasksAuth, setSession } from '../../../libs/auth';
import { withDbStorage } from '../../../libs/db-tasks-auth';
import {
  parentSessionDbTasksAuth,
  parentSessionTasksAuth,
} from '../../../libs/parent-session';
import { listenForPopupSession } from '../../../libs/sign-in-popup';

const EMBED_DB_TASKS_AUTH = withDbStorage(embedTasksAuth);

export function EmbeddedTasks({
  parentSession,
  storage,
}: {
  parentSession: boolean;
  storage: EmbedStorage;
}) {
  useEffect(() => {
    if (parentSession) return;
    return listenForPopupSession(tokens => void setSession(tokens));
  }, [parentSession]);

  const isDatabase = storage === EMBED_STORAGE.DATABASE;
  const auth = parentSession
    ? isDatabase
      ? parentSessionDbTasksAuth
      : parentSessionTasksAuth
    : isDatabase
      ? EMBED_DB_TASKS_AUTH
      : embedTasksAuth;

  return (
    <main className="h-dvh">
      {/* Embedders draw the frame: a border here would use this page's theme, not theirs. */}
      <GoogleTasksComponent
        auth={auth}
        wrapInCard={false}
        enableDragDrop
        enableVoiceInput={false}
        enableRecurrence={isDatabase}
      />
    </main>
  );
}
