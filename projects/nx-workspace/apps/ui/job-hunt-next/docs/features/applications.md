# Applications

## Overview

- `/` redirects to the Workflow page. A left sidebar switches `/applications` between the Applications, Career experience, Resume, Runs and Settings sections, kept in the `tab` query param. Applications lists the folders in the Job Applications folder as expandable cards, newest date first and, within a date, most recently created first.
- Open posting is a button in the expanded card's Posting tab (hidden in demo mode). It opens the original page from the `Posting URL:` line the run saves, in a new tab with no opener; a posting saved without a URL has no button
- The sidebar's Search... row, or `/` outside a text field, opens a dialog that fuzzy-searches the pages (Job postings, Applications, Runs, Career experience, Resume, Tasks, Notes, Settings); picking one navigates there. See the sidebar lib's [Search](../../../../../libs/@vigilant-broccoli/sidebar/docs/features/sidebar.md#search)
- The expanded card has no action sidebar; its tabs are Posting, Brief, Resume and Cover letter. The card's ellipsis menu has Mark as applied and Delete, which asks for confirmation and then moves the application folder to `.trash-<epoch ms>-<folder>` (hidden from the list), with an Undo toast in the bottom-left; status changes get one too. Switching tabs eases the card to the new height
- A search box above the list filters cards by title, date or status label as you type; it is hidden until there is at least one application
- Clear all, on the Settings tab (hidden in demo mode), asks for confirmation and then soft-deletes every application folder in one request (`DELETE /api/job-applications?all=true`, which returns the trashed names); an Undo toast restores them, statuses stay until the purge, and loose files in the Job Applications folder stay
- The ellipsis menu sets a status (Applied, Interviewing, Offer, Rejected) or clears it, and the card shows it as a badge. Statuses live in the `job_applications` table of the SQLite file in `STATE_DIR` (shared with run history), keyed by folder name; a folder with no row has no status. Statuses are not in the application folder, so moving or renaming a folder outside the app drops its status. Demo mode shows two cards with a status and hides the menu
- There is no Open in Finder action: the server may run in a container with no access to the user's desktop
- `/applications?expand=latest` expands the newest card; the finished-run toast links to it. The list reads the param only on mount; when a run finishes it re-fetches without changing which cards are expanded
- A missing Job Applications folder lists as empty; the first run creates it

## Application brief

- The Brief tab renders the `-brief-` JSON the skill saves from the posting: summary, role details (level, location, work mode, compensation), responsibilities, required skills, nice to have, stack, gaps against the resume, red flags and questions to ask. Sections the posting does not cover are left out; Gaps always shows, with a no-gaps message when empty
- Applications made before the brief existed fall back to their `-gaps-` text file (the tab says so when neither exists)

## Application resume

- An expanded card's Resume tab shows the application's tailored resume, with a toolbar in the tab row to switch between the rendered resume, Edit JSON and History. History diffs any two saved versions (From and To). Version v0 is the master resume the run started from, so the default diff shows exactly what tailoring changed
- The skill saves the tailored resume as a `.json` twin of the resume PDF. Applications generated before that have none, and their tab says so
- Saving an edit overwrites the twin, rewrites the PDF from it and records a version in `STATE_DIR/application-resume-versions/<hash of the folder name>/`; a failed PDF render still keeps the JSON and the version
- `GET`/`PUT /api/job-applications/resume?path=<folder>` read and save it; `PUT` validates the resume first. The master Resume section keeps its own versions through `GET /api/career/versions`, which also snapshots out-of-band edits

## Application cover letter

- An expanded card's Cover letter tab shows the plain-text letter, with a toolbar in the tab row to copy it and switch between the text, its PDF, Edit and History. History diffs any two saved versions (From and To); unlike the resume there is no v0 base, so versions start at v1
- Saving an edit overwrites the `.txt`, regenerates the PDF with the application's tailored resume title and records a version in `STATE_DIR/application-cover-letter-versions/<hash of the folder name>/`. A failed render (such as a letter over one page) still keeps the text and the version
- `GET`/`PUT /api/job-applications/cover-letter?path=<folder>` read and save it. Applications without a letter file say so in the tab

## New job application

- The Help item at the end of the sidebar opens a dialog explaining the bookmarklet (its link, and so the bookmark you drag to the bar, is named "Job Hunt - Save job posting"), with a Paste manually button that opens the near full-screen form dialog. The bookmarklet opens `/` and opens that form prefilled from the posting's page. A page that frames the app can pass its own URL as `?bookmarklet=`; while framed by that URL's origin (`location.ancestorOrigins`, else the referrer) the bookmarklet opens it instead and posts to its origin, and the page relays the posting into the frame (local-manager-next's [Job Hunt](../../../local-manager-next/docs/features/job-hunt.md)). The accepted URL is kept in `sessionStorage` for the tab, since in-app links drop the param; unframed, the param is ignored
- A captured posting starts the same run from its card's Create application action on [Job postings](./job-postings.md), which marks the posting applied once the run starts; an applied posting without an application folder lists here with a No documents badge and a Generate documents action that starts it too. Both share the dialog's Started or Queued toast (`useStartApplicationRun`)
- `POST /api/job-applications/run` refuses to start until the resume has a name and email (see [Career](./career.md)); beyond the concurrency cap it queues the run (see [Runner](./runner.md))
- The run itself is described in [Runner](./runner.md)

## API

- `GET /api/job-applications?path=` lists a folder, `GET /api/job-applications/file?path=` serves a file; both are confined to the Job Applications folder
- `GET /api/job-applications/status` maps folder names to their status; `PUT /api/job-applications/status?path=<folder>&status=<status|none>` sets or clears one (same direct-child rule as delete). The row of a deleted application stays until the purge removes the trash, so a restore keeps the status; the purge deletes the row
- `DELETE /api/job-applications?path=<folder>` soft-deletes one application folder by renaming it to `.trash-<epoch ms>-<folder>` and returns that name as `trashed`; only a direct child of the Job Applications folder is accepted (400 otherwise, 404 if missing). `PATCH ?path=<trashed>` renames it back (400 if the name is taken). Listing the root removes trash older than 7 days and its status row
