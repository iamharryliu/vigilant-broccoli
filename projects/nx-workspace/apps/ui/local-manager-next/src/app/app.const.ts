import { OPEN_TYPE } from '@vigilant-broccoli/common-js';
import en from './i18n/en.json';

type NextNavRoute = {
  path: string;
  title: string;
};

type ExtendedNavRoute = {
  title: string;
  path?: string;
  children?: NextNavRoute[];
};

export const SIDEBAR_ROUTE = {
  INDEX: {
    title: 'Home',
    path: '/',
  },
  KANBAN: {
    title: 'Kanban',
    path: '/kanban',
  },
  DEV_DASHBOARD: {
    title: 'Dev Dashboard',
    path: '/dev-dashboard',
  },
  CHATBOT: {
    title: 'Chatbot',
    path: '/chatbot',
  },
  CMS: {
    title: 'CMS',
    path: '/cms',
  },
  PHOTOGRAPHY: {
    title: 'Photography',
    path: '/photography',
  },
  KNOWLEDGE_BASE: {
    title: 'Knowledge Base',
    path: '/knowledge-base',
  },
  MUSIC: {
    title: 'Music',
    path: '/music',
  },
  DOCS: {
    title: 'Docs',
    path: '/docs',
  },
  HARDWARE: {
    title: 'Hardware',
    path: '/hardware',
  },
  NETWORK_AUDIT: {
    title: 'Network Audit',
    path: '/network-audit',
  },
  JOB_HUNT: {
    title: 'Job Hunt',
    path: '/job-hunt',
  },
  STATUS: {
    title: en.STATUS.TITLE,
    path: '/status',
  },
  NEWSPAPER: {
    title: 'Newspaper',
    path: '/newspaper',
  },
  BACKGROUND_TASKS: {
    title: 'Background Tasks',
    path: '/background-tasks',
  },
  TICKETS: {
    title: 'Tickets',
    path: '/tickets',
  },
  NOTEPAD: {
    title: 'Notepad',
    path: '/notepad',
  },
} satisfies Record<string, ExtendedNavRoute>;

export const APP_NAME = 'Local Manager Next';

export const PAGE_TITLE = {
  SETTINGS: 'Settings',
  LOGIN: 'Login',
  AUTH_CALLBACK: 'Signing In',
} as const;

const APP_ROUTE_SUBGROUP = 'local-manager-next';

export const VIGILANT_BROCCOLI_ROOT_PATH = '~/vigilant-broccoli';

export const APP_ROUTE_QUICK_LINKS = (
  Object.values(SIDEBAR_ROUTE) as ExtendedNavRoute[]
).flatMap(route => {
  if (route.children) {
    return route.children.map(child => ({
      label: child.title,
      target: child.path,
      type: OPEN_TYPE.INTERNAL,
      subgroup: APP_ROUTE_SUBGROUP,
    }));
  }
  if (route.path) {
    return [
      {
        label: route.title,
        target: route.path,
        type: OPEN_TYPE.INTERNAL,
        subgroup: APP_ROUTE_SUBGROUP,
      },
    ];
  }
  return [];
});
