import { ReactNode, useEffect, useState } from 'react';

// The ::after gradient fades content out as it passes under the header, so it
// only shows once the page has scrolled; at the top it would dim the first row.
// The negative margins extend the opaque background across the page gutter so
// cards never peek out beside the header.
const STICKY_HEADER_CLASS =
  'sticky top-0 z-20 -mx-4 -mt-3 flex items-center justify-between gap-2 bg-gray-50 px-4 pb-3 pt-3 dark:bg-gray-900 sm:-mx-6 sm:px-6 sm:pb-6 ' +
  'after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-6 after:bg-gradient-to-b after:from-gray-50 after:to-transparent after:opacity-0 after:transition-opacity dark:after:from-gray-900 data-[scrolled=true]:after:opacity-100';

export function StickyHeader({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header className={STICKY_HEADER_CLASS} data-scrolled={scrolled}>
      {children}
    </header>
  );
}
