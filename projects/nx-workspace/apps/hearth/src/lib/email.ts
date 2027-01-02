// Domain labels exclude `.` so the match stays linear (CodeQL polynomial ReDoS).
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export const normalizeEmail = (email: unknown) =>
  String(email ?? '')
    .trim()
    .toLowerCase();
