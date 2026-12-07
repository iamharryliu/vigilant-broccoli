# Settings

## Preferences

- Settings is available from the sidebar and stores the selected theme and language in this browser.
- Theme and language are each an `ActionCard` with the label on the left and the control on the right; the cards have no main action button.
- Theme can follow the system appearance or stay light or dark, picked with react-lib's `ThemePreferenceControl` (a System/Light/Dark segmented control); System clears the saved override so OS changes apply live.
- Language can be English or Swedish. The choice updates app copy and the document language.
