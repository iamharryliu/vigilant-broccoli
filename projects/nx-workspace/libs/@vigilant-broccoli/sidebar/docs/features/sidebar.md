# Sidebar

`libs/@vigilant-broccoli/sidebar` — collapsible/drawer nav rail shared across hearth, local-manager-next, employee-handler-ui, and component-library.

## Exports

- `Sidebar` — main component
- `SidebarMobileBreakpoint` — `'md' | 'lg'`, the width at which the drawer becomes the desktop rail
- `SidebarCTA` — item type (`id`, `label`, `icon`, `href`, `onClick`, `isActive`, `title`, `children`)
- `SidebarBranding` — optional header logo/label type

## Modes

- **Desktop rail** (`mobileOpen` prop omitted): fixed `w-14` icon rail, `hover:w-48` full width on hover (CSS-only, plain `hover:` on the aside itself; `group-hover/sidebar` is what reveals labels/chevrons inside it, not the aside's own width)
- **Mobile drawer** (`mobileOpen`/`onMobileClose` passed): off-canvas `w-64` panel, slides via `translate-x` on `mobileOpen`, dims background with a backdrop that closes on click
- The open drawer closes on **Escape** (unless its search dialog is open). With `closeOnOutsidePress` it also closes on a pointer press outside the drawer and its search dialog, so a dropdown or popover elsewhere never opens over a drawer that stays up. It is opt-in because a menu button that toggles (`open => !open`) would otherwise have its press close the drawer and its click reopen it: mark that button with `SIDEBAR_TOGGLE_ATTRIBUTE` (`data-sidebar-toggle`), which the outside-press check ignores. Hearth, bookmarks-react, cloud-8-skate-react, job-hunt-next, mobile-manager-next, personal-website-react and the react-sandbox shell enable it
- The drawer is `z-30` and its backdrop `z-20`, so a consumer's own fixed chrome (a mobile topbar, say) has to sit **below** `z-20` or it stays undimmed while the drawer is open — a tie goes to whichever comes later in the DOM, which is usually the consumer's
- **`mobileBreakpoint`** (`'md'` default, `'lg'`) moves the drawer↔rail switch. Tailwind can't see a class name assembled at runtime, so every variant is spelled out in the `BREAKPOINTS` table and the prop only selects a row — adding a third breakpoint means adding a row, not interpolating one. It moves the backdrop's `md:hidden`/`lg:hidden` and the `matchMedia` query below in lockstep, so all three can never disagree. `personal-website-react` uses `'lg'`: it pairs the drawer with a horizontal navbar from 1024px and hides the aside outright (`lg:hidden` on `className`), so it never shows a rail at all
- Whichever mode, if **no item (recursively) has an `icon`**, the sidebar is always fixed-width `w-48`/expanded — a rail with no icons would be blank, so hover-collapse and mobile-icon-rail are both skipped (`canCollapse`/`hasIcon`)
- The `<aside>` itself doesn't reserve layout space (it's `fixed`) — a consumer's main-content wrapper has to pad around it manually, and to track the rail's collapse/expand it needs `peer` on the `Sidebar`'s `className` plus a `md:pl-14 md:peer-hover:pl-48` pair on the content (a peer-facing echo of the rail's own `md:w-14 md:hover:w-48`, since the content is a _sibling_ reacting to the rail's hover, not hovering itself), e.g. hearth's `AppLayout`/component-library's `ComponentSandbox` (use a static `md:pl-48` instead when `canCollapse` is false, since there's no rail to collapse to then)

## Nested groups

