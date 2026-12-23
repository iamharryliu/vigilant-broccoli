'use client';

import { FEEDBACK_APP } from '@vigilant-broccoli/common-js';
import { FeedbackButton } from '@vigilant-broccoli/react-lib';

const FEEDBACK_SERVICE_URL = process.env.NEXT_PUBLIC_FEEDBACK_SERVICE_URL;

// Hidden when the URL is unset, e.g. in demo mode.
export const FeedbackWidget = () => {
  if (!FEEDBACK_SERVICE_URL) return null;
  return (
    <FeedbackButton
      serviceUrl={FEEDBACK_SERVICE_URL}
      app={FEEDBACK_APP.LOCAL_MANAGER}
    />
  );
};
