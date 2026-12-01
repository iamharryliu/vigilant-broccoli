# Search Dialog

`SearchDialog` is a command-palette style dialog: a text input over a fuzzy-filtered result list.

## Usage

- Controlled: pass `open`/`onOpenChange`, `items` (`{ id, title, description? }`, extendable through the generic), `onSelect`, and translated `title`, `description`, `placeholder` and `emptyLabel`. `title` and `description` are visually hidden but required for the dialog's accessible name.
- Items may carry a `type` (category label): it renders as a badge after the title and is matched in `tokens` mode.
- `matchMode` is `subsequence` (default, the behavior below) or `tokens`: each space-separated word must match on its own, in any order, as a fuzzy hit on the title or `type` (title scores higher) or a plain substring of the description; scores sum. The description is substring-only because fuzzy-matching a short word across a long description matches almost anything. `project-overview` uses `tokens` (`application hearth`, `npm common`).
- Bind the `/` key yourself with [`useFocusSearchShortcut`](./focus-search-shortcut.md) calling `onOpenChange(true)`; the dialog holds no shortcut.
- Results are ranked by `fuzzyMatch` on `title`, or on `description` + `title` when that matches better, so a query can name an item's context ("home settings data", "home members"); a title match outranks a context-only match. Capped by `maxResults` (default 8); an empty query shows the first `maxResults` items in the given order.
- Arrow keys move the highlight (wrapping), Enter selects it, hover moves it. Selecting calls `onOpenChange(false)` and then `onSelect`, so navigation is the caller's job.
- The result list's height is observed through a callback ref and animated; an effect keyed on `open` would run before the portal mounts the list and leave it at zero height.
- Consumers: `project-overview`'s `SearchDialog`, which builds items from its routes and cards.
