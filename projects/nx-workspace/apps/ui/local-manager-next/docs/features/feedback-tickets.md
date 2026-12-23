# Feedback Tickets

The `/tickets` page (sidebar entry `SIDEBAR_ROUTE.TICKETS` with a `Ticket` icon) lets the signed-in owner triage tickets that visitors file through the FeedbackDialog sidebar row. The service that stores them is described in [feedback-tickets.md](../../../../api/feedback-service/docs/features/feedback-tickets.md).

## Table of Contents

- [Routes](#routes)
- [Page](#page)
- [Untrusted Input](#untrusted-input)

## Routes

| Route | Behavior |
| --- | --- |
| `GET /api/feedback-tickets` | `{ tickets }` newest first, optionally filtered by `app`, `status` and `type` query params. |
| `PATCH /api/feedback-tickets/[id]` | Body `{ status }` (`open`, `triaged` or `closed`, else 400). Returns `{ ticket }`; unknown or non-uuid id: 404. |

- Both read and write through `supabaseAdmin` behind the same signed-in check as the [email signature routes](./email-signatures.md#storage) (`getUserEmail` in `libs/server-auth.ts`; missing session: 401). The table keeps RLS on with no policies, so the browser key can never read it.
- Any signed-in user can triage, matching the single-owner deployment; tickets have no per-user column.

## Page

- Select filters for app, status and type (values from `FEEDBACK_APP`, `FEEDBACK_STATUS` and `FEEDBACK_TYPE` in `@vigilant-broccoli/common-js`) refetch the list; there is no text search.
- Each card shows type and app badges, created time, message, page url, user agent and a status `Select`. `status` is free text in the table, so an unknown value is shown as-is and added to that row's options.
- Changing the status updates the card at once and rolls back with an error toast when the request fails.
- Console errors sit in a collapsed "Show console errors (n)" section.
- The page is not part of the demo: the demo API answers 403 for it.

## Untrusted Input

- Message, url, user agent and console errors come from anonymous visitors. They render only as React text nodes with `whitespace-pre-wrap`; never `dangerouslySetInnerHTML`, Markdown or HTML rendering, and the url is not a link.
