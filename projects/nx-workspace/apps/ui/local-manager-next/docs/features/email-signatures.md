# Email Signatures

Settings → Email Management keeps the signed-in user's signatures in Supabase and pushes the selected one to their Gmail account. The UI is `react-lib-email-signature`'s [`SignatureManager`](../../../../../libs/@vigilant-broccoli/react-lib-email-signature/docs/features/email-signature.md), mounted by `src/app/components/settings/EmailManagement.tsx`. Settings → Profile Settings (`ProfileSettings.tsx`, the lib's `SignatureProfileForm`) holds the contact details that fill the signatures' placeholders.

## Table of Contents

- [Storage](#storage)
- [Routes](#routes)
- [Gmail Push](#gmail-push)
- [Google Scope and Re-consent](#google-scope-and-re-consent)

## Storage

- Table `email_signatures` (`supabase/migrations/20261218000000_create_email_signatures.sql`): `id` uuid, `user_email`, `label`, `template`, `is_selected`, `created_at`, `updated_at`. A partial unique index allows one selected row per user.
- RLS is enabled with no policies; routes read and write through `supabaseAdmin` and always filter by the caller's email from `getRequestUser` (`libs/server-auth.ts`), so rows follow the user across machines.

## Routes

| Route | Behavior |
| --- | --- |
| `DELETE /api/email-signatures/[id]` | Deletes the row (204). Gmail keeps the last pushed signature. |
| `GET /api/email-signature-profile` | `{ profile }`: the saved contact details, or `DEFAULT_SIGNATURE_PROFILE` until the user saves. |
| `GET /api/email-signatures` | `{ signatures: [{ id, label, template, isSelected }] }`, oldest first. |
| `PATCH /api/email-signatures/[id]` | Body `{ label, template }`. When the row is selected, pushes the new template to Gmail first and saves only if that succeeds. Returns `{ signature, pushed }`. |
| `PUT /api/email-signature-profile` | Body: the profile fields. Pushes the selected signature to Gmail first, then upserts the row in `email_signature_profiles`. Returns `{ profile, pushed }`. |
| `POST /api/email-signatures` | Body `{ label, template }`; creates an unselected row (201). |
| `POST /api/email-signatures/[id]/select` | Pushes the row to Gmail, then unselects the user's other rows and marks this one selected in one transaction (`select_email_signature`). |

Missing session: 401. Unknown or non-uuid id: 404.

## Gmail Push

- `pushSignatureToGmail` (`src/app/api/email-signatures/email-signatures.server.ts`) fills `{{name}}` (Google `full_name`, else the email) and the user's saved profile (`findUserProfile`), sanitizes with `renderSignatureHtml` from `@vigilant-broccoli/react-lib-email-signature/render`, then calls `users.settings.sendAs.patch` with `sendAsEmail` = the signed-in email, using the stored Google token from `getGoogleAccessTokenForRequest`.
- Personal `@gmail.com` accounts work; no Workspace domain-wide delegation. The signature goes on the primary send-as address only.
- No stored token or an expired one returns 401; a token without the Gmail scope returns 403. The UI shows a toast and a Reconnect Google callout for both and rolls back the selection or edit. Other Google failures return 502.

## Google Scope and Re-consent

- `libs/auth.ts` requests `https://www.googleapis.com/auth/gmail.settings.basic` with Tasks and Calendar. Users who signed in before it was added must sign in with Google again once (the callout's Reconnect Google, which lands on Home) before selecting works.
- It is a sensitive scope: while the OAuth consent screen is unverified, Google shows an unverified-app warning, and in Testing mode only listed test users can sign in.
- `mobile-manager-next` requests the same scope (with Tasks and Calendar) when signing in with Google, so the token it stores in the shared `google_oauth_tokens` row keeps Gmail access. Users who signed in there before it was added must sign in once more.
- Demo mode needs no stub: the Email Management tab is hidden there (`IS_DEMO`) and the `/api/*` rewrite answers these routes 403 ([demo.md](./demo.md)).
