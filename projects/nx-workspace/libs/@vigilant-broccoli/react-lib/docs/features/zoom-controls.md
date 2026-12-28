# Zoom Controls

`ZoomControls` is a presentational vertical stack of icon-only zoom in, zoom out and reset buttons (lucide `ZoomIn`, `ZoomOut`, `Maximize`), absolutely positioned at the bottom right of a `relative` parent.

- Props: `labels` (`ZoomControlLabels`: `zoomIn`, `zoomOut`, `reset`, used as each button's `aria-label` and tooltip), `onZoomIn`, `onZoomOut`, `onReset`, optional `zoomInDisabled` / `zoomOutDisabled` for the zoom limits, and `className` to override the position.
- It holds no zoom state; the consumer owns the scale, step and limits.
- Styled with theme tokens (`border-border`, `bg-card`, `text-muted-foreground`, `ring-ring`), so it fits light and dark without `dark:` classes.
- Consumers: docs-explorer's `GraphView` (its `zoomControls` prop, re-exported as `GraphZoomControlLabels`) and react-lib-diagram's `DiagramCanvas`.
