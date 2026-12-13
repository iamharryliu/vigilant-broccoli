import {
  ChartColumn,
  Code,
  GitCommitHorizontal,
  GitPullRequest,
  History,
  LucideIcon,
} from 'lucide-react';
import { DotPaths } from '@vigilant-broccoli/react-lib';
import en from '../i18n/en.json';

type TranslationKey = DotPaths<typeof en>;

export const REPO_TIMELINE_URL = `${import.meta.env.BASE_URL}repo-timeline.json`;

export const TIMELINE_METRIC = {
  LINES_OF_CODE: 'linesOfCode',
  COMMITS: 'commits',
  PULL_REQUESTS: 'pullRequests',
} as const;
export type TimelineMetric =
  (typeof TIMELINE_METRIC)[keyof typeof TIMELINE_METRIC];

export const TIMELINE_GRANULARITY = {
  DAY: 'day',
  MONTH: 'month',
  YEAR: 'year',
} as const;
export type TimelineGranularity =
  (typeof TIMELINE_GRANULARITY)[keyof typeof TIMELINE_GRANULARITY];

export const TIMELINE_MODE = {
  TOTAL: 'total',
  PERIOD: 'period',
} as const;
export type TimelineMode = (typeof TIMELINE_MODE)[keyof typeof TIMELINE_MODE];

export const TIMELINE_MODE_OPTIONS: {
  value: TimelineMode;
  labelKey: TranslationKey;
}[] = [
  { value: TIMELINE_MODE.TOTAL, labelKey: 'REPO_TIMELINE_PAGE.MODE_TOTAL' },
  { value: TIMELINE_MODE.PERIOD, labelKey: 'REPO_TIMELINE_PAGE.MODE_PERIOD' },
];

export const TIMELINE_VIEW = {
  GRAPH: 'graph',
  TIMELINE: 'timeline',
} as const;
export type TimelineView = (typeof TIMELINE_VIEW)[keyof typeof TIMELINE_VIEW];

export const TIMELINE_VIEW_OPTIONS: {
  value: TimelineView;
  labelKey: TranslationKey;
  Icon: LucideIcon;
}[] = [
  {
    value: TIMELINE_VIEW.GRAPH,
    labelKey: 'REPO_TIMELINE_PAGE.VIEW_GRAPH',
    Icon: ChartColumn,
  },
  {
    value: TIMELINE_VIEW.TIMELINE,
    labelKey: 'REPO_TIMELINE_PAGE.VIEW_TIMELINE',
    Icon: History,
  },
];

export const TIMELINE_METRIC_OPTIONS: {
  value: TimelineMetric;
  labelKey: TranslationKey;
  Icon: LucideIcon;
}[] = [
  {
    value: TIMELINE_METRIC.LINES_OF_CODE,
    labelKey: 'REPO_TIMELINE_PAGE.METRIC_LINES_OF_CODE',
    Icon: Code,
  },
  {
    value: TIMELINE_METRIC.COMMITS,
    labelKey: 'REPO_TIMELINE_PAGE.METRIC_COMMITS',
    Icon: GitCommitHorizontal,
  },
  {
    value: TIMELINE_METRIC.PULL_REQUESTS,
    labelKey: 'REPO_TIMELINE_PAGE.METRIC_PULL_REQUESTS',
    Icon: GitPullRequest,
  },
];

export const TIMELINE_RANGE = {
  WEEK_1: '1W',
  MONTH_1: '1M',
  MONTH_3: '3M',
  MONTH_6: '6M',
  YTD: 'YTD',
  YEAR_1: '1Y',
  YEAR_2: '2Y',
  ALL: 'ALL',
} as const;
export type TimelineRange =
  (typeof TIMELINE_RANGE)[keyof typeof TIMELINE_RANGE];

export const TIMELINE_RANGE_OPTIONS: {
  value: TimelineRange;
  labelKey: TranslationKey;
}[] = [
  { value: TIMELINE_RANGE.WEEK_1, labelKey: 'REPO_TIMELINE_PAGE.RANGE_1W' },
  { value: TIMELINE_RANGE.MONTH_1, labelKey: 'REPO_TIMELINE_PAGE.RANGE_1M' },
  { value: TIMELINE_RANGE.MONTH_3, labelKey: 'REPO_TIMELINE_PAGE.RANGE_3M' },
  { value: TIMELINE_RANGE.MONTH_6, labelKey: 'REPO_TIMELINE_PAGE.RANGE_6M' },
  { value: TIMELINE_RANGE.YTD, labelKey: 'REPO_TIMELINE_PAGE.RANGE_YTD' },
  { value: TIMELINE_RANGE.YEAR_1, labelKey: 'REPO_TIMELINE_PAGE.RANGE_1Y' },
  { value: TIMELINE_RANGE.YEAR_2, labelKey: 'REPO_TIMELINE_PAGE.RANGE_2Y' },
  { value: TIMELINE_RANGE.ALL, labelKey: 'REPO_TIMELINE_PAGE.RANGE_ALL' },
];

export const TIMELINE_GRANULARITY_OPTIONS: {
  value: TimelineGranularity;
  labelKey: TranslationKey;
}[] = [
  {
    value: TIMELINE_GRANULARITY.DAY,
    labelKey: 'REPO_TIMELINE_PAGE.GRANULARITY_DAY',
  },
  {
    value: TIMELINE_GRANULARITY.MONTH,
    labelKey: 'REPO_TIMELINE_PAGE.GRANULARITY_MONTH',
  },
  {
    value: TIMELINE_GRANULARITY.YEAR,
    labelKey: 'REPO_TIMELINE_PAGE.GRANULARITY_YEAR',
  },
];

