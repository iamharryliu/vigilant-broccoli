# Repo Timeline

`/repo-timeline` — `RepoTimelinePage.tsx`, chart math in `consts/repoTimeline.ts`.

## Overview

- Two views: Graph (bar chart) and Timeline (scrollable list), toggled via `TIMELINE_VIEW`
- Metric selector (Lines/Commits/PRs) shared by both views
- View and metric selectors sit side by side on the first row, each option with an icon; below `sm` only the selected option keeps its label (`expandSelectedLabel`). The first row has a fixed minimum height and holds the granularity selector (timeline) at its right, so switching views does not shift the content below
- The range selector (graph) sits centered under the chart; every chip selector (`ChipSelector`) leads with an icon
- View, range, granularity, metric, and mode live in the query string (`/repo-timeline?view=graph&range=ALL&metric=commits&mode=period`) so views are linkable; `useTimelineParams` resolves URL, then `sessionStorage` (last choice for the tab), then defaults, and mirrors the result into the URL with `replace`

## Graph View

- Value selector (Cumulative / Per day) overlays the chart's top-right corner as an icon-only compact chip selector and switches bars between running totals and per-day values (`getBucketValue`); per-day lines is churn (added + deleted) and per-day bars are zero-based
- The chart is keyboard focusable: Left/Right/Home/End move the active bar; the tooltip shows added/deleted lines for the Lines metric
- Range selector (`1W`/`1M`/`3M`/`6M`/`YTD`/`1Y`/`2Y`/`ALL`) replaces day/month/year granularity — graph is always day-bucketed; defaults to `ALL`
- Shows only the selected range's exact bucket count — no horizontal scroll-back
- `getGraphWindowSize` turns a range into a bucket count; `YTD` is calendar-relative (days since Jan 1)
- Y-axis scales to the visible window's `[min, max]` rather than always starting at 0, since cumulative metrics (running totals) cluster near their max once zoomed into a short range
- Bars are sized as a percentage (`w-4/5`) of their flex slot, not a fixed-pixel gap — a fixed gap multiplied by hundreds of buckets (2Y/ALL) can exceed the chart width and collapse every bar to 0px
- Hover shows a crosshair line + floating date/value label at the top; resets to the latest bucket on mouse leave
- X-axis label density is range-dependent: every day for `1W`, every 5th day for `1M`, month name for `3M`–`1Y`, year-only for `2Y`/`ALL`
- Each axis label also carries a `showOnMobile` flag — a sparser subset always renders, the rest only from the `sm:` breakpoint up

## Timeline View

- Granularity selector (Day/Month/Year) controls bucket size; no range selector here
- Entries list only periods with commits, newest first
- Line-change summary colors `+added` green and `−deleted` red (`ScrollTimelineEntry.sublabel` is a `ReactNode` to allow this)
- The list's `ThemeScope` follows the page appearance (`useAppearance` from `src/app/theme.tsx`, which the `d` toggle and saved `pages-index-theme` override drive) rather than `prefers-color-scheme` alone, and maps its scope tokens to the page's `--pages-*` palette

## Gotchas

- `ScrollTimeline.tsx`'s active-row detection pins row 0 when `scrollTop <= 0` — on a tall container the fixed activation line can sit below row 0's midpoint, so nearest-line matching alone would never select it
