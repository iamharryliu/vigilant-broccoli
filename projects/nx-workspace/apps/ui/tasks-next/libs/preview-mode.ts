// Fixed into the PR preview build (a static Cloudflare Pages export, see
// scripts/build-preview.mjs), which has no server and only browser storage.
export const IS_PREVIEW = process.env.NEXT_PUBLIC_TASKS_PREVIEW === 'true';
