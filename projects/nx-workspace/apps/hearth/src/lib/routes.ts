import { HOME_SETTINGS_TAB_PARAM } from './home-settings-tabs';
import { ACTIVITY_PLANNER_TAB_PARAM } from './activity-planner-tabs';
import { HOME_TAB_PARAM } from './home-tabs';
import { KITCHEN_PLANNER_TAB_PARAM } from './kitchen-planner-tabs';
import { WHERE_IS_TAB_PARAM } from './where-is-tabs';

export const WHERE_IS_ITEM_PARAM = 'item';
export const WHERE_IS_ENDPOINT = '/api/storage-manager';
export const WHERE_IS_ROOMS_ENDPOINT = '/api/storage-manager/rooms';
export const WHERE_IS_NOTES_ENDPOINT = '/api/storage-manager/notes';

export const ROUTES = {
  HOME: '/',
  ADMIN: '/admin',
  HOME_TAB: (tab: string) => `/?${HOME_TAB_PARAM}=${tab}`,
  LOGIN: '/login',
  SIGNUP: '/signup',
  HOMES: '/homes',
  HOME_DETAIL: (id: string | number) => `/homes/${id}`,
  JOIN: (token: string) => `/join/${encodeURIComponent(token)}`,
  WHERE_IS: '/storage-manager',
  WHERE_IS_DETAIL: (id: string) => `/storage-manager/${id}`,
  WHERE_IS_TAB: (tab: string) =>
    `/storage-manager?${WHERE_IS_TAB_PARAM}=${tab}`,
  WHERE_IS_DASHBOARD_ITEM: (id: string) =>
    `/storage-manager?${WHERE_IS_ITEM_PARAM}=${id}`,
  LOCATOR: '/locator',
  AUTH_CALLBACK: '/auth/callback',
  CALENDAR: '/calendar',
  MASTER_LIST: '/master-list',
  OVERALL_CALENDAR: '/calendar/overall',
  HOME_CALENDAR: (id: string | number) => `/homes/${id}/calendar`,
  LEISURE_DETAIL: (id: string) => `/leisure/${id}`,
  ACTIVITY_PLANNER: '/activity-planner',
  LEISURE: '/leisure',
  ACTIVITY_PLANNER_TAB: (tab: string) =>
    `/activity-planner?${ACTIVITY_PLANNER_TAB_PARAM}=${tab}`,
  RESOURCES: '/resources',
  RESOURCES_DETAIL: (id: string) => `/resources/${id}`,
  HOUSEHOLD_RULES: '/household-rules',
  HOUSEHOLD_RULES_DETAIL: (id: string) => `/household-rules/${id}`,
  WHITEBOARD: '/whiteboard',
  TASKS: '/tasks',
  PRICE_TRACKER: '/price-tracker',
  PRICE_TRACKER_DETAIL: (id: string) => `/price-tracker/${id}`,
  RECIPES: '/recipes',
  KITCHEN_EVENTS: '/kitchen-events',
  KITCHEN_PROJECTS: '/kitchen-projects',
  RECEIPTS: '/receipts',
  RECEIPTS_DETAIL: (id: string) => `/receipts/${id}`,
  PROJECTS: '/projects',
  PROJECTS_DETAIL: (id: string) => `/projects/${id}`,
  MEALS_DETAIL: (id: string) => `/meals/${id}`,
  KITCHEN_PLANNER: '/kitchen-planner',
  KITCHEN_PLANNER_TAB: (tab: string) =>
    `/kitchen-planner?${KITCHEN_PLANNER_TAB_PARAM}=${tab}`,
  DOCS: '/docs',
  DOCS_DETAIL: (id: string) => `/docs/${id}`,
  HOME_SETTINGS: '/home-settings',
  HOME_SETTINGS_TAB: (tab: string) =>
    `/home-settings?${HOME_SETTINGS_TAB_PARAM}=${tab}`,
  USER_SETTINGS: '/user-settings',
  USER_SETTINGS_SECTION: (section: string) => `/user-settings#${section}`,
} as const;
