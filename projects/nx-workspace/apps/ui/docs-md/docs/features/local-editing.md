# Local editing

The deployed Docs MD sites are read-only snapshots. A separate local container serves the same viewer with create, rename, delete, edit and AI tools that write straight to `notes/`.

## Table of Contents

- [Run it](#run-it)
- [How it differs from the deployed build](#how-it-differs-from-the-deployed-build)
- [API](#api)
- [AI](#ai)
- [Uploading a file](#uploading-a-file)

## Run it

Both targets build the client with `vite build --mode editable` and pull `VB_EXPRESS_API_KEY` from Vault through `fetch-secrets.ts` (keys listed in [`.env.local.example`](../../.env.local.example), `VB_EXPRESS_URL` set to the staging gateway like Hearth's local serve). `--map-required VB_EXPRESS_API_KEY_DOCS_MD:VB_EXPRESS_API_KEY` replaces it with the llm-only Docs MD key; if that key is missing or empty in Vault the serve exits non-zero instead of keeping the admin key.

- `pnpm docs-md:docker:up` starts the `docs-md-local` container on `127.0.0.1:4400` with this repo's `notes/` mounted read-write. The local k3s ingress serves it at `https://docs.vigilant-broccoli.internal` (needs the `hosts` entry and the cluster manifests from `main`), local-manager-next embeds it on its [Docs page](../../../local-manager-next/docs/features/docs.md), and "Docs (Local)" is a Home quick link. `docs-md:docker:down` and `docs-md:docker:logs` stop and tail it.
- `pnpm docs-md:serve-editable` runs the same server on the host at `http://localhost:3000` (`PORT` overrides it), editing `notes/` directly.

Compose and server settings: `DOCS_MD_PORT` (default `4400`), `DOCS_MD_NOTES_DIR`, `DOCS_MD_MODEL` (gateway model, default `gpt-4o-mini`), `DOCS_MD_FRAME_ANCESTORS` (who may embed it, default `'self' https://manager.vigilant-broccoli.internal`) and `DOCS_MD_ALLOWED_HOSTNAMES` (extra Host names, set to the ingress host in compose).

## How it differs from the deployed build

- `main.tsx` loads `local-app.tsx` only when `import.meta.env.MODE === 'editable'`; Vite drops that branch from deploy builds, so they ship no editing UI or API calls.
- The deployed sites have no server behind them. Only [`local/server.mjs`](../../local/server.mjs) accepts writes.
- The server reruns `scripts/build-docs-snapshot.mjs` against the mounted folder after each write, so structure, graph and search come from the same builder as the deployed snapshot. `CONTEXT.md` and `AGENTS.md` stay hidden and cannot be created.

## API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/capabilities` | `{ ai, siteName }`: `ai` is true when `VB_EXPRESS_URL` and `VB_EXPRESS_API_KEY` are set; `siteName` is the `SITE_NAME` env (the journal container sets it) |
| `POST /api/ai` | `{ document, messages }` to `{ reply, updatedDocument }` |
| `POST /api/convert` | `{ filename, dataBase64, targetPath }` to a new note |
| `POST /api/delete` | `{ paths }` |
| `POST /api/delete-directory` | `{ path }`, removes the folder and its notes; 409 if it holds any file that is not a listed note |
| `POST /api/file` | `{ path, content? }`, 409 if it exists |
| `POST /api/rename` | `{ from, to }`, 409 if the target exists |
| `PUT /api/file` | `{ path, content }` |

Requests need `Content-Type: application/json` (a cross-site form post is rejected) and a `localhost`, `127.0.0.1` or `[::1]` Host header (blocks DNS rebinding). Paths must end in `.md` and stay inside the notes folder.

## AI

The AI edit is Hearth's whiteboard assistant: react-lib's `DocumentAssistantDialog` (chat, line diff, Apply/Dismiss) on the client, and the same system prompt, JSON schema and `gpt-4o-mini` call through the vb-express `api/llm` gateway on the server (`VB_EXPRESS_URL` + `VB_EXPRESS_API_KEY`, remapped from the `llm`-scoped `VB_EXPRESS_API_KEY_DOCS_MD`). The dialog's Reduce, Collapse and Create list chips fill the message box.

## Uploading a file

The Create file dialog (sidebar plus button, or New file in the right-click menu) has an optional "Upload a file" picker. Choosing a file names the note after it and creating converts it into the note: CSV and TSV become a Markdown table on the server without a model, and `.txt`, `.html`, `.json` and `.xml` go through the gateway (so they need the AI settings). PDFs are not supported: the gateway accepts text and images only.
