const ADD_PARAM = 'add';
const TITLE_PARAM = 'title';
const HTTP_PROTOCOLS = ['http:', 'https:'];
const UNSAFE_CODE_CHARS = new RegExp(
  `[<>${String.fromCharCode(0x2028)}${String.fromCharCode(0x2029)}]`,
  'g',
);

// JSON.stringify leaves these characters raw, which can end a script block or
// a JS line inside the generated code.
const toJsStringLiteral = (value: string) =>
  JSON.stringify(value).replace(
    UNSAFE_CODE_CHARS,
    char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );

// Bookmarks live in this origin's localStorage, so the bookmarklet cannot write
// them from another site; it opens the app, which prefills the add dialog.
export const buildBookmarklet = (appUrl: string) =>
  `javascript:(()=>{window.open(${toJsStringLiteral(
    `${appUrl}?${ADD_PARAM}=`,
  )}+encodeURIComponent(location.href)+${toJsStringLiteral(
    `&${TITLE_PARAM}=`,
  )}+encodeURIComponent(document.title),'_blank')})()`;

export function readBookmarkletLink(search: string) {
  const params = new URLSearchParams(search);
  const target = params.get(ADD_PARAM);
  if (!target) return null;
  try {
    const url = new URL(target);
    if (!HTTP_PROTOCOLS.includes(url.protocol)) return null;
    const title = params.get(TITLE_PARAM)?.trim();
    return { label: title || url.hostname, target: url.href };
  } catch {
    return null;
  }
}
