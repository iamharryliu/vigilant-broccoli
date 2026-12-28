# Photography

Public album gallery at photography.harryliu.dev. Albums are the subfolders of `photography/` in the default Cloudflare R2 bucket, managed in `local-manager-next`'s `/photography`, which converts HEIC uploads to JPEG ([CMS](../../../local-manager-next/docs/features/cms.md#photography)); the site holds no photos and needs no rebuild when they change.

## Table of Contents

- [Albums](#albums)
- [Public endpoints](#public-endpoints)
- [Viewer](#viewer)
- [Environments](#environments)

## Albums

- Keys must be `photography/<album>/<image>`; anything shallower, deeper or not an image (`avif`, `gif`, `jpeg`, `jpg`, `png`, `webp`) is ignored
- Routing is path-based (`usePathSlug`: `history.pushState` plus `popstate`), relying on Cloudflare Pages serving `index.html` for unknown paths because the project ships no `404.html`; adding one would break deep links. Plain left clicks navigate in-app, while modified clicks open a new tab. Old `#/<slug>` links are rewritten to `/<slug>` on load, and the query string carries across navigation
- The folder name is the album slug and URL path (`/<slug>`); its title is the slug title-cased with `-`/`_` as spaces
- Photos sort by filename with numeric awareness, so `2.jpg` precedes `10.jpg`; the first is the album cover; albums are ordered by their newest upload
- The album list shows covers with the title and, below it, the date of the album's newest upload (`AlbumCaption`, via `MasonryLayout`'s optional `caption`; the date is omitted when the API sends no `updatedAt`). Covers and album photos render in `react-lib-media`'s `MasonryLayout` ([Image Gallery](../../../../../libs/@vigilant-broccoli/react-lib-media/docs/features/image-gallery.md)): staggered columns at natural height, no crop, order running down each column. Album tiles pass both `href` and `onSelect`, so plain clicks navigate in-app; photo tiles pass `onSelect` to open the viewer
- A floating switcher (bottom right, `ViewSwitcher`) toggles between **All photos** (default; every album flattened into one masonry, one carousel across all photos) and **Albums** (covers only). The choice lives in component state and resets on reload
- `pnpm serve:demo photography-react` (and the public `demo-photography-react.pages.dev`) swaps the API for 14 generated albums of Picsum photos; see [Demo Mode](./demo.md)
- Photos render at their stored size with no thumbnails; uploads through `/photography` in local-manager are capped at 2000 px on the long edge

## Public endpoints

`GET /api/public/photography/albums` and `GET /api/public/photography/photos/<album>/<file>` in `apps/api/vb-express` (`src/routes/public-photography.ts`) need no API key and are registered outside every protected scope, like the public event-calendars route. They read through `bucket-service` with `provider=cloudflare-r2`, so neither the site nor VB Express holds R2 credentials.

- `albums` lists the bucket on each request and sends `Cache-Control: public, max-age=60`. The bucket list is unprefixed, so its cost grows with the total object count of the shared bucket
- `photos` serves only `photography/<album>/<image>` keys (two segments, image extension, no `..`), never other bucket content, and sends `Cache-Control: public, max-age=86400`. `api.vigilant-broccoli.app` is proxied by Cloudflare, so repeat views are served from its edge cache; the staging API on `fly.dev` is not
- CORS for the Pages origins is scoped to the `/api/public/` prefix without credentials in `main.ts`; `<img>` loads need none

## Viewer

Clicking a photo opens `ImageCarouselDialog` from `react-lib-media`: full-screen on phones, arrow keys and swipe to move, one indicator dot per photo.

## Environments

`src/environments/environment.ts` points at `staging-vb-express.fly.dev`; `environment.production.ts` (used by `deploy:production` through the `production-env` mode) at `api.vigilant-broccoli.app`. There is no `:preview` trio, because preview origins are not in the public CORS allowlist. The demo build (`deploy:demo`) calls no API.
