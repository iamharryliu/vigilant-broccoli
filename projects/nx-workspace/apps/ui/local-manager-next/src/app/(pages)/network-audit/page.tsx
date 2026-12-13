'use client';

import { LOCAL_HOST_URL } from '@vigilant-broccoli/private-infrastructure';
import { SIDEBAR_ROUTE } from '../../app.const';
import { usePageTitle } from '../../use-page-title';

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.NETWORK_AUDIT.title);

  return (
    // Cancels the layout's `main` p-4 so the frame fills the content area edge to edge.
    <div className="-m-4 h-[calc(100%+2rem)]">
      <iframe
        src={LOCAL_HOST_URL.NETALERTX.URL}
        title={SIDEBAR_ROUTE.NETWORK_AUDIT.title}
        className="block h-full w-full border-0"
      />
    </div>
  );
}
