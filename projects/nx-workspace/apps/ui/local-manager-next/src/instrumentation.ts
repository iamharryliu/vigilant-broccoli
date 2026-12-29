// Next inlines NEXT_RUNTIME, so the edge build drops this branch; an early
// return instead leaves the Node-only import in the edge bundle and webpack
// fails on it.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./instrumentation-node');
  }
}
