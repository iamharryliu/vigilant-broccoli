'use client';

import { FeedbackTicketsComponent } from '../../components/feedback-tickets.component';
import { SIDEBAR_ROUTE } from '../../app.const';
import { usePageTitle } from '../../use-page-title';

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.TICKETS.title);
  return <FeedbackTicketsComponent />;
}
