'use client';

import { useEffect, useState } from 'react';
import { LOCAL_HOST_URL } from '@vigilant-broccoli/private-infrastructure';
import { SIDEBAR_ROUTE } from '../../app.const';
import { usePageTitle } from '../../use-page-title';

// docs-md's editable build runs as its own container behind the local k3s
// ingress. `?file=` and the hash carry over so a link opens that note.
export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.DOCS.title);
  // Set after mount: the query string is unknown while rendering on the server.
  const [src, setSrc] = useState<string | null>(null);

  useEffect(
    () =>
      setSrc(
        `${LOCAL_HOST_URL.DOCS_MD.URL}/${window.location.search}${window.location.hash}`,
      ),
    [],
  );

  return (
    // Cancels the layout's `main` p-4 so the frame fills the content area edge to edge.
    <div className="-m-4 h-[calc(100%+2rem)]">
      <iframe
        src={src ?? undefined}
        title={SIDEBAR_ROUTE.DOCS.title}
        allow="clipboard-write"
        className="block h-full w-full border-0"
      />
    </div>
  );
}
