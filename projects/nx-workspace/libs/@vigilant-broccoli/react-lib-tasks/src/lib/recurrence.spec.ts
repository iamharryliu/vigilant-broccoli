import {
  getPendingOccurrenceDate,
  occursOn,
  toDateKey,
  type TaskSchedule,
} from './recurrence';

const day = (key: string) => new Date(`${key}T09:00:00`);
const nextDay = (key: string) => {
  const date = day(key);
  date.setDate(date.getDate() + 1);
  return toDateKey(date);
};

const DAILY: TaskSchedule = { days: [0, 1, 2, 3, 4, 5, 6] };
const MON_WED_FRI: TaskSchedule = { days: [1, 3, 5] };

describe('getPendingOccurrenceDate', () => {
  describe('daily', () => {
    it('is pending on the day it starts', () => {
      expect(
        getPendingOccurrenceDate(DAILY, '2026-12-02', day('2026-12-02')),
      ).toBe('2026-12-02');
    });

    it('hides for the rest of the day once completed, until the next day', () => {
      const from = nextDay('2026-12-02');
      expect(
        getPendingOccurrenceDate(DAILY, from, new Date('2026-12-02T23:59:00')),
      ).toBeNull();
      expect(
        getPendingOccurrenceDate(DAILY, from, new Date('2026-12-03T00:00:00')),
      ).toBe('2026-12-03');
    });

    it('shows one carried-over instance after skipped days', () => {
      expect(
        getPendingOccurrenceDate(DAILY, '2026-12-03', day('2026-12-08')),
      ).toBe('2026-12-03');
    });

    it('is pending again the day after catching up', () => {
      const from = nextDay('2026-12-08');
      expect(
        getPendingOccurrenceDate(DAILY, from, day('2026-12-08')),
      ).toBeNull();
      expect(getPendingOccurrenceDate(DAILY, from, day('2026-12-09'))).toBe(
        '2026-12-09',
      );
    });

    it('reappears across the US DST start', () => {
      expect(
        getPendingOccurrenceDate(DAILY, '2027-03-14', day('2027-03-14')),
      ).toBe('2027-03-14');
    });
  });

  describe('Mon/Wed/Fri', () => {
    it('is hidden on days between occurrences', () => {
      expect(
        getPendingOccurrenceDate(MON_WED_FRI, '2026-12-03', day('2026-12-03')),
      ).toBeNull();
    });

    it('carries an unchecked Friday over the weekend', () => {
      expect(
        getPendingOccurrenceDate(MON_WED_FRI, '2026-12-03', day('2026-12-06')),
      ).toBe('2026-12-04');
    });

    it('skips to the next scheduled day after a late completion', () => {
      const from = nextDay('2026-12-07');
      expect(
        getPendingOccurrenceDate(MON_WED_FRI, from, day('2026-12-08')),
      ).toBeNull();
      expect(
        getPendingOccurrenceDate(MON_WED_FRI, from, day('2026-12-09')),
      ).toBe('2026-12-09');
    });
  });

  describe('one-time date', () => {
    const once: TaskSchedule = { days: [], onceDate: '2026-12-12' };

    it('is hidden before its date', () => {
      expect(
        getPendingOccurrenceDate(once, '2026-12-10', day('2026-12-11')),
      ).toBeNull();
    });

    it('is pending on its date and stays pending afterwards', () => {
      expect(
        getPendingOccurrenceDate(once, '2026-12-10', day('2026-12-12')),
      ).toBe('2026-12-12');
      expect(
        getPendingOccurrenceDate(once, '2026-12-10', day('2026-12-15')),
      ).toBe('2026-12-12');
    });

    it('is gone once completion moves the start past its date', () => {
      expect(
        getPendingOccurrenceDate(once, '2026-12-16', day('2026-12-16')),
      ).toBeNull();
    });
  });

  it('is hidden when the start is in the future', () => {
    expect(
      getPendingOccurrenceDate(DAILY, '2026-12-10', day('2026-12-09')),
    ).toBeNull();
  });
});

describe('occursOn', () => {
  it('clamps a monthly 31st to the last day of a short month', () => {
    const schedule: TaskSchedule = { days: [], monthlyDates: [31] };
    expect(occursOn(schedule, new Date(2027, 1, 28))).toBe(true);
    expect(occursOn(schedule, new Date(2027, 1, 27))).toBe(false);
  });

  it('puts Feb 29 on Feb 28 in common years for an annual date', () => {
    const schedule: TaskSchedule = { days: [], annualDate: '02-29' };
    expect(occursOn(schedule, new Date(2027, 1, 28))).toBe(true);
    expect(occursOn(schedule, new Date(2028, 1, 29))).toBe(true);
  });
});
