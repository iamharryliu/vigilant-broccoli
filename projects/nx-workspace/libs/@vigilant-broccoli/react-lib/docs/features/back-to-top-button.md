# Back To Top Button

`BackToTopButton` is a fixed, icon-only round button (bottom right) that fades in after the page scrolls and smooth-scrolls back to the top.

- Props: `label` (required accessible name and tooltip), `threshold` (px scrolled before it appears, default 400) and `className`.
- It listens to `window` scroll, so it never appears on pages that scroll inside their own container; those need their own control.
- While hidden it is `aria-hidden`, out of the tab order and not clickable.
- Consumers: `project-overview` mounts it once in `App`. The sandbox demo uses a tall spacer to trigger it.
