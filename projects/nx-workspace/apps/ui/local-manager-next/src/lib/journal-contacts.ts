import { readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export type JournalContact = { provider: string; number: string };

const JOURNAL_DIR = join(homedir(), 'journal');
const MARKDOWN_EXTENSION = '.md';
const TABLE_ROW = /^\s*\|(.*)\|\s*$/;
const SEPARATOR_CELL = /^:?-{3,}:?$/;
const HEADER = ['provider', 'number'];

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

// Reads the phone numbers from the first `Provider | Number` table found in
// `~/journal`, files in path order. Empty when the folder or table is missing,
// as on a machine or in CI without the journal.
export const readJournalContacts = async (): Promise<JournalContact[]> => {
  let paths: string[];
  try {
    paths = await readdir(JOURNAL_DIR, { recursive: true });
  } catch {
    return [];
  }
  for (const path of paths.filter(isNote).sort()) {
    const contacts = parseContactTable(
      await readFile(join(JOURNAL_DIR, path), 'utf8'),
    );
    if (contacts) return contacts;
  }
  return [];
};
