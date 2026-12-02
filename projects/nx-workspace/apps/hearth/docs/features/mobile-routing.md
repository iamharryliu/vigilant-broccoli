# Mobile Routing

Desktop-only dashboards render a mobile-specific view in place on mobile (`useIsMobile`, max-width 767px). The URL never changes: redirecting makes iOS wrap the page with an external app navbar and footer.

## Routes

- `/` — one dashboard for both: desktop shows the Whiteboard and Tasks tabs beside the calendar; mobile folds the calendar in as a third tab, with Tasks first and the default (`MOBILE_TABS` in `src/app/page.tsx`, remembered under its own `home:mobile-active-tab` key)
- `/kitchen-planner` — a single sidebar row with no sub-nav. Mobile renders `KitchenPlannerMobileView`: Lists (a list selector with a leading icon per list switching Grocery List and Kitchen Chores, remembered under `kitchen-planner:mobile-active-list`), In Season, Whiteboard (Kitchen Notes), Projects, Calendar and Assistant (Food Assistant) tabs filling the page height so only each list body scrolls, with the label shown only on the selected tab (active tab remembered under `kitchen-planner:mobile-active-tab`); desktop renders the dashboard
- `/activity-planner` — mobile renders the activity list, whiteboard and events as Activities, Whiteboard and Events tabs (same `MobileTabList` as the kitchen planner; active tab remembered under `activity-planner:mobile-active-tab`); desktop keeps the three columns
- `/where-is?item=<id>` — mobile renders the detail body in place; the desktop redirect in `where-is/[id]/page.tsx` to this URL stays

## Architecture

- `src/lib/use-mobile-view.ts` — `useMobileReady()` returns `{ ready, isMobile }`; the page renders the mobile view when `isMobile`
- Render nothing until `ready` (`useIsMobile` starts `false` before mount) so neither view flashes or fetches before the choice is made
- New desktop dashboard with a mobile view: extract the mobile body into its own component and gate the dashboard with `useMobileReady`

## Sidebar

- Sidebar search also lists the Kitchen Planner tabs (Planner, Recipes, Calendar on desktop; Grocery List, Kitchen Chores, In Season, Whiteboard, Projects, Calendar, Assistant on mobile, the first two being lists inside the Lists tab; `src/lib/kitchen-planner-tabs.ts`) and, on mobile only, the Activity Planner tabs (`src/lib/activity-planner-tabs.ts`), linking to `/kitchen-planner?tab=<tab>` and `/activity-planner?tab=<tab>` with the same param handling as below
- Sidebar search also lists the Home tabs as `Home` results (`searchEntries` in `Sidebar.tsx`): Whiteboard and Tasks on desktop, Tasks, Whiteboard and Calendar on mobile (`DESKTOP_HOME_TABS`/`MOBILE_HOME_TABS` in `src/lib/home-tabs.ts`). Each links to `/?tab=<tab>`; the dashboard applies `?tab=` over the remembered tab, then drops the param on the next manual tab change so searching for the same tab again still navigates. The Home Settings tabs (General, Members, Data; `src/lib/home-settings-tabs.ts`) work the same way as `Home Settings` results linking to `/home-settings?tab=<tab>`
