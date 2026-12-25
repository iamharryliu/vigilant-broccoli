import {
  API_KEY_HEADER,
  CONTENT_TYPE_HEADER,
  HTTP_METHOD,
} from '@vigilant-broccoli/common-js';
import { getEnvironmentVariable } from '@vigilant-broccoli/common-node';
import { ImageValidationError } from './image-processor';

const BUCKET_API = `${getEnvironmentVariable('VB_EXPRESS_URL')}/api/storage`;
const API_HEADERS = {
  [API_KEY_HEADER]: getEnvironmentVariable('VB_EXPRESS_API_KEY_HEARTH'),
};

// Fly machines may need ~1.5s to wake from suspend, so the vb-express budget is generous.
const BUCKET_API_TIMEOUT_MS = 10_000;
const R2_TRANSFER_TIMEOUT_MS = 20_000;

const PROVIDER = 'cloudflare-r2';
// Dedicated private bucket (never given a public r2.dev hostname), so these
// presigned URLs are the only way to reach an item's photos.
const BUCKET_NAME = 'where-is';
const PRESIGNED_UPLOAD_EXPIRY_SECONDS = 300;
// Longer than docs' download expiry since these render inline as <img> across
// list/detail views that can stay open a while, not just a single download click.
const PRESIGNED_DOWNLOAD_EXPIRY_SECONDS = 3600;

const UPLOAD_URL_PATH = 'upload-url';
const DOWNLOAD_URL_PATH = 'download-url';
const DOWNLOAD_URLS_PATH = 'download-urls';
const DELETE_PATH = 'file';
const JSON_MIME_TYPE = 'application/json';
const THUMBNAIL_KEY_SUFFIX = '.thumb.jpg';
const PROVIDER_PARAM = 'provider';
const BUCKET_NAME_PARAM = 'bucketName';
const FILE_NAME_PARAM = 'fileName';
const EXPIRES_IN_SECONDS_PARAM = 'expiresInSeconds';
const CONTENT_TYPE_PARAM = 'contentType';

const presignedUrl = async (
  path: typeof UPLOAD_URL_PATH | typeof DOWNLOAD_URL_PATH,
  fileName: string,
  expiresInSeconds: number,
  contentType?: string,
): Promise<string> => {
  const params = new URLSearchParams({
    [PROVIDER_PARAM]: PROVIDER,
    [BUCKET_NAME_PARAM]: BUCKET_NAME,
    [FILE_NAME_PARAM]: fileName,
    [EXPIRES_IN_SECONDS_PARAM]: String(expiresInSeconds),
  });
  if (contentType) params.set(CONTENT_TYPE_PARAM, contentType);

  const response = await fetch(`${BUCKET_API}/${path}?${params}`, {
    headers: API_HEADERS,
    signal: AbortSignal.timeout(BUCKET_API_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Bucket service error: ${response.status}`);
  }
  const { url } = (await response.json()) as { url: string };
  return url;
};

export const uploadImage = async (
  key: string,
  buffer: Buffer,
  mimeType: string,
) => {
  const uploadUrl = await presignedUrl(
    UPLOAD_URL_PATH,
    key,
    PRESIGNED_UPLOAD_EXPIRY_SECONDS,
    mimeType,
  );
  const response = await fetch(uploadUrl, {
    method: HTTP_METHOD.PUT,
    body: new Uint8Array(buffer),
    headers: { [CONTENT_TYPE_HEADER]: mimeType },
    signal: AbortSignal.timeout(R2_TRANSFER_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`R2 upload failed: ${response.status}`);
  }
};

export const createImageUploadUrl = (key: string, mimeType: string) =>
  presignedUrl(UPLOAD_URL_PATH, key, PRESIGNED_UPLOAD_EXPIRY_SECONDS, mimeType);

export const readImage = async (
  key: string,
  maxBytes: number,
): Promise<Buffer> => {
  const downloadUrl = await presignedUrl(
    DOWNLOAD_URL_PATH,
    key,
    PRESIGNED_DOWNLOAD_EXPIRY_SECONDS,
  );
  // One signal covers both headers and body so a stalled body read also aborts.
  const signal = AbortSignal.timeout(R2_TRANSFER_TIMEOUT_MS);
  const response = await fetch(downloadUrl, { signal });
  if (!response.ok) {
    throw new Error(`Staged image ${key} not found`);
  }
  // Reject before buffering the body — the staged object may be far larger than maxBytes.
  const contentLength = Number(response.headers.get('content-length') ?? 0);
  if (contentLength > maxBytes) {
    throw new ImageValidationError(
      `Image exceeds maximum size of ${maxBytes / 1024 / 1024}MB.`,
    );
  }
  return Buffer.from(await response.arrayBuffer());
};

export const deleteImage = async (key: string) => {
  const params = new URLSearchParams({
    [PROVIDER_PARAM]: PROVIDER,
    [BUCKET_NAME_PARAM]: BUCKET_NAME,
    [FILE_NAME_PARAM]: key,
  });
  const response = await fetch(`${BUCKET_API}/${DELETE_PATH}?${params}`, {
    method: HTTP_METHOD.DELETE,
    headers: API_HEADERS,
    signal: AbortSignal.timeout(BUCKET_API_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`R2 delete failed: ${response.status}`);
  }
};

export const getImageUrl = (key: string) =>
  presignedUrl(DOWNLOAD_URL_PATH, key, PRESIGNED_DOWNLOAD_EXPIRY_SECONDS);

// One vb-express round trip for a whole list instead of one per image, which
// also keeps a suspended Fly machine from waking once per request in flight.
export const getImageUrls = async (keys: string[]): Promise<string[]> => {
  if (!keys.length) return [];
  const params = new URLSearchParams({
    [PROVIDER_PARAM]: PROVIDER,
    [BUCKET_NAME_PARAM]: BUCKET_NAME,
  });
  const response = await fetch(
    `${BUCKET_API}/${DOWNLOAD_URLS_PATH}?${params}`,
    {
      method: HTTP_METHOD.POST,
      headers: { ...API_HEADERS, [CONTENT_TYPE_HEADER]: JSON_MIME_TYPE },
      body: JSON.stringify({
        fileNames: keys,
        expiresInSeconds: PRESIGNED_DOWNLOAD_EXPIRY_SECONDS,
      }),
      signal: AbortSignal.timeout(BUCKET_API_TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    throw new Error(
      `vb-express ${DOWNLOAD_URLS_PATH} failed: ${response.status}`,
    );
  }
  const { urls } = (await response.json()) as { urls: string[] };
  return urls;
};

export const toThumbnailKey = (key: string) =>
  key.replace(/\.jpg$/, THUMBNAIL_KEY_SUFFIX);
