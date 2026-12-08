# Settings Group

`SettingsGroup` is a bordered, rounded list whose `SettingsRow` children show a label on the left and a value or control on the right, for account details such as email or an editable name.

- `SettingsRow` props: `id` (anchor target), `label`, `hint` (small text beside the label, e.g. a saving status), `description` (helper text under the label; the row grows to fit it), `children` (the right-hand value or control) and `className`.
- Rows are a fixed `h-14`, so a text value and a row holding a small input line up.
- Use `ActionCard` instead for a row that is a setting with its own title and description (theme, language).
- Consumers: Hearth's `/user-settings` Account and App Settings (language and theme rows, anchored by `id`) and Home Settings' General tab (Export, Import and Delete Home rows). The component library has a demo.
