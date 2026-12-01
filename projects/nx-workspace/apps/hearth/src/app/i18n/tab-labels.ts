import type { useTranslation } from './index';

type Translate = ReturnType<typeof useTranslation>['t'];

// Tab ids are shared across the tab sets (`calendar` is the same label in
// Home, the kitchen planner and its mobile view), so one map serves them all.
export const TAB_LABEL_KEYS: Record<string, Parameters<Translate>[0]> = {
  whiteboard: 'TABS.WHITEBOARD',
  tasks: 'TABS.TASKS',
  calendar: 'TABS.CALENDAR',
  planner: 'TABS.PLANNER',
  recipes: 'TABS.RECIPES',
  lists: 'TABS.LISTS',
  grocery: 'TABS.GROCERY_LIST',
  chores: 'TABS.KITCHEN_CHORES',
  'in-season': 'TABS.IN_SEASON',
  projects: 'TABS.PROJECTS',
  assistant: 'TABS.ASSISTANT',
  activities: 'TABS.ACTIVITIES',
  events: 'TABS.EVENTS',
  'storage-areas': 'TABS.STORAGE_AREAS',
  rooms: 'TABS.ROOMS',
  leisure: 'TABS.LEISURE',
  meals: 'TABS.MEALS',
  resources: 'TABS.RESOURCES',
  rules: 'TABS.RULES',
  recurring: 'TABS.RECURRING_TASKS',
  import: 'TABS.IMPORT',
  export: 'TABS.EXPORT',
  general: 'HOME_SETTINGS.TABS.GENERAL',
  members: 'HOME_SETTINGS.TABS.MEMBERS',
  data: 'HOME_SETTINGS.TABS.DATA',
};
