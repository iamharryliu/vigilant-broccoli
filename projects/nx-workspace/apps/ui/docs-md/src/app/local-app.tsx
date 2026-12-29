import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeProvider, useDocumentTitle } from '@vigilant-broccoli/react-lib';
import { Toaster } from '@vigilant-broccoli/react-lib/toaster';
import {
  createDocsSnapshotSource,
  createSearchParamUrlSync,
  DocsViewer,
  FILE_PARAM,
  type DocsAi,
  type DocsCrud,
} from '@vigilant-broccoli/docs-explorer';
import { HTTP_HEADERS, HTTP_METHOD } from '@vigilant-broccoli/common-js';

// Only built into the `editable` Vite mode (see main.tsx); the deployed bundles
// never contain it and the Cloudflare sites have no API behind them.
const THEME_STORAGE_KEY = 'docs-md-theme';
const DEFAULT_SITE_NAME = 'Docs (editing)';
const PAGE_TITLE = 'Browse';
const API = {
  CAPABILITIES: '/api/capabilities',
  FILE: '/api/file',
  DELETE: '/api/delete',
  DELETE_DIRECTORY: '/api/delete-directory',
  RENAME: '/api/rename',
  AI: '/api/ai',
  CONVERT: '/api/convert',
} as const;

const urlSync = createSearchParamUrlSync();

// A link to the note on this origin, so it works for whoever can reach the
// container (the manager embeds it at docs.vigilant-broccoli.internal).
const getShareUrl = (path: string) => {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set(FILE_PARAM, path);
  return url.toString();
};

const request = async <T,>(
  url: string,
  method: string = HTTP_METHOD.GET,
  body?: unknown,
): Promise<T> => {
  const res = await fetch(url, {
    method,
    headers: body ? HTTP_HEADERS.CONTENT_TYPE.JSON : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
};

const saveContent = async (path: string, content: string) => {
  await request(API.FILE, HTTP_METHOD.PUT, { path, content });
};

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const crud: DocsCrud = {
  createFile: async path => {
    await request(API.FILE, HTTP_METHOD.POST, { path });
  },
  deleteFiles: async paths => {
    await request(API.DELETE, HTTP_METHOD.POST, { paths });
  },
  renameFile: async (from, to) => {
    await request(API.RENAME, HTTP_METHOD.POST, { from, to });
  },
  deleteDirectory: async path => {
    await request(API.DELETE_DIRECTORY, HTTP_METHOD.POST, { path });
  },
  // CSV and TSV convert on the server without the gateway; other text files
  // need AI, and the server says so when it is off.
  importFile: async (file, targetPath) => {
    const { path } = await request<{ path: string }>(
      API.CONVERT,
      HTTP_METHOD.POST,
      {
        filename: file.name,
        dataBase64: await toBase64(file),
        targetPath,
      },
    );
    return path;
  },
};

const ai: DocsAi = {
  ask: (document, messages) =>
    request(API.AI, HTTP_METHOD.POST, { document, messages }),
};

export function LocalApp() {
  const [siteName, setSiteName] = useState(DEFAULT_SITE_NAME);
  useDocumentTitle(`${PAGE_TITLE} | ${siteName}`);
  const [hasAi, setHasAi] = useState(false);
  // A new source drops the tree, graph and search caches of the old one.
  const [source, setSource] = useState(() => createDocsSnapshotSource());

  useEffect(() => {
    request<{ ai: boolean; siteName: string }>(API.CAPABILITIES)
      .then(capabilities => {
        setHasAi(capabilities.ai);
        setSiteName(capabilities.siteName);
      })
      .catch(() => setHasAi(false));
  }, []);

  const onChange = useCallback(() => setSource(createDocsSnapshotSource()), []);

  const { fetchStructure, fetchContent, fetchGraph, searchDocs } = source;
  const viewer = useMemo(
    () => (
      <DocsViewer
        siteName={siteName}
        getStructure={fetchStructure}
        getContent={fetchContent}
        saveContent={saveContent}
        crud={crud}
        ai={hasAi ? ai : undefined}
        onChange={onChange}
        search={searchDocs}
        getGraph={fetchGraph}
        urlSync={urlSync}
        getShareUrl={getShareUrl}
        enableMultiSelect
        enableChecklist
      />
    ),
    [
      siteName,
      fetchStructure,
      fetchContent,
      fetchGraph,
      searchDocs,
      hasAi,
      onChange,
    ],
  );

  return (
    <ThemeProvider storageKey={THEME_STORAGE_KEY}>
      <div className="h-dvh p-2 sm:p-4 bg-white dark:bg-gray-900">{viewer}</div>
      {/* Shows errors such as a file that could not be moved. */}
      <Toaster />
    </ThemeProvider>
  );
}
