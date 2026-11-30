# Google Tasks

## Overview

- Standalone task list component for quick task management
- Requires Google OAuth session
- API routes resolve the Google access token server-side from the stored refresh token (`libs/google-token.ts` over `@vigilant-broccoli/react-lib-auth/google-token-server`); the client holds no Google token, and a missing or revoked token shows the Reconnect Google card
- The `/api/tasks/**` handlers come from `createGoogleTasksRouteHandlers` in `@vigilant-broccoli/react-lib-tasks/google-tasks-server`, shared with mobile-manager-next; each app only supplies its token resolver in `libs/google-tasks-routes.ts`
- The home page's task card frames tasks-next's `/embed?session=parent` in Database storage, borrowing this app's session through `useEmbedSessionProvider` (`storage={EMBED_STORAGE.DATABASE}`, so its list is separate from Google Tasks; `tasks-embed-card.component.tsx`, `VB_APP_URL.TASKS`, overridden by the build-time `NEXT_PUBLIC_TASKS_URL`); the Kanban page frames its `/embed/board` ([Kanban](./kanban.md)); the chatbot stays native. See [tasks-next Embed](../../../tasks-next/docs/features/embed.md)

## Task Creation

- Single task or multiple via `*item1 > item2 > item3` syntax
- Voice input — records audio, transcribes, then AI parses into a list of tasks

## Task Management

- Mark complete/incomplete, delete, drag-to-reorder
- Real-time sync with Google Tasks API

## Sorting Modes

- **Default** — Google Tasks list order
- **Eisenhower Matrix** — groups by priority quadrant (Q1–Q4)
- **Commit Type** — groups by commit type prefix (`feat:`, `fix:`, etc.)
