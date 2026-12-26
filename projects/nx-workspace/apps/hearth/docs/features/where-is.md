# Storage Manager

Shown in the UI as "Storage Manager" (the page and API route are `/storage-manager`; tables, the R2 bucket and files keep the `where-is` name). Household storage inventory — record storage units by hand or from photos, AI suggests item tags, search by item.

The UI's names differ from the code's: a **storage unit** is an item (`where_is_items`, the `item` in routes and types) and a **storage area** is a room (`where_is_rooms`, `room`/`roomId` in routes, types and the `TABS.ROOMS` i18n key). The sections below use the UI names except where they quote identifiers.

## Stack

- Supabase — `where_is_rooms`, `where_is_items` + `where_is_images` tables
- Cloudflare R2 (`where-is` bucket) — image storage
- OpenAI GPT-4o — image analysis

## Data Model

- `where_is_rooms` — `id`, `user_id`, `home_id`, `name` (unique per home, case-insensitive)
- `where_is_items` — `id`, `user_id`, `home_id`, `room_id` (nullable; `on delete set null`, so deleting a storage area leaves its storage units unassigned), `title`, `description`, `tags[]`
- `where_is_notes` — `id`, `item_id` (cascade), `home_id`, `user_id`, `text`, `category` (nullable: `low_supply` or `checked_out`), `created_at`
- `where_is_images` — `id`, `item_id`, `r2_key`, `thumbnail_r2_key` (nullable; null for photos saved before thumbnails), `mime_type`, `sort_order`

## Features

- Tied to a home — dropdown selector always shown, home persisted in `?home=` query param, defaults to first home, redirects to `/homes` if none
- Shared with accepted home members — full CRUD access
- Only a title is required; photos are optional, up to 10 per item (max 10MB each, max 50MB total)
- Create: Submit and Suggest tags are separate form actions; the header X closes the dialog without saving
- Update: the header X, Escape and overlay clicks save pending edits first through the dialog's close guard, with no Done button
- Storage areas group storage units: the page's Storage Areas tab (beside Storage Units) is a `CRUDItemList` with a name search in place of its title: a small outlined `+ Area` button sits right of the search and the row menu renames (dialog) or deletes it (delete confirms that its storage units become unassigned); no nesting, photos or ordering
- One Storage Units list holds every storage unit, each with its storage area in a badge beside the title; the search box (in place of the list title, with a small outlined `+ Unit` button to its right) also matches storage area names, so there is no separate storage area filter
- The form's Storage area select offers No storage area, each storage area and "+ Add new storage area…", which swaps it for an inline name input that creates the storage area immediately and selects it (a name matching an existing storage area, case-insensitively, selects that one instead); the detail view (mobile page and desktop panel) shows the storage area
- While an update form is open its row stays in the filtered list, so a storage area change does not unmount the dialog; it drops out once the form closes
- Update autosaves with no Save button: title and description after an 800ms pause, storage area, tags and photo changes immediately; saves are serialized, photo controls lock while one runs, a pending edit is flushed when the dialog closes, closing waits for the save and the dialog stays open if it fails, and leaving the page with unsaved changes prompts the browser's warning
- Update photos reorder by drag and drop (mouse, long-press on touch, keyboard); the order persists to `where_is_images.sort_order`
- Sidebar search finds storage units (opens the detail), storage areas (opens the Storage Areas tab) and the page's tabs, including Settings; `?tab=` selects a tab over the remembered one and is dropped on the next manual tab change
- Share is an ellipsis option on each storage unit row and in the detail view's menu (which replaced the separate QR button). It opens one dialog (no tabs): the QR code card (`WhereIsLabel`, drawn in the browser with `qrcode`, so it appears with no request) whose save image, copy image, copy link, share (only where `navigator.share` exists) and print icons are each explained in a list under the code; printing shows a dashed-outline label (QR code with the storage unit name under it, same 42mm code and type as one cell of Print all) without the dialog heading or explanations
- Add note is an ellipsis option on each storage unit row and in the detail view's menu. It opens a dialog with a note and an optional category (Low supply, Checked out), e.g. "Took the camping light" as Checked out or "Poo bags" as Low supply. A unit can hold several notes; each shows as an outlined badge with the note's text (truncated) and a colour dot for its category (orange Low supply, blue Checked out, gray no category) beside the storage area badge on the row and in the detail view. Clicking a badge opens a dialog with the note, its date and a Remove button, so there is no notes list under the tags. Notes are exported and imported with their unit
- Removing a photo asks for confirmation first
- Image processing — resize to 1920px max, convert to JPEG, strip EXIF
- Each saved photo also gets a 256px list thumbnail (media-service `/api/where-is/thumbnail`, stored at `<key>.thumb.jpg`), on save and on import; generating it is best effort and never fails the save or import
- The list shows one photo per item: the first photo's thumbnail, or the full image when it has none. While the list loads, placeholder rows show
- Image links are presigned in one batch per request (`POST /api/storage/download-urls` on vb-express, which bucket-service signs locally): the list signs only each item's cover, and `?id=` signs the item's full-size photos too. An edit opened from the list fetches its item once for those full-size links
- AI suggests tags from images on demand via a Suggest tags badge at the end of the tag list (create analyzes the new photos, update re-analyzes stored plus new ones); suggestions not already on the item appear as a checklist with Select all / Clear all, and only confirmed tags are added; it never touches the user-entered description
- Fuzzy search across title, description, tags and storage area name
- Tags display alphabetically and animate when added or removed in the form
- Delete removes DB rows + R2 objects, thumbnails included
- Export all storage units to JSON (includes base64 images, the home's storage area names and each unit's storage area)
- Import from export JSON into any home; storage areas match the target home's by name case-insensitively, missing ones are created, and exports from before storage areas existed import unassigned

