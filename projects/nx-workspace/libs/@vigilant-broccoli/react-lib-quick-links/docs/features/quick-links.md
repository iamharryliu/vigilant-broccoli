# Quick Links

Searchable, grouped link launcher. `QuickLinksDialog` wraps `QuickLinksPanel` in a modal; the panel maps `QuickLink[]` onto `entry-directory`'s [`EntryDirectory`](../../../entry-directory/docs/features/entry-directory.md), which owns search, keyboard navigation and views.

## QuickLinksPanel

- Sorts links by label and groups them by `subgroup` (ungrouped links first).
- `enableFavorites` adds a keyboard-operable star toggle to each row link and moves favorites into a `Favorites` group at the top. Badge views have no toggle and prefix a favorite's label with a star; toggle favorites from the rows view. Toggling a star does not run or close the link action; identical links (same label, target, type, args, subgroup and embed flag) share favorite state.
- Favorites are stored as `quick-links-favorites` in origin-scoped localStorage and shared by enabled panels on that origin. Storage failures leave favorites usable for the current session; disabling the option leaves the panel presentation unchanged.
- Shell links (Mac app, VS Code, file system) call `onShellExecute`; embed links call `onEmbedOpen` when `canEmbed` allows; everything else opens in a new window. `onLinkOpen` runs after any open.
- Defaults to the `grouped` view and persists the choice under `quick-links-view`. `QUICK_LINKS_VIEW` lists the views for `defaultView`.
- Shell links show the external-link icon in `rows`.
- `OPEN_TYPE.COPY` links, such as a phone number, copy their `target` instead of opening it: the entry has no open action, so the directory copies the value (rows keep their copy button, and no open icon shows). `onCopy` runs with the value after the copy, for a "Copied" message; `QuickLinksDialog` passes it through and still closes after the copy.
- `emptyState` renders under the search and view controls when `links` is empty, so the panel keeps its layout; it is passed to `EntryDirectory`.

## QuickLinksDialog

- Focuses the search box when opened and closes after a link opens.
- Animates its height as search filtering changes the row count (`sm:` and up, honors reduced motion); the full-screen mobile layout is unchanged.
- Owns the embedded link and renders it in `EmbedDialog`.

## useJournalContactLinks

Returns the owner's journal phone numbers as `OPEN_TYPE.COPY` links under a `Phone numbers` subgroup. The app passes a stable, signed-in `fetchContacts` for its `/api/journal-contacts` route (answering `{ contacts: JournalContact[] }`, served by `readJournalContacts` in `common-node`); `enabled` holds the request until the surface is shown and re-asks each time it turns on. Empty until loaded or on failure.
