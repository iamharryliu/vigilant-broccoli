# Sidebar

- `AppSidebar` (`src/app/components/sidebar.tsx`) renders the `sidebar` lib's `Sidebar` as a drawer on phones and an icon rail from `md` up, with Home, Apps and Settings, plus Sign out in the footer. Routes live in `APP_ROUTE` in `src/app/app.const.ts`.
- The manual agentic workflows are not in the drawer: they live in the home Quick Links tab ([home.md](./home.md)).
- Sidebar search lists Home, Apps and Settings plus every home tab (`CALENDAR_TAB`) as a `Home` result linking to `/?tab=<tab>`; `home-view.tsx` applies the param when it changes while mounted.
