# Text Tools UI Agent Context

## Nuances

- `public/_headers` limits framing to the hosts local-manager-next's `src/proxy.ts` allowlist accepts (`https://manager.vigilant-broccoli.internal` and the `localhost`/`127.0.0.1` ports 1337 and 3000); a host missing here leaves the Dev Dashboard Text Tools tab blank. Add a new manager host there and in that allowlist, not as an X-Frame-Options header, which cannot name an origin.
