'use client';

import { useEffect, useRef } from 'react';
import { BookmarkPlus } from 'lucide-react';
import { ActionCard } from '@vigilant-broccoli/react-lib';
import { buildCalendarEventBookmarklet } from './calendar-event-bookmarklet.utils';
import { useCalendarEventTranslation } from './i18n';

const ICON_SIZE = 14;

export const CalendarEventBookmarkletLink = () => {
  const { t } = useCalendarEventTranslation();
  const linkRef = useRef<HTMLAnchorElement>(null);

  // React refuses `javascript:` hrefs, so the link is set on the DOM node.
  useEffect(() => {
    linkRef.current?.setAttribute(
      'href',
      buildCalendarEventBookmarklet(window.location.origin),
    );
  }, []);

  return (
    <ActionCard
      title={t('BOOKMARKLET')}
      description={t('BOOKMARKLET_HELP')}
      extraActions={
        <a
          ref={linkRef}
          draggable
          onClick={event => event.preventDefault()}
          className="inline-flex h-9 cursor-grab items-center gap-2 rounded-md border border-border px-3 text-sm"
        >
          <BookmarkPlus size={ICON_SIZE} />
          {t('BOOKMARKLET_LINK')}
        </a>
      }
    />
  );
};
