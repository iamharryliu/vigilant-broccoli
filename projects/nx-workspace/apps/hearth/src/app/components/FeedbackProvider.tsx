'use client';

import { ReactNode } from 'react';
import { FEEDBACK_APP } from '@vigilant-broccoli/common-js';
import { FeedbackProvider as SharedFeedbackProvider } from '@vigilant-broccoli/react-lib';

// Unset in the demo deploy, which hides the sidebar's feedback row.
const FEEDBACK_SERVICE_URL = process.env.NEXT_PUBLIC_FEEDBACK_SERVICE_URL;

export default function FeedbackProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <SharedFeedbackProvider
      serviceUrl={FEEDBACK_SERVICE_URL}
      app={FEEDBACK_APP.HEARTH}
    >
      {children}
    </SharedFeedbackProvider>
  );
}
