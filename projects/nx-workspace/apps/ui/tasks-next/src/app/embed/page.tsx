import type { Metadata } from 'next';
import {
  EMBED_SESSION,
  EMBED_STORAGE,
  toEmbedStorage,
} from '@vigilant-broccoli/common-js';
import { PAGE_TITLE } from '../app.const';
import { EmbeddedTasks } from '../components/EmbeddedTasks';

export const metadata: Metadata = { title: PAGE_TITLE.EMBED };

export default async function EmbedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <EmbeddedTasks
      parentSession={params[EMBED_SESSION.PARAM] === EMBED_SESSION.PARENT}
      storage={toEmbedStorage(params[EMBED_STORAGE.PARAM])}
      showStorageSelect={
        params[EMBED_STORAGE.SELECT_PARAM] === EMBED_STORAGE.SELECT_ENABLED
      }
    />
  );
}
