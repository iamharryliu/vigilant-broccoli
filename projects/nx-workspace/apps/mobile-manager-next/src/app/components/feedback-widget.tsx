'use client';

import { FEEDBACK_APP } from '@vigilant-broccoli/common-js';
import { FeedbackButton } from '@vigilant-broccoli/react-lib';

const FEEDBACK_SERVICE_URL = process.env.NEXT_PUBLIC_FEEDBACK_SERVICE_URL;

// The bottom bar covers the default corner below md; --bottombar-h is 0 above it.
const ABOVE_BOTTOM_BAR_CLASS =
  'bottom-[calc(var(--bottombar-h)+1rem)] sm:bottom-[calc(var(--bottombar-h)+1.5rem)]';

// Hidden when the URL is unset, e.g. in the demo deploy.
export const FeedbackWidget = () => {
  if (!FEEDBACK_SERVICE_URL) return null;
  return (
    <FeedbackButton
      serviceUrl={FEEDBACK_SERVICE_URL}
      app={FEEDBACK_APP.MOBILE_MANAGER}
      className={ABOVE_BOTTOM_BAR_CLASS}
    />
  );
};
