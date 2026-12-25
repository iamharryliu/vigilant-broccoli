# Breadcrumb

`Breadcrumb` renders a `nav` trail of ancestor links with chevron separators, ending in the current page as plain text with `aria-current="page"`.

- Props: `ancestors` (`{ label, href, onSelect? }[]`, root first), `current` (label of the page itself) and `className`.
- Without `onSelect` an ancestor is a normal anchor. With it, plain left clicks call `onSelect` (client-side routing) while modified or middle clicks keep the browser default so the link still opens in a new tab. Always pass a real `href`.
- Consumers: `photography-react` (album page) and `project-overview` (`PageHeader`).
