# Agent Context — local-manager-next

## Table of Contents

- [Nuances](#nuances)
  - [PM2 reload needs `pm2 save` for boot resurrect](#pm2-reload-needs-pm2-save-for-boot-resurrect)
  - [Lib-only class changes ship stale CSS from Next's build cache](#lib-only-class-changes-ship-stale-css-from-nexts-build-cache)
  - [Native server dependencies can fail under PM2's Node](#native-server-dependencies-can-fail-under-pm2s-node)
  - [`src/proxy.ts` must only match disallowed hosts](#srcproxyts-must-only-match-disallowed-hosts)
  - [Server routes using isomorphic-dompurify need it external](#server-routes-using-isomorphic-dompurify-need-it-external)

- Keyboard shortcuts cheatsheet (Settings page, see [docs/features/settings.md](./docs/features/settings.md)): when adding, changing, or removing a global keyboard shortcut in `src/app/(pages)/layout.tsx` (`processKeyboardInput` or `useFocusSearchShortcut`), update `KEYBOARD_SHORTCUTS_MARKDOWN` in `src/app/content/keyboard-shortcuts.md.ts` to match.

## Nuances

### PM2 reload needs `pm2 save` for boot resurrect

Keep `pm2 save` as the final successful step of start/reload: boot restore reads the saved dump, not PM2's current process list. The host also needs `pm2 startup`. The reload wrapper first runs `git pull --ff-only` and aborts if it fails.

### Lib-only class changes ship stale CSS from Next's build cache

Next's webpack cache can miss Tailwind classes added only in workspace libs. `next.config.js` includes lib source paths, mtimes and sizes in `cache.version` to invalidate it on lib changes. If CSS remains stale, remove `dist/apps/ui/local-manager-next/.next/cache` and rebuild; this has also happened to a `hover:` class first added in an app file under `pnpm deploy:local-manager`, so grep the built `static/css/*.css` for a new class before reviewing. The dev server keeps its own cache in `.next/dev/cache`, where even a class first added in an app file can stay missing across `serve`/`serve:demo` restarts; remove that directory and restart.

### Native server dependencies can fail under PM2's Node

PM2 runs the app with `NODE_INTERPRETER` (`/opt/homebrew/bin/node`), which can be a different major than the shell's Node. A native binding such as `better-sqlite3`'s is built for the shell's Node and fails to load under PM2's, and the failure only appears after `pnpm deploy:local-manager`. For SQLite use Node's built-in `node:sqlite` and add it to the app's `SERVER_ONLY_EXTERNALS` in `next.config.js`, since webpack does not know it as a builtin. Check a new native dependency with `/opt/homebrew/bin/node -e "require('<pkg>')"` before using it in a server route.

### `src/proxy.ts` must only match disallowed hosts

The Host allowlist in `src/proxy.ts` is a matcher `missing` condition and the cross-origin `/api` block a `has` condition on `Sec-Fetch-Site`, so the proxy runs only for requests it rejects. Next buffers the body of every request a proxy handles and truncates it at 10MB ("Request body exceeded 10MB"), so a matcher that also caught allowed requests would break large `cms`, `knowledge-base` and `file-convert` uploads. A new way to reach the app (another port or hostname) needs adding to that regex, or every request from it returns 403 `Forbidden`; also add it to `frame-ancestors` in text-tools-ui's `public/_headers`, or the Dev Dashboard Text Tools iframe is refused. So does a page on another origin, including another `*.vigilant-broccoli.internal` host or loopback port, calling the manager's own `/api`: serve it from the manager's origin (a zone or rewrite) instead of widening the `Sec-Fetch-Site` match.

### Server routes using isomorphic-dompurify need it external

`next build` fails collecting page data for a route that imports `isomorphic-dompurify` (e.g. `/api/email-signatures/[id]/select` via `react-lib-email-signature/render`) with `ENOENT … .next/browser/default-stylesheet.css`: bundled jsdom reads that file relative to its own package. `next.config.js` lists `isomorphic-dompurify` in `serverExternalPackages`; keep it there, and add any other jsdom-backed server dependency the same way.
