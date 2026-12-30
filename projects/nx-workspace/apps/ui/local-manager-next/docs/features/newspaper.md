# Newspaper

## Overview

- Route: `/newspaper`; reachable from Home quick links and Search (no right-sidebar entry). Home's tab panel has a Newspaper tab (Newspaper icon) that shows only the subscriptions column, with an outline "Go to Newspaper page" button at the top. mobile-manager-next shows the same subscriptions column in its Newspaper tab and has no standalone page.
- Splits items into two unlabelled scroll columns: the reader's subscriptions on the left (the main place to read updates), everything else on the right, each with its own empty state; each column's items are rows in one grouped card, separated by dividers. A blue badge names what tied an item to the stack.
- Lists items from the last 7 days that pass their section's screen; routine releases and general tech news are dropped.

## Sources, sections and subscriptions

- The `@vigilant-broccoli/newspaper` lib owns sources, parsing, screening and subscriptions, shared with mobile-manager-next; `NewspaperList` in `react-lib-higher-level` renders both layouts (`NEWSPAPER_LAYOUT.SPLIT`, `NEWSPAPER_LAYOUT.SUBSCRIBED`).
- Sources live in `libs/@vigilant-broccoli/newspaper/src/lib/newspaper.sources.ts`, each with a `section`. To add a source of an existing kind, add a row there.
- Each section has a screen in `newspaper.screen.ts` (`SECTION_SCREENS`) that returns why an item made the paper or drops it. A new kind of source (say, a blog) adds a `SECTION` value, and TypeScript then requires its screen.
  - `security`: a CISA KEV listing, a critical GitHub advisory (severity `critical` or CVSS 9+), or a keyword signal (actively exploited, zero-day, RCE, supply-chain compromise, breach, major outage).
  - `status` (provider status pages): incident text mentioning an outage, unavailability or "is down", since status pages carry no impact level.
- Subscriptions (`newspaper.subscriptions.ts`) are what the reader follows: each picks sections (all by default) and an optional item filter, and matching items carry its id in `subscriptions`. `DEFAULT_SUBSCRIPTIONS` holds one, "Our stack". `getNewspaper({ subscriptions })` takes a different list; subscriptions are applied per request, after the cached screening.
- `GET /api/newspaper` (`getNewspaper`) fetches all sources in parallel and caches the screened items in memory for 30 minutes; a failing source is listed under the columns and does not block the rest. Screening is rule-based, so a novel phrasing can be missed.

## Stack matching

- An item affects the stack when its source only covers the stack (status pages, Node.js security releases), when a GitHub advisory's affected npm package is a dependency in the workspace `package.json`, or when its text names infrastructure the repo runs (`STACK_TERMS` in `newspaper.stack.ts`, e.g. GitHub, HashiCorp Vault, Supabase, Cloudflare, k3s, Traefik, Gitea). Add a self-hosted service or provider there.
- Both apps' `/api/newspaper` routes import the workspace manifest at build time and pass it as `manifest`.
- Matching is name-based, not version-based: an advisory for a dependency counts even if the installed version is not affected, and a KEV entry for a stack product counts regardless of version.
