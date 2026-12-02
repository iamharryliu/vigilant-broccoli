/** Runs `run` unless one for the same key is still pending; the key is free again once it settles. */
export const createInFlightGuard = () => {
  const active = new Set<string>();
  return async (key: string, run: () => Promise<void>) => {
    if (active.has(key)) return;
    active.add(key);
    try {
      await run();
    } finally {
      active.delete(key);
    }
  };
};
