# Demo Mode

`pnpm serve:demo photography-react` runs the gallery on 14 sample albums with no VB Express, Vault or credentials. It loads `.env.demo`, which sets `VITE_PHOTOGRAPHY_DEMO=true`.

`nx run photography-react:deploy:demo` builds with `--configuration=demo` (Vite `--mode demo`, which loads the same `.env.demo`) and publishes to the `demo-photography-react` Cloudflare Pages project (`demo-photography-react.pages.dev`). The `deploy-demo-apps` workflow runs it when the app is affected after a staging deploy, and `manual-deploy-app` with environment `demo` runs it by hand.

- `IS_DEMO` (`src/lib/photography.demo.ts`) is the only switch. `useAlbums` starts ready with `DEMO_ALBUMS` and never fetches, so no request reaches VB Express; there is no `?mock` query shortcut.
- Albums have fictional titles and Picsum photos (`https://picsum.photos/seed/<album>-<n>/<size>`, a stable random photo per seed, in mixed aspect ratios). Their absolute URLs pass through `photoUrl` unchanged, so routing, the masonry layout and the viewer run the real code.
- `DemoNotice` shows a `Callout` above the page while `IS_DEMO` is set.
- The demo is read-only like the real site; nothing in it needs a demo-unavailable state.
