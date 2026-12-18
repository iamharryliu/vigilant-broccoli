# Email Signature

Create, edit, delete and select HTML email signatures. The lib owns the UI and rendering; the consuming app owns storage and where a selected signature goes (local-manager-next pushes it to Gmail: [email-signatures.md](../../../../../apps/ui/local-manager-next/docs/features/email-signatures.md)).

## SignatureManager

- Built on react-lib-crud-list's `CRUDItemList` with `isCards`: each card shows the label, a Selected badge for `selectedId` and a rendered preview. Clicking an unselected card calls `selectTemplate`; edit and delete live in the card's ellipsis menu, and delete asks through the in-app confirmation dialog.
- The form has Preset and Custom HTML tabs, a label field and a live preview. Picking a preset fills the label when it is empty or still another preset's name.
- Create, update and delete are optimistic: the list changes at once and rolls back when the callback rejects. A pending create shows a placeholder card with no menu that cannot be selected. A rejected submit keeps the form open; the app reports the error (e.g. a toast).
- `recipient` fills `{{name}}` (first and last name, else the email) and `{{email}}` in previews; it defaults to `DEMO_RECIPIENT`.
- `copy` overrides any English default in `DEFAULT_SIGNATURE_MANAGER_COPY`, so apps can pass translated strings.

## Rendering

- `renderTemplate(template, recipient)` replaces the placeholders; `sanitizeSignatureHtml` keeps an allowlist of inline tags and `href`/`src`/`alt`/`title`/`style`/`target`/`rel` (isomorphic-dompurify, so it runs on the server too); `renderSignatureHtml` does both.
- `SignaturePreview` and every preview in the manager render only through `renderSignatureHtml`.
- `@vigilant-broccoli/react-lib-email-signature/render` exports the rendering, sanitizing, presets and types without React, for route handlers.
