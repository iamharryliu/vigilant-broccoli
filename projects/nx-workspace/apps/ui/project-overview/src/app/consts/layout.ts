// Every page shares one container width and gutter so the content column does
// not shift when navigating between pages.
const PAGE_WIDTH_CLASS = 'mx-auto max-w-4xl';
const PAGE_GUTTER_CLASS = 'px-4 sm:px-6';

// Scrolling pages: room at the bottom so the last card clears the viewport edge.
export const PAGE_CLASS = `${PAGE_WIDTH_CLASS} ${PAGE_GUTTER_CLASS} pt-6 pb-16`;

// Pages that own the viewport and scroll internally (timeline).
const VIEWPORT_PAGE_CLASS = `flex h-[100dvh] flex-col overflow-hidden ${PAGE_GUTTER_CLASS} pt-6 pb-4`;

export const FULL_HEIGHT_PAGE_CLASS = `${PAGE_WIDTH_CLASS} ${VIEWPORT_PAGE_CLASS}`;

// Pins the page header while scrolling; the ::after gradient fades content out
// as it passes under it. The negative margins extend the opaque background
// across the page gutter so cards never peek out beside the header.
export const STICKY_HEADER_CLASS =
  'sticky top-0 z-20 -mx-4 -mt-3 flex items-center justify-between gap-2 bg-gray-50 px-4 pb-3 pt-3 dark:bg-gray-900 sm:-mx-6 sm:px-6 sm:pb-6 ' +
  'after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-6 after:bg-gradient-to-b after:from-gray-50 after:to-transparent dark:after:from-gray-900';
