import { PROJECT_LINK } from '@harry/personal';

// Site zones; keep in sync with `vigilant_broccoli_domain`, `harryliu_dev_domain` and
// `cloud8skate_domain` in infrastructure/terraform/variables.tf.
const VB_APP_DOMAIN = 'vigilant-broccoli.app';
const HARRYLIU_DOMAIN = 'harryliu.dev';
const CLOUD8SKATE_DOMAIN = 'cloud8skate.com';

export const VB_APP_URL = {
  GAMES: { NAME: 'Games', URL: `https://games.${VB_APP_DOMAIN}/` },
  COMPONENT_LIBRARY: {
    NAME: 'Component Library',
    URL: `https://components.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-components.${VB_APP_DOMAIN}/`,
  },
  NOTEPAD: {
    NAME: 'Notepad',
    URL: `https://notepad.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-notepad.${VB_APP_DOMAIN}/`,
  },
  TEXT_TOOLS: {
    NAME: 'Text Tools',
    URL: `https://text-tools.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-text-tools.${VB_APP_DOMAIN}/`,
  },
  UTILITIES: {
    NAME: 'Utilities',
    URL: `https://utilities.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-utilities.${VB_APP_DOMAIN}/`,
  },
  WAITING_GAMES: {
    NAME: 'Waiting Games',
    URL: `https://waiting.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-waiting.${VB_APP_DOMAIN}/`,
  },
  BOOKMARKS: {
    NAME: 'Bookmarks',
    URL: `https://bookmarks.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-bookmarks.${VB_APP_DOMAIN}/`,
  },
  POMODORO: {
    NAME: 'Pomodoro',
    URL: `https://pomodoro.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-pomodoro.${VB_APP_DOMAIN}/`,
  },
  PHOTOGRAPHY: {
    NAME: 'Photography',
    URL: `https://photography.${HARRYLIU_DOMAIN}/`,
    STAGING_URL: `https://staging-photography.${HARRYLIU_DOMAIN}/`,
  },
  CALENDARS: {
    NAME: 'Calendars',
    URL: PROJECT_LINK.CALENDAR.URL,
    STAGING_URL: `https://staging-calendar.${HARRYLIU_DOMAIN}/`,
  },
  WEATHER: {
    NAME: 'Weather',
    URL: `https://weather.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-weather.${VB_APP_DOMAIN}/`,
  },
  TASKS: {
    NAME: 'Tasks',
    URL: `https://tasks.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-tasks.${VB_APP_DOMAIN}/`,
  },
  FIND_ME: {
    NAME: 'Find Me',
    URL: `https://findme.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-findme.${VB_APP_DOMAIN}/`,
  },
  WHITEBOARD: {
    NAME: 'Whiteboard',
    URL: `https://whiteboard.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-whiteboard.${VB_APP_DOMAIN}/`,
  },
  BALLOONO: {
    NAME: 'Balloono',
    URL: `https://balloono.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-balloono.${VB_APP_DOMAIN}/`,
  },
  GRAVITY_GUY: {
    NAME: 'Gravity Guy',
    URL: `https://gravity-guy.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-gravity-guy.${VB_APP_DOMAIN}/`,
  },
  DOCS: {
    NAME: 'Docs',
    URL: `https://docs.${HARRYLIU_DOMAIN}/`,
    STAGING_URL: `https://staging-docs.${HARRYLIU_DOMAIN}/`,
  },
  LEETCODE: {
    NAME: 'LeetCode',
    URL: `https://leetcode.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-leetcode.${VB_APP_DOMAIN}/`,
  },
  CONTEXT: {
    NAME: 'Agent Context',
    URL: `https://context.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-context.${VB_APP_DOMAIN}/`,
  },
  CLOUD_8_SKATE: {
    NAME: 'Cloud 8 Skate',
    URL: `https://${CLOUD8SKATE_DOMAIN}/`,
    STAGING_URL: `https://staging.${CLOUD8SKATE_DOMAIN}/`,
  },
  PERSONAL_WEBSITE: {
    NAME: 'harryliu.dev',
    URL: `https://${HARRYLIU_DOMAIN}/`,
    STAGING_URL: `https://staging.${HARRYLIU_DOMAIN}/`,
  },
  RESUME: {
    NAME: 'Resume',
    URL: `https://${HARRYLIU_DOMAIN}/resume`,
    STAGING_URL: `https://staging.${HARRYLIU_DOMAIN}/resume`,
  },
  HEARTH: {
    NAME: 'Hearth',
    URL: `https://hearth.${HARRYLIU_DOMAIN}/login`,
    STAGING_URL: `https://staging-hearth.${HARRYLIU_DOMAIN}/login`,
  },
  SERVICE_MANAGER: {
    NAME: 'Service Manager API',
    URL: `https://api.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-api.${VB_APP_DOMAIN}/`,
  },
  MEDIA_SERVICE: {
    NAME: 'Media Service API',
    URL: 'https://production-media-service.fly.dev/',
    STAGING_URL: 'https://staging-media-service.fly.dev/',
  },
  FEEDBACK_SERVICE: {
    NAME: 'Feedback Service API',
    URL: 'https://production-feedback-service.fly.dev/',
    STAGING_URL: 'https://staging-feedback-service.fly.dev/',
  },
  EMPLOYEE_HANDLER_DEMO: {
    NAME: 'Employee Handler Demo',
    URL: 'https://demo-employee-handler-ui.vercel.app/',
  },
  HEARTH_DEMO: {
    NAME: 'Hearth Demo',
    URL: 'https://demo-hearth.vercel.app/',
  },
  JOB_HUNT_DEMO: {
    NAME: 'Job Hunt Demo',
    URL: 'https://demo-job-hunt-next.vercel.app/',
  },
  OFFICE_PRESENCE_DEMO: {
    NAME: 'Office Presence Demo',
    URL: 'https://demo-office-presence-ui.pages.dev/',
  },
  OFFICE_PRESENCE_SERVICE_DEMO: {
    NAME: 'Office Presence Service Demo',
    URL: 'https://demo-office-presence-service.fly.dev/',
  },
  PHOTOGRAPHY_DEMO: {
    NAME: 'Photography Demo',
    URL: 'https://demo-photography-react.pages.dev/',
  },
  CAREER: {
    NAME: 'Career',
    URL: `https://career.${HARRYLIU_DOMAIN}/`,
  },
  PROJECT_OVERVIEW: {
    NAME: 'Project Overview',
    URL: `https://projects.${VB_APP_DOMAIN}/`,
    STAGING_URL: `https://staging-projects.${VB_APP_DOMAIN}/`,
  },
} as const;
