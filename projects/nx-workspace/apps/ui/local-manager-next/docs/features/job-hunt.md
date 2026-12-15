# Job Hunt

## Overview

- `/job-hunt` page (reachable through Home quick links and Search from `SIDEBAR_ROUTE.JOB_HUNT`; it has no right-sidebar entry) fills the content area edge to edge (no card or border) with an iframe of [job-hunt-next](../../../job-hunt-next/README.md) at `LOCAL_HOST_URL.JOB_HUNT` (`https://job-hunt.vigilant-broccoli.internal`), the app's Docker container behind the local k3s ingress
- The iframe has `allow="clipboard-write"` so the embedded app's Copy buttons work
- The embedded app must allow the manager in its `JOB_HUNT_FRAME_ANCESTORS`; `pnpm job-hunt:docker:up` sets it
- Bookmarklet relay: the iframe `src` passes `?bookmarklet=https://manager.vigilant-broccoli.internal/job-hunt`, so the bookmarklet installed from the embedded app's Help dialog opens this page. The page forwards each `job-application-bookmarklet` message from the posting tab into the frame and the frame's `job-application-ack` back to that tab. Both apps take the message names, query param and message guard from `JOB_APPLICATION_BOOKMARKLET` in `@vigilant-broccoli/job-application-bookmarklet`
- The page also reads `?path=` (the `JOB_APPLICATION_BOOKMARKLET.PATH_PARAM`), such as `/job-postings` from the [Job postings](../../../job-hunt-next/docs/features/job-postings.md) bookmarklet, and opens the frame at that path of the app; only a path starting with a single `/` is accepted, never another site. Bookmarklets installed before the rename pass `/matches`, which the app redirects to `/job-postings`. The frame's `src` is set after mount because the query string is unknown while rendering on the server
- A bookmarklet installed from the standalone app keeps opening `https://job-hunt.vigilant-broccoli.internal`; reinstall it from Help inside this page. Each click opens a new manager tab, and a logged-out manager drops the posting after the bookmarklet's 15 seconds of retries
