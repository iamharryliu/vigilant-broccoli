import {
  JOB_POSTINGS_PROGRESS_STATE,
  type JobPostingsBookmarkletProgress,
} from '@vigilant-broccoli/job-application-bookmarklet';
import { CAPTURE_PROGRESS_EVENT } from '../constants/saved-postings';

// A bookmarklet whose tab was closed mid-scan never sends `done`, so progress
// expires when no update arrives for this long.
const PROGRESS_STALE_MS = 60000;

// Module state, not React state: the sidebar receives the messages on every
// page, while the Job postings page that shows them may mount later.
let current: JobPostingsBookmarkletProgress | null = null;
let staleTimer: ReturnType<typeof setTimeout> | undefined;

// The last finished scan, kept until dismissed so the user can compare saved
// against opened cards after the scan ends.
let finished: JobPostingsBookmarkletProgress | null = null;

// Urls the current or last scan stored for the first time; the page counts how
// many of them fit its filters.
let newUrls = new Set<string>();

export const getNewPostingUrls = () => newUrls;

export const recordNewPostings = (urls: string[]) => {
  newUrls = new Set([...newUrls, ...urls]);
  window.dispatchEvent(new Event(CAPTURE_PROGRESS_EVENT));
};

export const getCaptureProgress = () => current;

export const getFinishedCapture = () => finished;

export const dismissFinishedCapture = () => {
  finished = null;
  window.dispatchEvent(new Event(CAPTURE_PROGRESS_EVENT));
};

export const setCaptureProgress = (
  progress: JobPostingsBookmarkletProgress,
) => {
  clearTimeout(staleTimer);
  if (!current) newUrls = new Set();
  const isDone = progress.state === JOB_POSTINGS_PROGRESS_STATE.DONE;
  current = isDone ? null : progress;
  finished = isDone ? progress : null;
  if (current) staleTimer = setTimeout(clearProgress, PROGRESS_STALE_MS);
  window.dispatchEvent(new Event(CAPTURE_PROGRESS_EVENT));
};

const clearProgress = () => {
  current = null;
  window.dispatchEvent(new Event(CAPTURE_PROGRESS_EVENT));
};
