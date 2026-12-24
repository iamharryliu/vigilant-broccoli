# Mobile Routing

Desktop-only dashboards render a mobile-specific view in place on mobile (`useIsMobile`, max-width 767px). The URL never changes: redirecting makes iOS wrap the page with an external app navbar and footer.

## Routes

- `/` — one dashboard for both: desktop shows the Tasks and Calendar tabs beside the whiteboard; mobile folds the whiteboard in as a tab (Tasks, Whiteboard, Calendar), with Tasks the default and its list selector (`KitchenListsCard`) opening on Home Tasks beside Kitchen Tasks and Grocery List (remembered under `home:active-list`) (`MOBILE_HOME_TABS` in `src/lib/home-tabs.ts`, remembered under its own `home:mobile-active-tab` key)
- `/kitchen-planner` — a single sidebar row with no sub-nav. Mobile renders `KitchenPlannerMobileView`: Tasks (the same list selector as Home, with a leading icon per list switching Home Tasks, Kitchen Tasks and Grocery List, defaulting to Grocery List and remembered under `kitchen-planner:mobile-active-list`), In Season, Whiteboard (Kitchen Notes), Projects, Calendar and Assistant (Food Assistant) tabs filling the page height so only each list body scrolls, with the label shown only on the selected tab (active tab remembered under `kitchen-planner:mobile-active-tab`); desktop renders a Tasks and In Season tab pair (`DESKTOP_KITCHEN_PLANNER_TABS`, remembered under `kitchen-planner:active-tab`) beside Kitchen Notes, with Recipes (`/recipes`) and Kitchen Events (`/kitchen-events`) as dev-only Dev Sandbox pages
- `/activity-planner` — a dev-only Dev Sandbox page (404 in production; its tab search entries show only in local dev); mobile renders the activity list, whiteboard and events as Activities, Whiteboard and Events tabs (same `MobileTabList` as the kitchen planner; active tab remembered under `activity-planner:mobile-active-tab`); desktop keeps the three columns
- `/storage-manager?item=<id>` — mobile renders the detail body in place; the desktop redirect in `storage-manager/[id]/page.tsx` to this URL stays

## Architecture

- `src/lib/use-mobile-view.ts` — `useMobileReady()` returns `{ ready, isMobile }`; the page renders the mobile view when `isMobile`
- Render nothing until `ready` (`useIsMobile` starts `false` before mount) so neither view flashes or fetches before the choice is made
- New desktop dashboard with a mobile view: extract the mobile body into its own component and gate the dashboard with `useMobileReady`

## Sidebar

- Sidebar search also lists the Kitchen Planner tabs (Tasks and In Season on desktop; Home Tasks, Kitchen Tasks, Grocery List, In Season, Whiteboard, Projects, Calendar, Assistant on mobile, the first three being lists inside the Tasks tab; `src/lib/kitchen-planner-tabs.ts`) and, on mobile only, the Activity Planner tabs (`src/lib/activity-planner-tabs.ts`), linking to `/kitchen-planner?tab=<tab>` and `/activity-planner?tab=<tab>` with the same param handling as below
- Sidebar search also lists the Home tabs as `Home` results (`searchEntries` in `Sidebar.tsx`): Tasks and Calendar on desktop, Tasks, Whiteboard and Calendar on mobile (`DESKTOP_HOME_TABS`/`MOBILE_HOME_TABS` in `src/lib/home-tabs.ts`). Each links to `/?tab=<tab>`; the dashboard applies `?tab=` over the remembered tab, then drops the param on the next manual tab change so searching for the same tab again still navigates. The Home Settings tabs (General, Members, Data; `src/lib/home-settings-tabs.ts`) work the same way as `Home Settings` results linking to `/home-settings?tab=<tab>`
- Sidebar search also lists Storage Manager: its Storage Units, Storage Areas and Settings tabs (`WHERE_IS_TABS` in `src/lib/where-is-tabs.ts`, linking to `/storage-manager?tab=<tab>` with the same param handling) and every storage area (opens its detail via `?item=<id>`) and room (opens the Rooms tab) of the selected home, from `useWhereIsSearchEntries`. Result descriptions read as breadcrumbs ("Storage Manager > Rooms", "Dev Sandbox > Kitchen") using `SEARCH_PATH_SEPARATOR` from the sidebar lib (`>`). Dev Sandbox pages are in the search only in local dev.
- Sidebar search also lists Account Settings (`/user-settings`, reached from the top bar's avatar menu rather than a sidebar row) and its Language and Appearance sections as `Account Settings` results linking to `/user-settings#<section>` (section ids in `src/lib/user-settings-sections.ts`, set on the page's `<section id>`s so the hash scrolls to them).
