# Homes

## Overview

Homes are shared spaces owned by one user. Members can be invited and assigned roles.

## Data

- `homes`: `id`, `name`, `description`, `user_id` (owner)
- `home_members`: `id`, `home_id`, `user_id`, `email`, `status` (`pending` | `accepted`), `origin` (`invited` | `requested`), `role` (`HOME_MEMBER` | `HOME_ADMIN`), `invited_by`, `invited_by_email`
- `home_invite_links`: `id`, `home_id`, `token_hash` (SHA-256 of the token; the raw token is never stored), `role` (always `HOME_MEMBER`), `created_by`, `expires_at` (owner picks 1, 7 or 30 days; default 7), `max_uses` (owner picks 1 to 100; default 10), `use_count`, `requires_approval` (default false), `revoked_at`, `created_at`. Not in Export Data: it holds access secrets, not user content.

## Routes

- `/home` — primary nav entry; create form if no home, detail view if owned or accepted member home exists
- `/homes` — list owned homes + member homes
- `/homes/[id]` — home detail (shared `HomeDetailView` component)
- `GET /api/homes/[id]/members` — owner entry plus `home_members` rows, each with `user_id` and `display_name` (auth `user_metadata`, read with the admin client; null for pending invites); owner or accepted members only
- `GET|POST|DELETE /api/homes/[id]/invite-links` — owner or `HOME_ADMIN` only: list active links (no tokens), create one from optional `{ expiresInDays, maxUses, requiresApproval }` (invalid values return 400; returns the full `/join/<token>` URL once), revoke one (`{ linkId }` sets `revoked_at`)
- `POST|DELETE /api/homes/[id]/join-requests` — owner or `HOME_ADMIN` only: approve (`{ memberId }` sets `accepted`) or reject (deletes the row) a pending request; rows that are not pending join requests return 404
- `/join/[token]` — signed-in preview of the home and inviter with a Join button; signed-out visitors go to `/login?next=/join/<token>`
- `GET /api/join/[token]` — preview; read-only so link unfurlers cannot join. `POST /api/join/[token]` — redeems the link for the signed-in user

## Roles

See [Role Management](./role-management.md) for role definitions and permissions.

## RLS

- Owners: full CRUD via `auth.uid() = user_id`
- Accepted members: select only via `is_home_member()` security definer
- `home_members` policies use `is_home_owner()` / `is_home_member()` security definer functions to avoid recursive RLS
- `home_invite_links`: select, insert (with `created_by = auth.uid()`) and update for `is_home_owner()` or `is_home_admin()`; no delete policy, so revoked rows remain until the home is deleted
- Self-accepting is limited to `origin = 'invited'` rows (the invitee update policy, the `protect_home_member_invite_columns` trigger which also pins `origin`, and `accept_home_member_invites`), so a requester can never approve themselves

## Invite flow

1. Owner/admin invites by email → `POST /api/homes/[id]/members` checks the address against `EMAIL_PATTERN` (`src/lib/email.ts`, 400), refuses an already accepted member (409), upserts the `home_members` row and emails the invitee. It returns `{ member, emailSent }`: the list shows the real row, and a failed email is reported as a notice instead of failing the invite, since the row already exists. Re-inviting a pending address reuses its row.
2. Invitee sees pending invites in the topbar bell → clicks Accept
3. Accept calls `POST /api/auth/accept-invites` → sets `user_id` + `status = accepted` (404 when no pending invite matched), then the topbar refreshes the home list and switches to the joined home
4. Role changes and removals (`PATCH`/`DELETE /members`) return 404 when RLS matched no row; the client rolls back and shows an error notice under the list

## Invite link flow

1. Owner/admin picks expiry, max uses and whether approval is required, then clicks Copy invite link → a 256-bit `base64url` token is generated, its hash stored, and the URL copied
2. Invitee opens `/join/<token>`, signs in if needed, and confirms (the button reads Request to join when approval is required)
3. The admin client calls `redeem_home_invite_link(token_hash, user_id)` (service role only). Under a row lock it returns `already_member` for the owner or an accepted member without using a slot, and `requested` for a user whose join request is still pending, also without a slot; otherwise it increments `use_count` only while the link is unrevoked, unexpired and under `max_uses`. Without approval it upserts the `home_members` row as accepted `HOME_MEMBER` with the user's auth email and `invited_by` the link creator; a pending email invite for the same address becomes that row. With approval it inserts a `pending` row with `origin = 'requested'` instead, unless an owner/admin already invited that email, which is accepted directly.
4. Revoked, expired, exhausted and unknown links return their status and the join page shows the matching message
5. A request uses a slot, so `max_uses` also caps how many requests a link collects; a rejected requester who tries again uses another slot
6. No rate limiting: the app has no existing pattern, and the token space makes guessing impractical

## Join request approval

1. The owner or an admin sees the request in `MemberList` with a `requested` badge and Approve and Reject buttons
2. Approve (`POST /api/homes/[id]/join-requests`) sets `status = accepted` and keeps the `HOME_MEMBER` role; Reject deletes the row
3. `GET /api/auth/accept-invites` and its `POST` only handle `origin = 'invited'` rows, so a requester never sees their own request as an invite to accept
4. An email invite to an address with a pending request switches the row to `origin = 'invited'`

## Shared components

- `HomeDetailView` — fetches home + members, handles save/invite/delete/role
- `HomeForm` — name/description fields + save button
- `HomeCreateForm` — wraps `HomeForm` for create flow
- `MemberList` — member CRUD with inline role dropdown, plus Approve and Reject for pending join requests
- `InviteLinkControls` — owner/admin expiry, max-uses and approval options, create-and-copy, and the active link list with revoke
