# Spinner

`Spinner` is a rotating `Loader2` icon for waits with no list shape to mimic; use `Skeleton` when the content has a known layout.

- Props: `size` (`SPINNER_SIZE.SM` 16, `MD` 24 default, `LG` 40), `label` (screen-reader text, default "Loading"; pass a translated string) and `className`.
- `centered` makes it fill its container (min 50vh) and center, for a page or panel's first load.
- It renders `role="status"` with the label in an `sr-only` span, so the icon itself is `aria-hidden`.
- Consumers: Hearth's `/admin` page while its overview loads.
