# CMS

## Overview

- `/cms` page (sidebar entry `SIDEBAR_ROUTE.CMS` with a `Cloud` icon, below Chatbot) browses the default Cloudflare R2 bucket in the shared `FileExplorer` ([docs](../../../../../libs/@vigilant-broccoli/file-explorer/docs/features/file-explorer.md)), with upload of files or a whole folder (picked or dropped) into the open folder and delete of the selected files behind one confirmation
- Shift+click and Cmd/Ctrl+click select several items in list or grid view. Right-clicking an item opens Open and Delete (files only), or `Delete N files` for a multi-selection; the explorer calls `deleteFile` once per file, so each deleted file gets its own toast
- Folders are derived from key prefixes, since R2 keys are flat. Right-clicking a folder offers Delete folder, which deletes every key under its prefix (subfolders included) behind one confirmation; the bucket root and `photography/` itself are refused so one click cannot wipe every public album
- The `photography/` folder feeds [photography.harryliu.dev](../../../photography-react/docs/features/photography.md): each subfolder is a public album (`photography/<album>/<image>`), so uploading or deleting images here changes the public site

## Photography

- `/photography` page (sidebar entry `SIDEBAR_ROUTE.PHOTOGRAPHY` with a `Camera` icon, below CMS) is the same `FileExplorer` confined to the `photography/` prefix, so its root lists the albums and paths are relative to it
- Uploads convert `.heic`/`.heif` files to JPEG (same name, `.jpg`) with macOS `sips` before they reach the bucket, since browsers other than Safari cannot render HEIC and the prebuilt `sharp` cannot decode it. A converted file overwrites an existing `.jpg` of the same name in the album
- JPEG, PNG and WebP uploads (and converted HEIC) are then capped at 2000 px on the long edge (`PHOTO_MAX_EDGE_PX`) with `sharp`, which applies the EXIF orientation and drops the metadata; smaller images keep their size. Other files (GIF, video) upload untouched
- `/api/photography`, `/api/photography/file` and `/api/photography/folder` are the `/api/cms*` handlers built by `createCmsHandlers`, `createCmsFileHandlers` and `createCmsFolderHandlers` (`cms.handlers.ts`) with `scope: 'photography'` and, for uploads, `prepareFiles: preparePhotoFiles` (`src/lib/prepare-photo-files.ts`). `/cms` still reaches the same keys unconverted

## API

- `GET /api/cms?path=<folder>` lists the folder's direct children: files from keys directly under `<folder>/`, and one folder per next path segment with its direct child count and latest descendant `updatedAt`
- `POST /api/cms?path=<folder>` uploads the multipart `files` to `<folder>/<name>`
- `DELETE /api/cms?path=<key>` deletes one object
- `DELETE /api/cms/folder?path=<folder>` lists the bucket, deletes every key under `<folder>/` in parallel and returns `{ deleted }`; any failed key fails the request after the rest settle
- `GET /api/cms/file?path=<key>` returns the object's bytes with a Content-Type from its extension so previews render
- Paths with a leading `/`, empty segments or `..` are rejected
- Every route goes through vb-express `/api/storage/*` to bucket-service with `provider=cloudflare-r2` and no `bucketName`, so bucket-service's default `CLOUDFLARE_BUCKET_NAME` applies. local-manager holds no R2 credentials. Uploads use bucket-service's `folder` query param, because it basenames part filenames
