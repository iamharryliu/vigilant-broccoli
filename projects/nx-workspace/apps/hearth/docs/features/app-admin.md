# App Admin

See also: [Role Management](./role-management.md)

- **App administrator** — a user listed in `app_admins`, independent of any home role. Only app admins can open `/admin` or call `/api/admin/*`.
- `app_admins` has RLS enabled with no policies, so only the service-role client reads or writes it. Grant access in SQL: `insert into app_admins (user_id) values ('<auth.users id>')`; the id is shown on `/user-settings`.
- `GET /api/admin/me` — `{ isAdmin, canCreateHome }` for the caller; `canCreateHome` is true for admins and for users with an unused home-creation invite.
- `GET /api/admin/overview` — homes (with member counts incl. the owner) and users; 403 for non-admins (`authorizeAppAdmin` in `libs/app-admin.ts`).
- `/admin` redirects everyone else to `/`; app admins get an Administration sidebar row (`ADMIN_LINK`, shown via `useIsAppAdmin`).
- `/admin` has Homes, Users and Invites tabs (remembered under `admin:active-tab`); the overview payload includes `users` from `auth.admin.listUsers`.
- Only app admins can create homes: the `app admins can create homes` INSERT policy on `homes` requires `is_app_admin()`, and `/homes` hides the create button for everyone else (`useIsAppAdmin`). The topbar home picker only lists `+ Add new home` (and mounts `CreateHomeDialog`) for admins, and Home Settings shows non-admins with no home an empty state (ask an admin or use an invite link) instead of the create form; neither shows creation until `/api/admin/me` confirms. Owners keep read, update and delete.
- **Home-creation invites** — `home_creation_invites` (`email` unique, `invited_by`, `used_at`; RLS with no policies, service role only). `POST /api/admin/invites { email }` upserts the invite (re-inviting clears `used_at`) and emails a sign-in link; `GET` lists invites; `DELETE { inviteId }` revokes an unused one. `has_home_creation_invite()` matches the JWT email to an unused invite, and the `homes` INSERT policy accepts it alongside `is_app_admin()`. The `homes_consume_creation_invite` trigger stamps `used_at` on the first home insert, so each invite creates one home, owned by the invitee (`homes.user_id`). A non-admin invitee with no home gets `CreateHomeDialog` opened automatically from the topbar.
