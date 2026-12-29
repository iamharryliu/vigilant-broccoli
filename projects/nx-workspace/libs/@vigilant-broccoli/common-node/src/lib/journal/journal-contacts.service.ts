import { readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { JournalContact } from '@vigilant-broccoli/common-js';
import { getEnvironmentVariable } from '../utils';

const GITEA_URL = 'https://git.vigilant-broccoli.app';
const GITEA_JOURNAL_REPO = 'iamharryliu/journal';
const GITEA_TOKEN_ENV_VAR = 'GITEA_JOURNAL_TOKEN';
const CF_ACCESS_CLIENT_ID_ENV_VAR = 'GITEA_CF_ACCESS_CLIENT_ID';
const CF_ACCESS_CLIENT_SECRET_ENV_VAR = 'GITEA_CF_ACCESS_CLIENT_SECRET';
const LOCAL_JOURNAL_DIR = join(homedir(), 'journal');
const MARKDOWN_EXTENSION = '.md';
const TABLE_ROW = /^\s*\|(.*)\|\s*$/;
const SEPARATOR_CELL = /^:?-{3,}:?$/;
const HEADER = ['provider', 'number'];
const GITEA_CACHE_MS = 60_000;

const toCells = (line: string) =>
  TABLE_ROW.exec(line)?.[1]
    .split('|')
    .map(cell => cell.trim());

const isContactHeader = (cells: string[] | undefined) =>
  cells?.length === HEADER.length &&
  cells.every((cell, index) => cell.toLowerCase() === HEADER[index]);

const isSeparator = (cells: string[] | undefined) =>
  cells !== undefined &&
  cells.length > 0 &&
  cells.every(cell => SEPARATOR_CELL.test(cell));

// Rows of the first table whose header is `Provider | Number`; undefined when
// the text has none.
const parseContactTable = (markdown: string): JournalContact[] | undefined => {
  const lines = markdown.split('\n');
  const headerIndex = lines.findIndex(
    (line, index) =>
      isContactHeader(toCells(line)) &&
      isSeparator(toCells(lines[index + 1] ?? '')),
  );
  if (headerIndex === -1) return undefined;

  const contacts: JournalContact[] = [];
  for (const line of lines.slice(headerIndex + 2)) {
    const cells = toCells(line);
    if (!cells) break;
    const [provider, number] = cells;
    if (provider && number) contacts.push({ provider, number });
  }
  return contacts;
};

// Hidden folders such as `.obsidian` hold app data, not notes.
const isNote = (path: string) =>
  path.endsWith(MARKDOWN_EXTENSION) &&
  !path.split('/').some(segment => segment.startsWith('.'));

const readLocalJournalContacts = async (): Promise<JournalContact[]> => {
  let paths: string[];
  try {
    paths = await readdir(LOCAL_JOURNAL_DIR, { recursive: true });
  } catch {
    return [];
  }
  for (const path of paths.filter(isNote).sort()) {
    const contacts = parseContactTable(
      await readFile(join(LOCAL_JOURNAL_DIR, path), 'utf8'),
    );
    if (contacts) return contacts;
  }
  return [];
};

type GiteaTreeEntry = { path: string; sha: string; type: string };

type GiteaHeaders = Record<string, string> | undefined;

// Resolved once per process: the credentials are optional, and the helper warns
// on every unset read, which would repeat on each request.
let giteaHeaders: { value: GiteaHeaders } | undefined;

const getGiteaHeaders = (): GiteaHeaders => {
  if (giteaHeaders) return giteaHeaders.value;
  const token = getEnvironmentVariable(GITEA_TOKEN_ENV_VAR);
  const clientId = getEnvironmentVariable(CF_ACCESS_CLIENT_ID_ENV_VAR);
  const clientSecret = getEnvironmentVariable(CF_ACCESS_CLIENT_SECRET_ENV_VAR);
  giteaHeaders = {
    value:
      token && clientId && clientSecret
        ? {
            Authorization: `token ${token}`,
            'CF-Access-Client-Id': clientId,
            'CF-Access-Client-Secret': clientSecret,
          }
        : undefined,
  };
  return giteaHeaders.value;
};

const giteaGet = async <T>(
  headers: Record<string, string>,
  path: string,
): Promise<T> => {
  const response = await fetch(
    `${GITEA_URL}/api/v1/repos/${GITEA_JOURNAL_REPO}${path}`,
    { headers, cache: 'no-store' },
  );
  if (!response.ok)
    throw new Error(`Gitea ${path} returned ${response.status}`);
  return response.json() as Promise<T>;
};

// A blob's sha names its content, so a parsed note never needs fetching twice.
const parsedBlobs = new Map<string, JournalContact[] | undefined>();
let cachedGiteaContacts: { contacts: JournalContact[]; at: number } | undefined;

const readGiteaJournalContacts = async (
  headers: Record<string, string>,
): Promise<JournalContact[]> => {
  if (
    cachedGiteaContacts &&
    Date.now() - cachedGiteaContacts.at < GITEA_CACHE_MS
  )
    return cachedGiteaContacts.contacts;

  const { tree } = await giteaGet<{ tree: GiteaTreeEntry[] }>(
    headers,
    '/git/trees/HEAD?recursive=true&per_page=1000',
  );
  const notes = tree
    .filter(entry => entry.type === 'blob' && isNote(entry.path))
    .sort((a, b) => a.path.localeCompare(b.path));

  let contacts: JournalContact[] = [];
  for (const { sha } of notes) {
    if (!parsedBlobs.has(sha)) {
      const { content } = await giteaGet<{ content: string }>(
        headers,
        `/git/blobs/${sha}`,
      );
      parsedBlobs.set(
        sha,
        parseContactTable(Buffer.from(content, 'base64').toString('utf8')),
      );
    }
    const parsed = parsedBlobs.get(sha);
    if (parsed) {
      contacts = parsed;
      break;
    }
  }
  cachedGiteaContacts = { contacts, at: Date.now() };
  return contacts;
};

// Phone numbers from the first `Provider | Number` table in the owner's
// journal, notes in path order. Reads the Gitea journal repo when its
// credentials are set, so a deployed app needs no journal on disk; otherwise,
// or when Gitea fails, `~/journal`. Empty when neither has a table.
export const readJournalContacts = async (): Promise<JournalContact[]> => {
  const headers = getGiteaHeaders();
  if (headers) {
    try {
      return await readGiteaJournalContacts(headers);
    } catch {
      return readLocalJournalContacts();
    }
  }
  return readLocalJournalContacts();
};