type RawDay = [
  date: string,
  commits: number,
  pullRequests: number,
  added: number,
  deleted: number,
];

export interface RepoTimelineData {
  days: RawDay[];
}

export interface TimelineBucket {
  key: string;
  commits: number;
  pullRequests: number;
  linesOfCode: number;
  periodCommits: number;
  periodPullRequests: number;
  linesAdded: number;
  linesDeleted: number;
}

// Per-period lines is churn (added + deleted) rather than net change, which
// can be negative and would break the zero-based bar scale.
export const getBucketValue = (
  bucket: TimelineBucket,
  metric: TimelineMetric,
  mode: TimelineMode,
): number => {
  if (mode === TIMELINE_MODE.TOTAL) return bucket[metric];
  if (metric === TIMELINE_METRIC.COMMITS) return bucket.periodCommits;
  if (metric === TIMELINE_METRIC.PULL_REQUESTS)
    return bucket.periodPullRequests;
  return bucket.linesAdded + bucket.linesDeleted;
};

export const DAY_KEY_LENGTH = 10;
const MONTH_KEY_LENGTH = 7;
const YEAR_KEY_LENGTH = 4;
const MONTH_KEY_START = YEAR_KEY_LENGTH + 1;

export const toYearKey = (key: string) => key.slice(0, YEAR_KEY_LENGTH);
export const toMonthNumber = (key: string) =>
  key.slice(MONTH_KEY_START, MONTH_KEY_LENGTH);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const toDayKey = (date: Date) => date.toISOString().slice(0, DAY_KEY_LENGTH);

const listDayKeys = (first: string, last: string) => {
  const keys: string[] = [];
  const end = new Date(last).getTime();
  for (let t = new Date(first).getTime(); t <= end; t += MS_PER_DAY) {
    keys.push(toDayKey(new Date(t)));
  }
  return keys;
};

const toBucketKey = (dayKey: string, granularity: TimelineGranularity) => {
  if (granularity === TIMELINE_GRANULARITY.YEAR) return toYearKey(dayKey);
  if (granularity === TIMELINE_GRANULARITY.MONTH)
    return dayKey.slice(0, MONTH_KEY_LENGTH);
  return dayKey;
};

export const buildTimeline = (
  data: RepoTimelineData,
  granularity: TimelineGranularity,
): TimelineBucket[] => {
  if (data.days.length === 0) return [];

  const statsByDay = new Map(data.days.map(day => [day[0], day]));
  const lastRecordedDay = data.days[data.days.length - 1][0];
  const today = toDayKey(new Date());
  const lastDay = lastRecordedDay > today ? lastRecordedDay : today;

  const buckets: TimelineBucket[] = [];
  let linesOfCode = 0;
  let commitTotal = 0;
  let pullRequestTotal = 0;

  listDayKeys(data.days[0][0], lastDay).forEach(dayKey => {
    const key = toBucketKey(dayKey, granularity);
    let bucket = buckets[buckets.length - 1];
    if (!bucket || bucket.key !== key) {
      bucket = {
        key,
        commits: commitTotal,
        pullRequests: pullRequestTotal,
        linesOfCode,
        periodCommits: 0,
        periodPullRequests: 0,
        linesAdded: 0,
        linesDeleted: 0,
      };
      buckets.push(bucket);
    }

    const day = statsByDay.get(dayKey);
    if (!day) return;
    const [, commits, pullRequests, added, deleted] = day;
    bucket.periodCommits += commits;
    bucket.periodPullRequests += pullRequests;
    bucket.linesAdded += added;
    bucket.linesDeleted += deleted;
    commitTotal += commits;
    pullRequestTotal += pullRequests;
    linesOfCode += added - deleted;
    bucket.commits = commitTotal;
    bucket.pullRequests = pullRequestTotal;
    bucket.linesOfCode = linesOfCode;
  });

  return buckets;
};

const RANGE_DAYS: Partial<Record<TimelineRange, number>> = {
  [TIMELINE_RANGE.WEEK_1]: 7,
  [TIMELINE_RANGE.MONTH_1]: 30,
  [TIMELINE_RANGE.MONTH_3]: 90,
  [TIMELINE_RANGE.MONTH_6]: 182,
  [TIMELINE_RANGE.YEAR_1]: 365,
  [TIMELINE_RANGE.YEAR_2]: 730,
};

export const getGraphWindowSize = (
  range: TimelineRange,
  bucketCount: number,
): number => {
  if (bucketCount === 0) return 0;
  if (range === TIMELINE_RANGE.ALL) return bucketCount;
  if (range === TIMELINE_RANGE.YTD) {
    const now = new Date();
    const startOfYear = Date.UTC(now.getUTCFullYear(), 0, 1);
    const daysElapsed =
      Math.floor((now.getTime() - startOfYear) / MS_PER_DAY) + 1;
    return Math.min(bucketCount, Math.max(1, daysElapsed));
  }
  return Math.min(bucketCount, RANGE_DAYS[range] ?? bucketCount);
};

const NICE_STEPS = [1, 2, 2.5, 5, 10];
const TICK_COUNT = 4;

export const toNiceTicks = (min: number, max: number): number[] => {
  if (max <= min) {
    const base = Math.max(0, Math.floor(min));
    return [base, base + 1];
  }
  const rawStep = (max - min) / TICK_COUNT;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    (NICE_STEPS.find(s => s * magnitude >= rawStep) ?? 10) * magnitude;
  const niceMin = Math.max(0, Math.floor(min / step) * step);
  const ticks = [niceMin];
  while (ticks[ticks.length - 1] < max) {
    ticks.push(ticks[ticks.length - 1] + step);
  }
  return ticks;
};
