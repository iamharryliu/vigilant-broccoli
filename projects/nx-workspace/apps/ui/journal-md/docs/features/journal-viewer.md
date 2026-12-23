# Journal viewer

`journal.harryliu.dev` is a read-only `DocsViewer` over the private Gitea `iamharryliu/journal` repo. It is a static site on `seafile-vm`, behind its own Cloudflare Access application (owner email only).

## Table of Contents

- [How content reaches the page](#how-content-reaches-the-page)
- [Deploying](#deploying)
- [Local editing](#local-editing)

## How content reaches the page

- The bundle holds no journal content: `app.tsx` reads `/snapshot/` (`structure.json`, `graph.json`, `search-index.json`, `notes/**`) through `createDocsSnapshotSource`.
- `journal-sync.timer` on the VM runs every 15 minutes: it fetches the repo with a read-only deploy key, runs `build-docs-snapshot.mjs` in a `node` container into `site/.snapshot-next`, then swaps that into `site/snapshot`.
- Caddy serves `/mnt/seafile-data/journal/site` for the journal host. The directory is on the data volume, so replacing the VM keeps the bundle and the last snapshot.

## Deploying

- `pnpm journal:deploy` builds the bundle, ships it and the snapshot script to the VM and runs a sync. Re-run it only when the app or the snapshot script changes; journal edits arrive through the timer, or `pnpm journal:sync` on demand.
- The first sync fails until the public key from `pnpm journal:deploy-key` is added as a read-only deploy key on the Gitea repo.
- The app has no Pages project, so `deploy.yml` never ships it.

## Local editing

The deployed viewer never writes. `pnpm journal:docker:up` runs [Docs MD's editable server and client](../../../docs-md/docs/features/local-editing.md) as `journal-md-local` on `127.0.0.1:4401` over `~/journal` (`JOURNAL_DIR` overrides), mounted read-write and served by the local k3s ingress at `https://journal.vigilant-broccoli.internal` (needs the `hosts` entry and the cluster manifests). Edits change the clone's working tree only; commit and push them to Gitea and the VM's sync timer picks them up. `journal:docker:down` and `journal:docker:logs` stop and tail it.
