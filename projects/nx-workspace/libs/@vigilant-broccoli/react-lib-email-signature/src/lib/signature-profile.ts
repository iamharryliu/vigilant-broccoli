export type SignatureProfile = {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  website: string;
  linkedin: string;
  github: string;
  calendar: string;
};

export type SignatureProfileField = keyof SignatureProfile;

export const EMPTY_SIGNATURE_PROFILE: SignatureProfile = {
  fullName: '',
  title: '',
  email: '',
  phone: '',
  website: '',
  linkedin: '',
  github: '',
  calendar: '',
};

export const SIGNATURE_PROFILE_FIELDS = Object.keys(
  EMPTY_SIGNATURE_PROFILE,
) as SignatureProfileField[];

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, char => HTML_ESCAPES[char]);

// `tel:` links need the number without spaces or punctuation.
export const phoneLink = (phone: string) => phone.replace(/[^\d+]/g, '');

export const websiteLabel = (website: string) =>
  website.replace(/^https?:\/\//, '').replace(/\/$/, '');

// First letters of the first and last word, or of the only word.
export const initialsOf = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1 ? [words[0], words[words.length - 1]] : words.slice(0, 1);
  return letters
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();
};

const SECTION_PATTERN = /\{\{([#^])(\w+)\}\}([\s\S]*?)\{\{\/\2\}\}/g;
const PLACEHOLDER_PATTERN = /\{\{(\w+)\}\}/g;
const SECTION_IF = '#';

// `{{key}}` is replaced with the escaped value, `{{#key}}...{{/key}}` is kept
// only when that value is non-empty and `{{^key}}...{{/key}}` only when it is
// empty, so a signature template can hide the row of a field the owner left
// blank or fall back to something else.
export const fillTemplate = (
  template: string,
  values: Record<string, string>,
) =>
  template
    .replace(SECTION_PATTERN, (_, kind: string, key: string, body: string) =>
      Boolean(values[key]) === (kind === SECTION_IF) ? body : '',
    )
    .replace(PLACEHOLDER_PATTERN, (match, key: string) =>
      key in values ? escapeHtml(values[key]) : match,
    );
