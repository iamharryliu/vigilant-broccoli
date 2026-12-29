import { setDefaultAutoSelectFamilyAttemptTimeout } from 'net';

// Node's fetch gives each resolved address 250ms to connect before trying the
// next one, so on a slow network (hotel or mobile Wi-Fi, no IPv6) every
// attempt times out and the request fails with "fetch failed" (ETIMEDOUT)
// while curl to the same host succeeds. Event-calendar syncs hit this first.
const CONNECT_ATTEMPT_TIMEOUT_MS = 5000;

setDefaultAutoSelectFamilyAttemptTimeout(CONNECT_ATTEMPT_TIMEOUT_MS);
