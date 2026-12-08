# Tabs

- `TabsList` draws one highlight pill behind the triggers and slides it (200ms, `translateX` and width) to the active trigger, so every tab set animates without per-app code. Triggers only change text color when active.
- The pill is measured from the `data-state="active"` trigger on mount, on `data-state` changes and on list resize. The first measurement skips the transition so the pill does not slide in from the left edge, and `prefers-reduced-motion` disables the transition.
- A `TabsList` with no active trigger hides the pill.
- `<Tabs variant>` picks the design: `TABS_VARIANT.TOGGLE` (default, the sliding pill above) or `TABS_VARIANT.UNDERLINE`, a full-width row with an underline under the active tab and no pill. `TabsList` and `TabsTrigger` read it from context.
- `IconTabList` (inside `Tabs`) renders `{ value, label, Icon }[]` as icon-only triggers that reveal the selected tab's label with a 300ms width and fade transition; the label is always the `aria-label`. Use it for phone tab rows with many tabs; it measures its own wrapper, so in a row with a sibling button pass `wrapperClassName="w-auto flex-1"` to measure the leftover space; Hearth's `MobileTabList` only translates the labels before passing them.
