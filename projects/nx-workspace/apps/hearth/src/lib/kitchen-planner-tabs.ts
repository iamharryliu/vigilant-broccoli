export const KITCHEN_PLANNER_TAB_PARAM = 'tab';

export const MOBILE_TASKS_TAB = 'tasks';
export const MOBILE_IN_SEASON_TAB = 'in-season';
export const MOBILE_WHITEBOARD_TAB = 'whiteboard';
export const MOBILE_PROJECTS_TAB = 'projects';
export const MOBILE_CALENDAR_TAB = 'calendar';
export const MOBILE_ASSISTANT_TAB = 'assistant';

// Switched with a list selector, not their own tabs. Home and the kitchen
// planner share these; the kitchen planner opens on the grocery list.
export const HOME_TASKS_LIST = 'home-tasks';
export const KITCHEN_TASKS_LIST = 'kitchen-tasks';
export const GROCERY_LIST = 'grocery';
export const TASK_LISTS = [HOME_TASKS_LIST, KITCHEN_TASKS_LIST, GROCERY_LIST];

// The first tab is the default. Desktop folds the tasks and In Season into
// tabs beside the notes; mobile gives every section its own tab.
export const DESKTOP_KITCHEN_PLANNER_TABS = [
  MOBILE_TASKS_TAB,
  MOBILE_IN_SEASON_TAB,
];

export const MOBILE_KITCHEN_PLANNER_TABS = [
  MOBILE_TASKS_TAB,
  MOBILE_IN_SEASON_TAB,
  MOBILE_WHITEBOARD_TAB,
  MOBILE_PROJECTS_TAB,
  MOBILE_CALENDAR_TAB,
  MOBILE_ASSISTANT_TAB,
];

// Search targets: the Tasks tab is reached as any of its lists.
export const MOBILE_KITCHEN_PLANNER_LINKS = MOBILE_KITCHEN_PLANNER_TABS.flatMap(
  tab => (tab === MOBILE_TASKS_TAB ? TASK_LISTS : [tab]),
);

// Below the three-column layout's width the phone view replaces it, so the
// page has two designs rather than a third stacked one.
export const KITCHEN_PLANNER_COMPACT_QUERY = '(max-width: 1023px)';