## Save Path Timeouts and Errors

- Client uploads images to R2 staging via presigned URLs, then `POST`/`PATCH /api/storage-manager` reads each staged object, processes it, deletes the staged object (best effort) and uploads the final image (`read`, `process`, `delete-staged`, `upload-final`)
- Every fetch in `api/storage-manager/r2.ts` has an `AbortSignal.timeout`: 10s for vb-express presign and delete calls, 20s for R2 transfers (the read signal also covers the body)
- `processImage` is raced against a 20s timeout in `route.ts`; the race stops the wait, not the underlying work
- A failed or timed-out step returns JSON `{ error, step }` with 504 (timeout) or 500; `ImageValidationError` stays 400
- `POST` deletes the just-inserted `where_is_items` row (images cascade) when a final upload or image insert fails, so a retry does not duplicate it; `PATCH` applies title and tags first but still returns the error
- Each step logs `step`, R2 key and duration (`console.info` on success, `console.error` on failure or timeout) to Vercel runtime logs; presigned URLs, tokens and image data are never logged
- The client checks `.ok` on upload-url, R2 PUTs, save and refetch; the form shows the error and stays open with previews intact

## RLS

- Owner: full CRUD via `auth.uid() = user_id`
- Accepted home members: full CRUD via `is_home_member()` + `is_home_owner()` security definer functions
- `where_is_rooms` and `where_is_items` share these two policies

## Routes

- `GET /api/storage-manager?homeId=` — list items for a home, each with `roomId`, `thumbnailUrl` and an empty `imageUrls`
- `GET /api/storage-manager?id=` — one item with its full-size `imageUrls` and `thumbnailUrl`
- `POST /api/storage-manager/upload-url` — mint presigned staging upload URLs for the browser
- `POST /api/storage-manager` — create item (optional `roomId`) + upload images; returns the new `id`
- `PATCH /api/storage-manager` — update title, description, tags and `roomId` (`null` clears it, omitted leaves it); delete `removedImageKeys`, rewrite photo order from `imageKeyOrder` (scoped to the item), append `newImages`
- `DELETE /api/storage-manager` — delete item + R2 images
- `POST /api/storage-manager/notes` — add a note (`itemId`, `homeId`, `userId`, `text`, optional `category`); an unknown category returns 400
- `DELETE /api/storage-manager/notes` — delete a note (`id`)
- `POST /api/storage-manager/analyze` — AI tag suggestions from images
- `POST /api/storage-manager/reanalyze` — AI tag suggestions from an item's stored images plus any newly added ones
- `GET /api/storage-manager/rooms?homeId=` — list a home's storage areas by name
- `POST /api/storage-manager/rooms` — create a storage area (`name`, `homeId`, `userId`); a duplicate name returns 409
- `PATCH /api/storage-manager/rooms` — rename a storage area (`id`, `name`); a duplicate name returns 409
- `DELETE /api/storage-manager/rooms` — delete a storage area (`id`); its storage units become unassigned
- `GET /api/storage-manager/export?homeId=` — export storage areas, storage units + images as JSON (base64-embedded)
- `POST /api/storage-manager/import` — import storage areas, storage units + images from export JSON, creating a list thumbnail per image

## Env Vars

```
CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_R2_ACCESS_KEY_ID
CLOUDFLARE_R2_SECRET_ACCESS_KEY
OPENAI_API_KEY
```
