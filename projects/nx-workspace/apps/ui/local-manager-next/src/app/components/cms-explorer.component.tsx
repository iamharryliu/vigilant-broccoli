'use client';

import { FileEntry, HTTP_METHOD } from '@vigilant-broccoli/common-js';
import { FileExplorer } from '@vigilant-broccoli/file-explorer';
import { toast } from '@vigilant-broccoli/react-lib/toaster';
import { authFetch } from '../../../libs/auth';

const FILES_FIELD = 'files';

type CmsExplorerProps = {
  rootLabel: string;
  endpoint: string;
  fileEndpoint: string;
  folderEndpoint: string;
};

const withPath = (endpoint: string, path: string) =>
  `${endpoint}?path=${encodeURIComponent(path)}`;

const assertOk = async (response: Response) => {
  if (!response.ok) throw new Error((await response.json()).error);
};

export const CmsExplorer = ({
  rootLabel,
  endpoint,
  fileEndpoint,
  folderEndpoint,
}: CmsExplorerProps) => {
  const uploadFiles = async (folderPath: string, files: File[]) => {
    const body = new FormData();
    files.forEach(file => body.append(FILES_FIELD, file));
    await assertOk(
      await authFetch(withPath(endpoint, folderPath), {
        method: HTTP_METHOD.POST,
        body,
      }),
    );
    toast.success(`Uploaded ${files.length} file(s)`);
  };

  const deleteFile = async (entry: FileEntry) => {
    await assertOk(
      await authFetch(withPath(endpoint, entry.path), {
        method: HTTP_METHOD.DELETE,
      }),
    );
    toast.success(`Deleted ${entry.name}`);
  };

  const deleteFolder = async (entry: FileEntry) => {
    const response = await authFetch(withPath(folderEndpoint, entry.path), {
      method: HTTP_METHOD.DELETE,
    });
    await assertOk(response);
    const { deleted } = (await response.json()) as { deleted: number };
    toast.success(`Deleted ${entry.name} (${deleted} file(s))`);
  };

  return (
    // Cancels the layout's `main` p-4 so the explorer fills the content area edge to edge.
    <div className="-m-4 h-[calc(100%+2rem)]">
      <FileExplorer
        rootLabel={rootLabel}
        listEndpoint={endpoint}
        fileEndpoint={fileEndpoint}
        fetcher={authFetch}
        onError={toast.error}
        onUpload={uploadFiles}
        onDelete={deleteFile}
        onDeleteFolder={deleteFolder}
      />
    </div>
  );
};
