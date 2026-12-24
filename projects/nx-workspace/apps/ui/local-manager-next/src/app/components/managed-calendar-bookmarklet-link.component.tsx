'use client';

import { useEffect, useRef } from 'react';
import { BookmarkPlus } from 'lucide-react';
import { ActionCard } from '@vigilant-broccoli/react-lib';
import { CALENDAR_EVENT_BOOKMARKLET } from '@vigilant-broccoli/calendar-event-bookmarklet';
import { buildCalendarEventBookmarklet } from '@vigilant-broccoli/react-lib-calendar';

const TITLE = 'Calendar - Subscribe';
const DESCRIPTION =
  'Drag it to your bookmarks bar. On a page with events, it adds the page to an event calendar (or creates one) so the calendar keeps syncing from it. The Create calendar event bookmarklet imports events once instead.';
// The link text becomes the bookmark's name when dragged to the bookmarks bar.
const LINK_LABEL = TITLE;
const ICON_SIZE = 14;

// The managed-calendar twin of the Create calendar event dialog's bookmarklet:
// that one imports events once, this one tracks the page as a calendar source.
export const ManagedCalendarBookmarkletLink = () => {
  const linkRef = useRef<HTMLAnchorElement>(null);

  // React refuses `javascript:` hrefs, so the link is set on the DOM node.
  useEffect(() => {
    linkRef.current?.setAttribute(
      'href',
      buildCalendarEventBookmarklet(
        window.location.origin,
        CALENDAR_EVENT_BOOKMARKLET.INTENT.SOURCE,
      ),
    );
  }, []);

  return (
    <ActionCard
      title={TITLE}
      description={DESCRIPTION}
      extraActions={
        <a
          ref={linkRef}
          draggable
          onClick={event => event.preventDefault()}
          className="inline-flex h-9 cursor-grab items-center gap-2 rounded-md border border-border px-3 text-sm"
        >
          <BookmarkPlus size={ICON_SIZE} />
          {LINK_LABEL}
        </a>
      }
    />
  );
};
