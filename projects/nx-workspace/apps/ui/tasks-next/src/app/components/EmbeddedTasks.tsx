'use client';

import { useEffect, useState } from 'react';
import { EMBED_STORAGE, EmbedStorage } from '@vigilant-broccoli/common-js';
import {
  GoogleTasksComponent,
  STORAGE_KEY_SELECTED_TASK_LIST,
} from '@vigilant-broccoli/react-lib-tasks';
import { EmbedStorageSelect } from './EmbedStorageSelect';
import { embedTasksAuth, setSession } from '../../../libs/auth';
import { withDbStorage } from '../../../libs/db-tasks-auth';
import {
  DATABASE_SORT_MODE_STORE,
  GOOGLE_SORT_MODE_STORE,
  LOCAL_SORT_MODE_STORE,
  PARENT_SESSION_DATABASE_SORT_MODE_STORE,
  PARENT_SESSION_GOOGLE_SORT_MODE_STORE,
} from '../../../libs/kanban-store';
import {
  parentSessionDbTasksAuth,
  parentSessionTasksAuth,
} from '../../../libs/parent-session';
import { localTasksAuth } from '../../../libs/local-mode';
import { listenForPopupSession } from '../../../libs/sign-in-popup';

const EMBED_DB_TASKS_AUTH = withDbStorage(embedTasksAuth);

export function EmbeddedTasks({
  parentSession,
  storage: initialStorage,
  showStorageSelect,
}: {
  parentSession: boolean;
  storage: EmbedStorage;
  showStorageSelect: boolean;
}) {
  const [storage, setStorage] = useState(initialStorage);

  // List ids differ per store and the component remembers its last list under
  // one key, so a switch clears it and the keyed remount opens the default list.
  const changeStorage = (next: EmbedStorage) => {
    localStorage.removeItem(STORAGE_KEY_SELECTED_TASK_LIST);
    setStorage(next);
  };
  useEffect(() => {
    if (parentSession) return;
    return listenForPopupSession(tokens => void setSession(tokens));
  }, [parentSession]);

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
  const sortModeStore = isLocal
    ? LOCAL_SORT_MODE_STORE
    : parentSession
      ? isDatabase
        ? PARENT_SESSION_DATABASE_SORT_MODE_STORE
        : PARENT_SESSION_GOOGLE_SORT_MODE_STORE
      : isDatabase
        ? DATABASE_SORT_MODE_STORE
        : GOOGLE_SORT_MODE_STORE;

  return (
    <main className="h-dvh">
      {/* Embedders draw the frame: a border here would use this page's theme, not theirs. */}
      <GoogleTasksComponent
        key={storage}
        auth={auth}
        sortModeStore={sortModeStore}
        wrapInCard={false}
        enableDragDrop
        enableVoiceInput={false}
        enableRecurrence={isDatabase || isLocal}
        leadingHeaderActions={
          showStorageSelect && (
            <EmbedStorageSelect value={storage} onChange={changeStorage} />
          )
        }
      />
    </main>
  );
}
