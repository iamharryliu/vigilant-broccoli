'use client';

import { useEffect, useState } from 'react';
import { useIsMobile } from './use-is-mobile';

/**
 * `ready` waits for the client mount because `useIsMobile` starts as `false`
 * during SSR/first render. Render nothing until it is true so neither view
 * flashes or fetches before the choice is made.
 */
export const useMobileReady = (query?: string) => {
  const isMobile = useIsMobile(query);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  return { ready, isMobile };
};
