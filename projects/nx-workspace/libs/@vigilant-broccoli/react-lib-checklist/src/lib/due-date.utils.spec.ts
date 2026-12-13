import { formatDueDate } from './due-date.utils';

describe('formatDueDate', () => {
  // Google Tasks sends date-only values as UTC midnight; the suite runs in a zone west of UTC.
  it('renders a UTC-midnight due on the same calendar day', () => {
    expect(formatDueDate('2026-12-05T00:00:00.000Z')).toBe(
      new Date(2026, 11, 5).toLocaleDateString(),
    );
  });

  it('renders a bare YYYY-MM-DD the same way', () => {
    expect(formatDueDate('2026-12-05')).toBe(
      formatDueDate('2026-12-05T00:00:00.000Z'),
    );
  });

  it('keeps month and year boundaries', () => {
    expect(formatDueDate('2027-01-01T00:00:00.000Z')).toBe(
      new Date(2027, 0, 1).toLocaleDateString(),
    );
  });
});
