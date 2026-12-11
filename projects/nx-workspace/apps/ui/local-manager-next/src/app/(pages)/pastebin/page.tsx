'use client';

import { QuickLinksPanel } from '@vigilant-broccoli/react-lib-quick-links';
import { PASTEBIN_LINKS } from '@vigilant-broccoli/public-links';
import { DEMO_PASTEBIN_LINKS } from '../../../../libs/demo/demo-links';
import { IS_DEMO } from '../../../../libs/demo/demo-mode';
import { SIDEBAR_ROUTE } from '../../app.const';
import { usePageTitle } from '../../use-page-title';

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.PASTEBIN.title);
  return (
    <div className="h-full">
      <QuickLinksPanel
        links={IS_DEMO ? DEMO_PASTEBIN_LINKS : PASTEBIN_LINKS}
        preserveOrder
      />
    </div>
  );
}
