export const KITCHEN_PLANNER_TAB_PARAM = 'tab';

export const PLANNER_TAB = 'planner';
export const RECIPES_TAB = 'recipes';
export const CALENDAR_TAB = 'calendar';

export const MOBILE_LISTS_TAB = 'lists';
export const MOBILE_IN_SEASON_TAB = 'in-season';
export const MOBILE_WHITEBOARD_TAB = 'whiteboard';
export const MOBILE_PROJECTS_TAB = 'projects';
export const MOBILE_CALENDAR_TAB = 'calendar';
export const MOBILE_ASSISTANT_TAB = 'assistant';

// Switched with a list selector inside the Lists tab, not their own tabs.
export const GROCERY_LIST = 'grocery';
export const CHORES_LIST = 'chores';
export const MOBILE_KITCHEN_LISTS = [GROCERY_LIST, CHORES_LIST];

// The first tab is the default. Mobile splits the planner column into
// per-list tabs, so the id sets differ by device.
export const DESKTOP_KITCHEN_PLANNER_TABS = [
  PLANNER_TAB,
  RECIPES_TAB,
  CALENDAR_TAB,
];

export const MOBILE_KITCHEN_PLANNER_TABS = [
  MOBILE_LISTS_TAB,
  MOBILE_IN_SEASON_TAB,
  MOBILE_WHITEBOARD_TAB,
  MOBILE_PROJECTS_TAB,
  MOBILE_CALENDAR_TAB,
  MOBILE_ASSISTANT_TAB,
];

// Search targets: the Lists tab is reached as either of its lists.
export const MOBILE_KITCHEN_PLANNER_LINKS = MOBILE_KITCHEN_PLANNER_TABS.flatMap(
  tab => (tab === MOBILE_LISTS_TAB ? MOBILE_KITCHEN_LISTS : [tab]),
);

// Desktop and Home keep Projects in the list selector; mobile gives it a tab.
export const PROJECTS_LIST = 'projects';
export const KITCHEN_LISTS = [GROCERY_LIST, CHORES_LIST, PROJECTS_LIST];

// Below the three-column layout's width the phone view replaces it, so the
// page has two designs rather than a third stacked one.
export const KITCHEN_PLANNER_COMPACT_QUERY = '(max-width: 1023px)';
