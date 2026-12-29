import { useEffect, useState } from 'react';
import { DEFAULT_TIME_ZONE } from '../constants/event-calendars';

// Resolved after mount so the server and first client render agree on any
// href built from it.
export const useBrowserTimeZone = () => {
  const [timeZone, setTimeZone] = useState<string>();

  useEffect(() => {
    setTimeZone(
      Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIME_ZONE,
    );
  }, []);

  return timeZone;
};
