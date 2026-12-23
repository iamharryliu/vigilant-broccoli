# Feedback Button

`FeedbackButton` is a fixed, icon-only round button (bottom right) that opens a dialog for reporting a bug, a UI problem or an idea to `feedback-service`.

- Props: `serviceUrl` (feedback-service base URL; it posts to `<serviceUrl>/feedback`), `app` (a `FEEDBACK_APP` value the service allowlists), optional `turnstileSiteKey`, `labels` (partial overrides of `FEEDBACK_BUTTON_LABELS`, for translations) and `className` (repositions the trigger).
- The dialog collects the type (`SegmentedControl`) and message, and attaches the page origin and path (never the query string or hash, which can carry tokens), `navigator.userAgent` and the last 20 console errors.
- Console errors come from `useRecentConsoleErrors`, which wraps `console.error` and listens for uncaught errors and unhandled rejections from the button's mount on. Mount the button once per app (in the root layout) so errors from every page are captured and `console.error` is wrapped only once.
- Anti-spam fields ride along: the hidden `HoneypotField`, `renderedAt` (set when the dialog opens) and `submittedAt`, and a Turnstile token when `turnstileSiteKey` is set ([anti-spam.md](../../../fastify/docs/features/anti-spam.md)). Submitting within 3 seconds of opening is rejected by the service.
- States: the submit button spins while sending; success replaces the form with a confirmation and a Close button, and reopening starts a blank form; failure keeps the form and shows a red callout, with a distinct message for 429.
- Consumers: `hearth`, `local-manager-next` and `mobile-manager-next`, each through a small client wrapper that reads `process.env.NEXT_PUBLIC_FEEDBACK_SERVICE_URL` and renders nothing when it is unset (demo builds). `mobile-manager-next` lifts the trigger above its bottom bar with `className`.
