'use client';

import { NewspaperComponent } from '../../components/newspaper.component';
import { SIDEBAR_ROUTE } from '../../app.const';
import { usePageTitle } from '../../use-page-title';

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.NEWSPAPER.title);
  return <NewspaperComponent />;
}
