# Spinner

`Spinner` is a rotating `Loader2` icon for waits with no list shape to mimic; use `Skeleton` when the content has a known layout.

- Props: `size` (`SPINNER_SIZE.SM` 16, `MD` 24 default, `LG` 40, `XL` 48), `label` (screen-reader text, default "Loading"; pass a translated string) and `className`.
- `centered` makes it fill its container (min 50vh) and center, for a page or panel's first load.
- `fill` takes the remaining height of a flex-column parent and places the spinner a third of the way down, leaving space above it. The parent must be a flex column with a definite height; the icon is positioned by a wrapper because `animate-spin` overwrites `transform`.
- It renders `role="status"` with the label in an `sr-only` span, so the icon itself is `aria-hidden`.
- Consumers: Hearth's `/admin` page while its overview loads; `fill` in react-lib-higher-level's `NewspaperList` (local-manager's `/newspaper` page and Home Newspaper tab, mobile-manager's Newspaper tab) and the language-learning word views.
