import { NextRequest, NextResponse } from 'next/server';
import {
  CONTENT_TYPE_HEADER,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { contentTypeForPath } from '../../../lib/file-content-type';
import {
  FILES_FIELD,
  PATH_PARAM,
  deleteCmsFile,
  deleteCmsFolder,
  isDeletableCmsFolder,
  isValidCmsPath,
  listCmsEntries,
  readCmsFile,
  scopedKey,
  uploadCmsFiles,
} from './cms.server';

const ERROR_INVALID_PATH = 'Invalid path';
const ERROR_NO_FILES = 'No valid files provided';

export type CmsHandlerOptions = {
  // Key prefix the routes are confined to; '' is the whole bucket.
  scope?: string;
  // Runs on uploaded files before they reach the bucket, e.g. to convert them.
  prepareFiles?: (files: File[]) => Promise<File[]>;
};

const invalidPath = () =>
  NextResponse.json(
    { error: ERROR_INVALID_PATH },
    { status: HTTP_STATUS_CODES.BAD_REQUEST },
  );

const failure = (error: unknown, fallback: string) => {
  console.error(`[cms] ${fallback}`, error);
  return NextResponse.json(
    { error: error instanceof Error ? error.message : fallback },
    { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
  );
};

const readPath = (req: NextRequest) =>
  req.nextUrl.searchParams.get(PATH_PARAM) ?? '';

export const createCmsHandlers = ({
  scope = '',
  prepareFiles,
}: CmsHandlerOptions = {}) => ({
  GET: async (req: NextRequest) => {
    const path = readPath(req);
    if (!isValidCmsPath(path)) return invalidPath();
    try {
      return NextResponse.json({ entries: await listCmsEntries(path, scope) });
    } catch (error) {
      return failure(error, 'Failed to list bucket');
    }
  },

  // `?path=` is the destination folder; each file lands at `<path>/<name>`.
  POST: async (req: NextRequest) => {
    const path = readPath(req);
    if (!isValidCmsPath(path)) return invalidPath();
    const entries = await req
      .formData()
      .then(form => form.getAll(FILES_FIELD))
      .catch((): FormDataEntryValue[] => []);
    const files = entries.filter(
      (entry): entry is File => entry instanceof File,
    );
    if (files.length === 0 || files.length !== entries.length) {
      return NextResponse.json(
        { error: ERROR_NO_FILES },
        { status: HTTP_STATUS_CODES.BAD_REQUEST },
      );
    }
    try {
      return NextResponse.json(
        await uploadCmsFiles(
          scopedKey(scope, path),
          prepareFiles ? await prepareFiles(files) : files,
        ),
      );
    } catch (error) {
      return failure(error, 'Failed to upload files');
    }
  },

  // `?path=` is the full object key of the file to delete.
  DELETE: async (req: NextRequest) => {
    const path = readPath(req);
    if (!path || !isValidCmsPath(path)) return invalidPath();
    try {
      await deleteCmsFile(scopedKey(scope, path));
      return NextResponse.json({ success: true });
    } catch (error) {
      return failure(error, 'Failed to delete file');
    }
  },
});

export const createCmsFileHandlers = ({
  scope = '',
}: CmsHandlerOptions = {}) => ({
  GET: async (req: NextRequest) => {
    const key = readPath(req);
    if (!key || !isValidCmsPath(key)) return invalidPath();
    try {
      return new NextResponse(await readCmsFile(scopedKey(scope, key)), {
        headers: { [CONTENT_TYPE_HEADER]: contentTypeForPath(key) },
      });
    } catch (error) {
      return failure(error, 'Failed to read file');
    }
  },
});

export const createCmsFolderHandlers = ({
  scope = '',
}: CmsHandlerOptions = {}) => ({
  DELETE: async (req: NextRequest) => {
    const folder = scopedKey(scope, readPath(req));
    if (!isDeletableCmsFolder(folder)) {
      return NextResponse.json(
        { error: 'Invalid or protected folder' },
        { status: HTTP_STATUS_CODES.BAD_REQUEST },
      );
    }
    try {
      return NextResponse.json({ deleted: await deleteCmsFolder(folder) });
    } catch (error) {
      return failure(error, 'Failed to delete folder');
    }
  },
});
