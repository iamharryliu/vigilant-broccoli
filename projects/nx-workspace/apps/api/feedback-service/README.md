# Feedback Service

Public intake for bug, UI and idea tickets sent from the in-app feedback dialog.

## Table of Contents

- [Stack](#stack)
- [Environment](#environment)

## Stack

- Language - TypeScript
- Framework - Fastify
- Build Tool - esbuild
- External libs
  - `@supabase/supabase-js`
- Internal libs
  - `common-js`
  - `common-node`
  - `fastify`
  - `infrastructure`
- Cloud services
  - Cloudflare Turnstile (optional)
  - Supabase

## Environment

- [.env.example](./.env.example)
