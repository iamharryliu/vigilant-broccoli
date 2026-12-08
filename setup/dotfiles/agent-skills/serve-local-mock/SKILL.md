---
name: serve-local-mock
description: In vigilant-broccoli, check out a pull request (or keep the current branch) in the main checkout and serve its app in demo mode with mocked backends after freeing the port.
---

Same as `serve-local` (use the current vigilant-broccoli Git root, explicit invocation only, same arguments, checkout and merge rules, port freeing, background start and report), except step 2: run the app's `serve:demo` target (`pnpm nx serve:demo <app>`), which swaps its backends for in-memory fakes. It fetches no Vault secrets, runs no database migrations and never touches a shared database or email service.

If the app has no `serve:demo` target, stop and say so; never fall back to `serve`. In the report, name `serve:demo` as the mode and say that RLS, triggers and outbound email are not exercised, so `serve-local` is the way to test them against staging.
