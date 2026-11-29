export const HOME_TAB_PARAM = 'tab';

export const WHITEBOARD_TAB = 'whiteboard';
export const TASKS_TAB = 'tasks';
export const CALENDAR_TAB = 'calendar';

// The first tab is the default. Desktop keeps the calendar beside the tabs;
// mobile folds it in as a tab so the page fits one column.
export const DESKTOP_HOME_TABS = [WHITEBOARD_TAB, TASKS_TAB];
export const MOBILE_HOME_TABS = [TASKS_TAB, WHITEBOARD_TAB, CALENDAR_TAB];

export const HOME_TAB_LABELS: Record<string, string> = {
  [WHITEBOARD_TAB]: 'Whiteboard',
  [TASKS_TAB]: 'Tasks',
  [CALENDAR_TAB]: 'Calendar',
};
