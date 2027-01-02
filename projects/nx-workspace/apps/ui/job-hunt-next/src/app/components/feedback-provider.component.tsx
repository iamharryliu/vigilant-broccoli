'use client';

import { ReactNode } from 'react';
import { FEEDBACK_APP } from '@vigilant-broccoli/common-js';
import { FeedbackProvider as SharedFeedbackProvider } from '@vigilant-broccoli/react-lib';

// Set only by the owner's container launcher; unset in the public image and the
// demo, which hides the sidebar's feedback row.
const FEEDBACK_SERVICE_URL = process.env.NEXT_PUBLIC_FEEDBACK_SERVICE_URL;

export const FeedbackProvider = ({ children }: { children: ReactNode }) => (
  <SharedFeedbackProvider
    serviceUrl={FEEDBACK_SERVICE_URL}
    app={FEEDBACK_APP.JOB_HUNT}
  >
    {children}
  </SharedFeedbackProvider>
);
