import { useEffect, useRef } from 'react';
import { BookmarkPlus } from 'lucide-react';
import { ActionCard } from '@vigilant-broccoli/react-lib';
import { buildBookmarklet } from './bookmarklet';
import { useTranslation } from './i18n';

const ICON_SIZE = 14;

export const BookmarkletCard = () => {
  const { t } = useTranslation();
  const linkRef = useRef<HTMLAnchorElement>(null);
  const bookmarklet = buildBookmarklet(
    `${window.location.origin}${import.meta.env.BASE_URL}`,
  );

  // React refuses `javascript:` hrefs, so the draggable link gets it directly.
  useEffect(() => {
    linkRef.current?.setAttribute('href', bookmarklet);
  }, [bookmarklet]);

  return (
    <ActionCard
      title={t('BOOKMARKLET')}
      description={t('BOOKMARKLET_DESCRIPTION')}
      extraActions={
        <a
          ref={linkRef}
          draggable
          onClick={event => event.preventDefault()}
          className="inline-flex h-9 cursor-grab items-center gap-2 rounded-md border border-border px-3 text-sm"
        >
          <BookmarkPlus size={ICON_SIZE} />
          {t('BOOKMARKLET_DRAG')}
        </a>
      }
    />
  );
};
