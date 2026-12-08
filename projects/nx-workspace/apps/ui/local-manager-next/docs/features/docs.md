# Docs

## Overview

- `/docs` page (reachable through Home quick links and Search from `SIDEBAR_ROUTE.DOCS`; it has no right-sidebar entry) fills the content area edge to edge with an iframe of the editable [Docs MD](../../../docs-md/docs/features/local-editing.md) at `LOCAL_HOST_URL.DOCS_MD` (`https://docs.vigilant-broccoli.internal`), a Docker container behind the local k3s ingress that writes to this repo's `notes/`
- `LOCAL_HOST_URL.DOCS_MD` also gives the Utility quick link "Docs (Local)", which opens the container directly
- `?file=` and the URL hash carry from `/docs` into the frame, so `/docs?file=hobbies/hobbies.md` opens that note. The frame's `src` is set after mount because the query string is unknown while rendering on the server
- The iframe has `allow="clipboard-write"` so Copy markdown works
- The container allows the manager through `DOCS_MD_FRAME_ANCESTORS` (default `'self' https://manager.vigilant-broccoli.internal` in its compose file); start it with `pnpm docs-md:docker:up`
