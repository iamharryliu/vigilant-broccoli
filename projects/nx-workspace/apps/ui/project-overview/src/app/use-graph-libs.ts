import { useEffect, useState } from 'react';
import { fetchGraphLibs } from './consts/libs';
import type { GraphProject } from './consts/projectGraph';

// `null` while loading; a failed fetch resolves to no libs.
export function useGraphLibs() {
  const [libs, setLibs] = useState<GraphProject[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchGraphLibs(controller.signal)
      .then(setLibs)
      .catch(() => {
        if (!controller.signal.aborted) setLibs([]);
      });
    return () => controller.abort();
  }, []);

  return libs;
}
