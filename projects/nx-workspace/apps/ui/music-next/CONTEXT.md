# Agent Context — music-next

## Table of Contents

- [Nuances](#nuances)
  - [This app is a zone under local-manager-next's origin](#this-app-is-a-zone-under-local-manager-nexts-origin)
  - [Spotify OAuth runs in the top window on the manager's origin](#spotify-oauth-runs-in-the-top-window-on-the-managers-origin)

## Nuances

### This app is a zone under local-manager-next's origin

`basePath` is `/music/app`; `local-manager-next` rewrites that prefix to `127.0.0.1:1340` and iframes it on its `/music` page. Its prefix lives in the manager's `next.config.js` as `MUSIC_PATH` and in that music page; follow the shared [zone rules](../../../CONTEXT.md#zone-apps-depend-on-local-manager-next-for-prefix-sign-in-and-deploy-order) for sign-in, deploy order and the [basePath fetch prefix](../../../CONTEXT.md#client-fetches-in-a-basepath-zone-app-need-the-basepath-prefix). `src/proxy.ts` exempts `/api/spotify/auth/*` from the session check. It runs natively under PM2 because the DJ routes open Rekordbox and write to the host's Google Drive folder.

### Spotify OAuth runs in the top window on the manager's origin

The registered redirect URI is the manager's origin plus `/music/app/api/spotify/auth/callback`. Behind the rewrite `request.nextUrl.origin` is `127.0.0.1:1340`, so `spotifyAppOrigin` in `libs/spotify-token.ts` uses `SPOTIFY_REDIRECT_BASE_URL` (set in `ecosystem.config.js`), else the rewrite's `x-forwarded-host`. Connect navigates `window.top` and the callback redirects to the manager's `/music`, so the error query param is read from `window.top.location`; navigating the frame instead would nest the manager shell inside it. Changing the basePath or origin requires updating the Spotify Developer Dashboard redirect URI.
