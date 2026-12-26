# Event Calendar Sync

## Overview

- `pnpm event-calendars:sync` runs `scripts/sync-event-calendars.ts`, which awaits `runSyncAll` from `sync-runner.ts` to sync every calendar that has sources, sequentially, using the same logic as the UI's `startSync`.
- Results are recorded with `recordSyncResult`. The CLI exits non-zero when any calendar fails; a Facebook login redirect stops the run, prints a sign-in message and exits `3`.
- The CLI owns a PID lockfile (`event-calendars-sync.pid`) in `${VB_MANAGER_DATA_DIR:-$HOME/.vb-manager}` and removes it on exit, and refuses to start (exit 1) while the PID in an existing lockfile is alive.

## Source Types

- `facebook_group` / `facebook_page`: driven in Chrome with the copied login profile. The only types that need a Facebook session.
- `ical_feed`: any `.ics` / `webcal:` URL, detected from the URL (the bookmarklet can also save a feed whose URL does not end in `.ics`, marked explicitly). Fetched and parsed in-process (no Chrome), cancelled events skipped, `TZID`/UTC times converted to the calendar zone. Recurrence rules are not expanded: a recurring event yields its first occurrence only.
- `web_page`: any non-Facebook `http(s)` URL; the Source URLs field marks unrecognized URLs this way. The page's linked `.ics` files are fetched first: if any hold exactly one event (per-event files) those alone are the page's events, because a master feed can lag the page; otherwise the largest linked feed is used. With no feed, `ld+json` Event markup is read, then the page text (first 30000 chars) goes to the LLM (GPT-4o mini through vb-express), which can miss or misread events.
- Non-Facebook events get a hashed id and a calendar event id prefixed `ical` (Facebook's is `fbevent`); stale deletion covers both prefixes. They carry explicit `start`/`end` instead of Facebook's display text.

## Run Records

- Every CLI run and UI-started sync writes an `event_calendar_sync_runs` row: `trigger` (`cli`/`ui`), `status` (`running`/`success`/`partial`/`failed`), `results` (`[{calendar_id, ok, message}]`), `current_calendar_id` and an `updated_at` heartbeat bumped every 5 minutes and per calendar.
- A `running` row with no heartbeat for 30 minutes is reported as failed and stale. Each run first deletes rows older than 30 days.
- `GET /api/event-calendars/sync-runs` returns the 10 most recent runs. The Event Calendars page marks the calendar a live run is on as syncing (so CLI runs show too) and refetches every 30 seconds (every 3 seconds while a sync runs). The run history itself is shown on [Background Tasks](./background-tasks.md).
- A calendar with sources gets a Stale badge when `last_synced_at` is missing or older than 36 hours.

## Sharing

- Creating a calendar adds the signed-in user as owner with `sendNotifications: false`, so Google sends no invite email; the owner opens it through the Google Calendar link. The open links of tracked and untracked calendars add `ctz=<browser time zone>` (`UTC` fallback, resolved after mount) so events show in the viewer's zone rather than the calendar's own zone. New calendars are created in UTC (calendars created before this keep `Europe/Stockholm`); the copied link omits `ctz`, so it opens in the calendar's zone. Scraped event times without a zone of their own are still read as `Europe/Stockholm` (`lib/event-scraper/event-time.ts`).
- The Share action in each card's ellipsis menu opens a dialog taking comma-, space- or newline-separated emails and a role (`reader`: See all event details, `writer`: Make changes to events). `POST /api/event-calendars/[id]/share` adds an ACL rule per address with `sendNotifications: true` (Google's accept-invitation email), accepts 1-20 addresses and returns per-address `shared` or error results.

## Autosync and Log

- A zsh hook (`setup/dotfiles/zsh/scripts/event_calendars_autosync.zsh`) starts the CLI in the background on a new interactive shell, once per local day (`event-calendars-sync.stamp`), at most once per hour (`event-calendars-sync.attempt`) and not while a live sync holds the lock.
- When the run fails for any reason but an expired Facebook login (exit `3`), the hook deletes the day stamp so the next new shell retries after the hourly window. A login failure keeps the stamp until tomorrow.
- The CLI appends timestamped start, exit and per-calendar lines (written as each calendar finishes, so a crash keeps the calendars completed before it) to `event-calendars-sync.log` in the same directory, truncating it first when it exceeds 1 MB. The hook redirects the background run's full output there too.

## Date Parsing

- The detail-page date line may omit the weekday and year and end with a timezone abbreviation (`Oct 17 at 10:00 PM – Oct 18 at 11:45 PM CEST`). A missing year resolves to the year that puts the date nearest today.
- A range ending at or before its start time (`9:00 PM - 1:00 AM`) ends the next day. If the detail line is not recognized, the list card's date-only text is used, which becomes an all-day event.

## Stale Event Protection

- Only events that have not ended yet (`timeMin` is now) can be deleted as stale. Facebook drops past events from the scrape, so past events stay on the calendar.
- Stale events are not deleted when the scrape returned zero events or fewer than half of the events already synced to the calendar. The sync message reports the skip instead.
