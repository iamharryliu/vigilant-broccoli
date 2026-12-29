// C0 controls except tab and newline, DEL, and the bidirectional overrides that
// can make stored text read differently from what it contains.
const UNSAFE_CHARACTERS =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;
const LINE_BREAKS = /\r\n?/g;

// Normalizes untrusted text for storage; it is still not HTML-safe, so render
// it as text, never as markup.
export const sanitizeText = (value: string, maxLength: number): string =>
  value
    .replace(LINE_BREAKS, '\n')
    .replace(UNSAFE_CHARACTERS, '')
    .trim()
    .slice(0, maxLength);
