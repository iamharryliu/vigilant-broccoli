# Email Signature

Create, edit, delete and select HTML email signatures. The lib owns the UI and rendering; the consuming app owns storage and where a selected signature goes (local-manager-next pushes it to Gmail: [email-signatures.md](../../../../../apps/ui/local-manager-next/docs/features/email-signatures.md)).

## SignatureManager

- Built on react-lib-crud-list's `CRUDItemList` with `isCards`: each card shows the label, a Selected badge for `selectedId` and a rendered preview. Clicking an unselected card calls `selectTemplate`; edit and delete live in the card's ellipsis menu, and delete asks through the in-app confirmation dialog.
- The form has Preset and Custom HTML tabs and a label field. On desktop the dialog splits in half and the dialog itself never scrolls: the preset list and the Custom HTML textarea scroll inside their own area while the preview panel and the Save row keep the dialog height: the form on the left and the live preview centered in the right half. On mobile the preview is a third tab, beside Preset and Custom HTML. Picking a preset fills the label when it is empty or still another preset's name.
- Create, update and delete are optimistic: the list changes at once and rolls back when the callback rejects. A pending create shows a placeholder card with no menu that cannot be selected. A rejected submit keeps the form open; the app reports the error (e.g. a toast).
- `recipient` fills `{{name}}` (first and last name, else the email) and `{{email}}` in previews; it defaults to `DEMO_RECIPIENT`.
- `profile` fills the profile placeholders in every preview. `SignatureProfileForm` (props `profile`, `onProfileChange`, optional `copy`) is a separate form for editing the details (full name, job title, email, phone, website, LinkedIn, GitHub and calendar URLs). It saves by itself 0.8s after the last keystroke (and when it unmounts with unsaved edits), shows a Saving…/Saved line, and lists the website, LinkedIn, GitHub and calendar links on their own full-width rows; `profile` only seeds it. The owner places it, e.g. on its own settings tab.
- The update and create dialog has a close button (`showDialogCloseButton`) and fills the viewport on desktop (`md:` variants of the mobile full-screen classes) through `CRUDItemList`'s `dialogClassName`; it is full screen on mobile too.
- `copy` overrides any English default in `DEFAULT_SIGNATURE_MANAGER_COPY`, so apps can pass translated strings.

## Rendering

- `renderTemplate(template, recipient, profile?)` replaces the placeholders (values are HTML-escaped): `{{name}}` (the profile full name, else the recipient's name), `{{email}}` (the profile email wins over the recipient's), `{{title}}`, `{{phone}}`, `{{phoneLink}}` (digits for `tel:`), `{{website}}`, `{{websiteLabel}}`, `{{linkedin}}`, `{{github}}`, `{{calendar}}` and `{{initials}}` (first letters of the first and last name, shown in the Profile Card's tile). `{{#key}}...{{/key}}` keeps its body only when that value is non-empty, so a blank field hides its row, and `{{^key}}...{{/key}}` only when it is empty (e.g. a fallback when a field is blank). The **Profile Card** preset (modelled on the old personal-website signature: a dark initials tile, contact lines and link icons hosted on harryliu.dev) uses most of them; `sanitizeSignatureHtml` keeps an allowlist of inline tags and `href`/`src`/`alt`/`title`/`style`/`target`/`rel`/`width`/`height`/`valign`/`colspan`/`cellpadding`/`cellspacing` (isomorphic-dompurify, so it runs on the server too); `renderSignatureHtml` does both.
- `SignaturePreview` and every preview in the manager render only through `renderSignatureHtml`.
- `@vigilant-broccoli/react-lib-email-signature/render` exports the rendering, sanitizing, presets and types without React, for route handlers.
