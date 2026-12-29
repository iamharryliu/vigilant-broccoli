# ColorDot

`ColorDot` is a small filled circle for status, category and ownership colours, used beside a label (dot left, text right).

- Props: `color` (a named colour: `green`, `yellow`, `orange`, `red`, `blue`, `gray`; or any CSS colour string such as a calendar's hex or `currentColor`), `size` (`COLOR_DOT_SIZE.SM` 8px, `MD` 10px default, `LG` 12px), `title` and `className`.
- The colour is an inline `backgroundColor` rather than a Tailwind class so it renders the same in every app, including ones that don't scan this package for class names.
- A dot is decorative (`aria-hidden`) unless it has a `title`, which also makes it an `img` with that label. Put the meaning in adjacent text where you can.
- Not for the Upptime list, whose dots use theme classes (`UPTIME_STATUS_DOT_CLASS`) and a loading placeholder colour.
- Consumers: Hearth's Storage Manager note badges and category select, the local-manager, local-services and cloud-services `StatusDot`, the local-services network map, Whiteboard's presence list, the calendar lib's agenda, list view and event details, and Balloono's key bindings editor.
