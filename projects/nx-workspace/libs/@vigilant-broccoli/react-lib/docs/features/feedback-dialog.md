# Feedback Dialog

`FeedbackProvider` mounts one dialog for reporting a bug, a UI problem or an idea to `feedback-service`; the app opens it from its own entry point (a sidebar row) through `useOpenFeedback`.

- Props: `serviceUrl` (feedback-service base URL; it posts to `<serviceUrl>/feedback`), `app` (a `FEEDBACK_APP` value the service allowlists), optional `turnstileSiteKey` and `labels` (partial overrides of `FEEDBACK_DIALOG_LABELS`, for translations).
- `useOpenFeedback()` returns a stable function that opens the dialog, or `undefined` when `serviceUrl` is unset (demo builds) or no provider wraps the caller; entry points render nothing then. `FEEDBACK_DIALOG_LABELS.trigger` ("Send feedback") is the default entry point label.
- The dialog collects the type (`SegmentedControl`) and message, and attaches the page origin and path (never the query string or hash, which can carry tokens), `navigator.userAgent` and the last 20 console errors.
- Console errors come from `useRecentConsoleErrors`, which wraps `console.error` and listens for uncaught errors and unhandled rejections from the provider's mount on. Mount the provider once per app (in the root layout, around the shell that holds the sidebar) so errors from every page are captured, `console.error` is wrapped only once and every sidebar instance opens the same dialog.
- Anti-spam fields ride along: the hidden `HoneypotField`, `renderedAt` (set when the dialog opens) and `submittedAt`, and a Turnstile token when `turnstileSiteKey` is set ([anti-spam.md](../../../fastify/docs/features/anti-spam.md)). Submitting within 3 seconds of opening is rejected by the service.
- States: the submit button spins while sending; success replaces the form with a confirmation and a Close button, and reopening starts a blank form; failure keeps the form and shows a red callout, with a distinct message for 429.
- Consumers wrap their shell in a small client `FeedbackProvider` that reads `process.env.NEXT_PUBLIC_FEEDBACK_SERVICE_URL` and add a `MessageSquareWarning` "Send feedback" row to their `@vigilant-broccoli/sidebar` `Sidebar`:

| App | Entry point |
| --- | --- |
| `hearth` | Last nav item in `Sidebar.tsx`, labelled by `NAV.SEND_FEEDBACK` in every locale; Hearth's sidebar only mounts once signed in. |
| `job-hunt-next` | Last nav item in `app-sidebar.component.tsx`, labelled by `NAV.SEND_FEEDBACK`; only the owner's container sets the URL (`scripts/shell/job-hunt-docker-up.sh`), so the public image and demo hide it. |
| `local-manager-next` | Item before Settings in `right-sidebar.component.tsx`, the app's only sidebar. |
| `mobile-manager-next` | Footer row above sign out in `sidebar.tsx`; it closes the mobile drawer before opening the dialog. |

Item rows (`SidebarCTA.onClick`) close the mobile drawer on their own and follow the sidebar's collapsed-label behaviour; the dialog (`z-50`) sits above the drawer (`z-30`) either way.
