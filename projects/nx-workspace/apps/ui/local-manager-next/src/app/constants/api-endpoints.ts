export const API_ENDPOINTS = {
  SHELL_EXECUTE: '/api/shell/execute',

  NEWSPAPER: '/api/newspaper',

  JOURNAL_CONTACTS: '/api/journal-contacts',

  LOCAL_SERVICES: '/api/local-services',

  API_KEYS: '/api/api-keys',

  LOCAL_MACHINE: '/api/local-machine',

  GOOGLE_TOKEN: '/api/auth/google-token',

  FEEDBACK_TICKETS: '/api/feedback-tickets',
  feedbackTicket: (id: string) => `/api/feedback-tickets/${id}`,
  FEEDBACK_TICKET_SOLVE_OPTIONS: '/api/feedback-tickets/solve-options',
  feedbackTicketSolve: (id: string) => `/api/feedback-tickets/${id}/solve`,
  feedbackTicketRefresh: (id: string) => `/api/feedback-tickets/${id}/refresh`,

  TASKS: '/api/tasks',
  TASKS_LISTS: '/api/tasks/lists',
  TASKS_MOVE: '/api/tasks/move',
  TASKS_PARSE_TEXT: '/api/tasks/parse-text',

  CALENDAR_EVENTS: '/api/calendar/events',
  EVENT_CALENDARS: '/api/event-calendars',
  eventCalendarShare: (id: string) => `/api/event-calendars/${id}/share`,

  EMAIL_SIGNATURES: '/api/email-signatures',
  EMAIL_SIGNATURE_PROFILE: '/api/email-signature-profile',
  emailSignature: (id: string) => `/api/email-signatures/${id}`,
  emailSignatureSelect: (id: string) => `/api/email-signatures/${id}/select`,

  WEATHER: '/api/weather',

  LLM_TEST: '/api/llm-test',
  SPEECH_TO_TEXT: '/api/speech-to-text',
  TEXT_TO_SPEECH: '/api/text-to-speech',
  TEXT_TO_SPEECH_VOICES: '/api/text-to-speech/voices',
  VOICE_LIST: '/api/voice-list',

  RECIPE_SCRAPE: '/api/recipe/scrape',
  RECIPE_SCRAPE_PREVIEW: '/api/recipe/scrape-preview',

  CHAT_PUBLISH: '/api/chat/publish',
  CHAT_TOKEN: '/api/chat/token',
  NOTIFICATIONS_TEST: '/api/notifications/test',

  FILE_CONVERT: '/api/file-convert',

  TODO: '/api/todo',
  TODO_SOLVE: '/api/todo/solve',
  TODO_REMOVE: '/api/todo/remove',

  BACKGROUND_TASKS: '/api/background-tasks',

  CMS: '/api/cms',
  CMS_FILE: '/api/cms/file',
  CMS_FOLDER: '/api/cms/folder',
  PHOTOGRAPHY: '/api/photography',
  PHOTOGRAPHY_FILE: '/api/photography/file',
  PHOTOGRAPHY_FOLDER: '/api/photography/folder',
  KNOWLEDGE_BASE: '/api/knowledge-base',
  KNOWLEDGE_BASE_FILE: '/api/knowledge-base/file',
  KNOWLEDGE_BASE_SEARCH: '/api/knowledge-base/search',
  KNOWLEDGE_BASE_STATUS: '/api/knowledge-base/status',
} as const;
