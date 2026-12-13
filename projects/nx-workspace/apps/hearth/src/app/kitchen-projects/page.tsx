'use client';

import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import { PAGE_PADDING_CLASS } from '../../lib/page-layout';
import { KitchenProjectsList } from './KitchenProjectsList';

export default function KitchenProjectsPage() {
  usePageTitle(PAGE_TITLES.KITCHEN_PROJECTS);
  return (
    <div className={PAGE_PADDING_CLASS}>
      <KitchenProjectsList />
    </div>
  );
}
