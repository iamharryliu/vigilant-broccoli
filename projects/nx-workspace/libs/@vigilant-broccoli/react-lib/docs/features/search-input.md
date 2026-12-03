# Search Input

The one inline search field: a leading search icon and, once it has a value, a trailing × that clears it.

## Usage

- Every inline search or filter field uses `SearchInput`; never a bare `Input` or raw `<input>`. Palette dialogs use `SearchDialog`/`SearchTrigger` instead.
- Pass `value` and `onClear` wired to the state that empties the query. The × appears only while the value is non-empty, and clicking it calls `onClear` and refocuses the input. `clearLabel` overrides its accessible label (default `CLEAR_INPUT_LABEL`, shared with `ClearableInput`).
- `inputSize` is `SEARCH_INPUT_SIZE.COMPACT` (default, `h-7 text-xs` for toolbars) or `SEARCH_INPUT_SIZE.DEFAULT` (the full `Input` height, for page-level searches above a list).
- `className` styles the input (height, text size); `containerClassName` takes layout classes (width, `flex-1`, margins) so the × stays pinned to the input's right edge.
- `type="search"` is fine: the browser's own cancel button is hidden whenever `onClear` is set, so only one × shows.
- The `ref` points at the input, so focus shortcuts (`useFocusSearchShortcut`) and `onKeyDown` handlers keep working.
- `ClearableInput` is the same field without the icon (optional `startAddon`), for non-search inputs that need a clear button.
