import { type QuickLink } from '@vigilant-broccoli/common-js';
import { VB_MONITORING_URL } from '@vigilant-broccoli/infrastructure';
import { EXTERNAL_QUICK_LINKS } from '@vigilant-broccoli/manager';
import { IS_DEMO } from '../../../libs/demo/demo-mode';
import { APP_ROUTE_QUICK_LINKS } from '../app.const';

// The external links are the owner's own bookmarks, so the demo keeps only
// the app's routes.
export const QUICK_LINKS: QuickLink[] = IS_DEMO
  ? APP_ROUTE_QUICK_LINKS
  : [
      ...APP_ROUTE_QUICK_LINKS,
      ...EXTERNAL_QUICK_LINKS.filter(
        link => link.target !== VB_MONITORING_URL.STATUS.URL,
      ),
    ];
