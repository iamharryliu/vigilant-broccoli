import { ROUTES } from './routes';

// Keep in sync with DEV_SANDBOX_LINK in `app.consts.ts`; `proxy.ts` hides
// these in production builds, so the nav entry alone is not enough.
export const DEV_SANDBOX_ROUTE_PREFIXES: string[] = [
  ROUTES.ACTIVITY_PLANNER,
  ROUTES.CALENDAR,
  ROUTES.DOCS,
  ROUTES.HOUSEHOLD_RULES,
  ROUTES.KITCHEN_EVENTS,
  ROUTES.KITCHEN_PROJECTS,
  ROUTES.LEISURE,
  ROUTES.MASTER_LIST,
  ROUTES.PRICE_TRACKER,
  ROUTES.PROJECTS,
  ROUTES.RECEIPTS,
  ROUTES.RECIPES,
  ROUTES.RESOURCES,
];

export const isDevSandboxPath = (pathname: string): boolean =>
  DEV_SANDBOX_ROUTE_PREFIXES.some(
    prefix => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