- An item with `children` renders as a toggle button + collapsible list, one group open at a time per nesting level (`openId` at the top level, a separate `openChildId` per parent for deeper nesting), keyed by `id` ?? `href` ?? `label`
- `defaultOpenId` only seeds/re-applies the open group **while the sidebar is already fully expanded** (`forceExpanded`: mobile drawer open, or icon-less always-expanded) — a collapsed desktop rail stays closed (on mount _and_ on any later `defaultOpenId` change) until hovered, so the active group never renders "open" (active styling and all) before the user interacts with it. `forceExpanded` is read inside the re-sync effect rather than listed as its dependency, so a drawer merely opening/closing (without `defaultOpenId` itself changing) can't retrigger it and stomp a manually-expanded _different_ group — see #471's regression test. On a collapsed desktop rail specifically, `defaultOpenId` plays no role at all once mounted — see hover interaction below
- Otherwise (fully expanded), a consumer that recomputes `defaultOpenId` from its own selection state (e.g. "open the group containing the active item") gets it re-expanded automatically without extra wiring
- The active leaf row (`isActive`, no children) gets `aria-current="page"` and is smooth-scrolled to the top of the list (as far as its scroll range allows; only the list scrolls, never ancestors) when the active selection changes and again when a group containing it finishes its open transition (`data-open` on the group wrapper, `transitionend` on the list), so a long list lands on the current page. Rows inside a still-collapsed group are skipped
- Deeper levels have no `defaultOpenId`: each parent opens (on mount and whenever it changes) the child group marked `isActive`, so a consumer marking the active path gets every level expanded
- Group toggle buttons carry `aria-expanded`
- Icon-less items/groups always show their label (no icon to fall back to when collapsed)

## Mobile drawer + hover interaction

- Hovering out of the aside collapses any open nested group (`onMouseLeave` → `setOpenId(null)`) — this is desktop rail behavior only
- Guarded off when: the drawer is currently open (`forceExpanded`), sidebar has no icons (`forceExpanded` again), **or it's a mobile-aware sidebar on a narrow viewport** (`isMobileAware && isNarrowViewport`, `max-width: 767px` matching Tailwind `md` — or `1023px` when `mobileBreakpoint` is `'lg'`) — note this needs _both_; a non-mobile-aware desktop rail (no `mobileOpen` prop) still collapses on hover-out even if the browser window itself happens to be narrow
- The narrow-viewport guard exists because closing the drawer (nav click, backdrop tap) can trigger a native `mouseout` on the aside as page content shifts under a stationary pointer — without the guard this silently collapsed the just-opened group before the user reopened the drawer
- `expandOn` (`'hover'` default, or `'click'`) picks what opens a group on a collapsed desktop rail. `'click'` drops the row hover handlers below, so the rail still widens on hover but groups open only when their row is clicked; hover-out still closes them so a collapsed rail never shows an open group's children. component-library uses `'click'`
- With `expandOn` `'hover'`, on a collapsed desktop rail, hovering a **group's own row** opens that group (`onMouseEnter` on the `NestedItem` toggle → `setOpenId(itemKey)`) — not necessarily the active selection's group. Moving the pointer to a different group's row switches straight to it; hovering a **plain (non-group) row** closes whichever group was open, since attention has moved elsewhere. No fresh click needed either way. Both are no-ops when already `forceExpanded` or `isNarrowViewport` alone (no `isMobileAware` check here, unlike the `onMouseLeave` guard above — a latent inconsistency between the two guards, harmless for every current consumer since they're all either mobile-aware or never rendered on a narrow viewport, but worth knowing if that ever changes)

## Search

- `searchable` adds a "Search..." row (with a `/` hint) that opens react-lib's [`SearchDialog`](../../../react-lib/docs/features/search-dialog.md); `/` opens it too, through `useFocusSearchShortcut`
- Results are every item with an `href`, flattened out of its groups and fuzzy-matched on label, or on description + label, so "home settings data" finds the Data tab; a nested item's description is its parent group label. Items with only an `onClick` are not searchable. `searchEntries` (`{ label, href, description? }`) adds search-only results with no sidebar row; pass a stable array, since it is a memo dependency
- Picking a result calls `onNavigate(href)` (hearth passes `router.push`; the default is `window.location.assign`) and `onMobileClose`, which closes the drawer and is a no-op on desktop
- Selecting a normal item also calls `onMobileClose`

## Testing

- `apps/ui/component-library` (react-sandbox's `ComponentSandbox`) is the canonical test surface for icon-bearing nav; every item carries an icon, so the icon-less (`canCollapse` false) branch has no e2e coverage
- `apps/ui/component-library/e2e/sidebar.spec.ts` covers: nested-group auto-expansion for the active item, the narrow-viewport mouseleave guard, that with `expandOn` `'click'` hovering a group leaves it closed and clicking opens _that_ group regardless of the active selection, that a load doesn't pre-expand any group before the collapsed rail is hovered, and that the demo's own content padding tracks the rail width per the `peer-hover` pattern above. `expandOn` `'hover'` has no e2e coverage
