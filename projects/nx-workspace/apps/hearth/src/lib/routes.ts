import { HOME_SETTINGS_TAB_PARAM } from './home-settings-tabs';
import { HOME_TAB_PARAM } from './home-tabs';

export const WHERE_IS_ITEM_PARAM = 'item';
export const WHERE_IS_ENDPOINT = '/api/where-is';
export const WHERE_IS_ROOMS_ENDPOINT = '/api/where-is/rooms';

export const ROUTES = {
  HOME: '/',
  HOME_TAB: (tab: string) => `/?${HOME_TAB_PARAM}=${tab}`,
  LOGIN: '/login',
  SIGNUP: '/signup',
  HOMES: '/homes',
  HOME_DETAIL: (id: string | number) => `/homes/${id}`,
  JOIN: (token: string) => `/join/${encodeURIComponent(token)}`,
  WHERE_IS: '/where-is',
  WHERE_IS_DETAIL: (id: string) => `/where-is/${id}`,
  WHERE_IS_DASHBOARD_ITEM: (id: string) =>
    `/where-is?${WHERE_IS_ITEM_PARAM}=${id}`,
  LOCATOR: '/locator',
  AUTH_CALLBACK: '/auth/callback',
  CALENDAR: '/calendar',
  MASTER_LIST: '/master-list',
  OVERALL_CALENDAR: '/calendar/overall',
  HOME_CALENDAR: (id: string | number) => `/homes/${id}/calendar`,
  LEISURE_DETAIL: (id: string) => `/leisure/${id}`,
  ACTIVITY_PLANNER: '/activity-planner',
  RESOURCES: '/resources',
  RESOURCES_DETAIL: (id: string) => `/resources/${id}`,
  HOUSEHOLD_RULES: '/household-rules',
  HOUSEHOLD_RULES_DETAIL: (id: string) => `/household-rules/${id}`,
  WHITEBOARD: '/whiteboard',
  TASKS: '/tasks',
  PRICE_TRACKER: '/price-tracker',
  PRICE_TRACKER_DETAIL: (id: string) => `/price-tracker/${id}`,
  RECEIPTS: '/receipts',
  RECEIPTS_DETAIL: (id: string) => `/receipts/${id}`,
  GROCERY: '/grocery',
  IN_SEASON: '/in-season',
  KITCHEN_CHORES: '/kitchen-chores',
  KITCHEN_NOTES: '/kitchen-notes',
  KITCHEN_PROJECTS: '/kitchen-projects',
  PROJECTS: '/projects',
  PROJECTS_DETAIL: (id: string) => `/projects/${id}`,
  MEALS_DETAIL: (id: string) => `/meals/${id}`,
  KITCHEN_PLANNER: '/kitchen-planner',
  FOOD_CHAT: '/food-chat',
  FOOD_CALENDAR: '/food-calendar',
  DOCS: '/docs',
  DOCS_DETAIL: (id: string) => `/docs/${id}`,
  HOME_SETTINGS: '/home-settings',
  HOME_SETTINGS_TAB: (tab: string) =>
    `/home-settings?${HOME_SETTINGS_TAB_PARAM}=${tab}`,
  USER_SETTINGS: '/user-settings',
} as const;
