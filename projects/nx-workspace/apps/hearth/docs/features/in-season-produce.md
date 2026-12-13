# In Season Produce

The `InSeasonCard` lists the fruits and vegetables in season as buttons (react-lib `ButtonList`), on the kitchen planner (its In Season tab on desktop and mobile).

## Data source

- `notes/hobbies/cooking/ingredients/fruits.md` and `vegetables.md` are the single source of truth; their `Seasonal Timeline` Mermaid `gantt` blocks must stay parseable.
- `apps/hearth/scripts/generate-in-season-produce.ts` turns each block into `{ name, months[] }` (wrap-around entries merge) and writes the gitignored `src/lib/generated/in-season-produce.json`. Unknown gantt lines, a missing heading or block, or an empty block throw and fail the build.
- The `build` and `serve:local` targets run the script first; `generate-in-season-produce` is a cached target that `lint` and `typecheck` depend on. Its inputs hash the notes via a `runtime` input because Nx file sets cannot reach outside `projects/nx-workspace`.

## Vercel

`scripts/deploy-vercel.ts` runs `vercel build --cwd <repo root>` on the runner, which executes `nx build hearth` against the full checkout, so `notes/` is on disk when the script runs. The `rootDirectory` setting only affects the upload, so nothing is copied into `projects/nx-workspace`. A build that uploads source and builds on Vercel would not see `notes/`.

## Hemisphere and season

- `src/lib/in-season.ts` holds the pure logic. Latitude from `useGeolocation` decides the hemisphere; until it arrives, or if denied or unsupported, the browser time zone decides (known Southern zones, otherwise Northern).
- Rendering never waits for the permission prompt; the card updates when latitude arrives. Longitude is ignored.
- Northern uses the note months as-is; Southern shifts each month window by 6 months. The current month selects items.

## Grocery list

- Each button adds the item to the selected home's grocery list as a one-off task of the `grocery` list through `POST /api/tasks/recurring` (`toOneOffTaskBody`); what is already on the list comes from that list's open tasks. Nothing new is stored. On the kitchen planner the card's `onGroceryAdded` callback refreshes the grocery list after a successful add.
- Names already on the uncompleted list (case-insensitive) render as a solid (default-variant) button with a check, disabled so they cannot be added twice. The badge state change is the add feedback; a failed add reverts it.

## Season status

- `getSeasonStatus` in `src/lib/in-season.ts` uses the same hemisphere month shift as `getInSeason`. A month is "last chance" when the next month is not in the item's months, wrapping across December (Nov-Feb works). All-year items and earlier months of a run are regular, with no marker; a one-month run counts as last chance.
- A last-chance button ends with ⏳ after the produce emoji and name; the aria-label and title append the status text. There is no marker for the first month of a season.
- A footnote at the bottom of the card (and the mobile tab) explains the hourglass.

## Mobile

In the mobile kitchen planner's In Season tab, `InSeasonCard` gets `plainOnMobile`: below `md` the page header, card border, background and title are dropped so only the month navigation and button groups show. `md` and up, and the desktop kitchen planner, keep the card.

## Month browsing

- ‹ › icon buttons beside the month name step through the year, wrapping across December. The card defaults to the current month; the name comes from `Intl.DateTimeFormat`.
- A "Back to this month" control appears only while another month is shown.
- Items, season statuses and the add-to-grocery action all use the browsed month, with the same hemisphere shift. Browsing is local state and resets on reload.
