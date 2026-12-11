// Read as a literal so Next inlines it into the server and browser bundles.
export const IS_DEMO = process.env.NEXT_PUBLIC_LOCAL_MANAGER_DEMO === 'true';

// Fictional; the demo session and seed rows belong to this user.
export const DEMO_USER = {
  ID: '00000000-0000-4000-8000-000000000001',
  EMAIL: 'alex.rivera@example.com',
  NAME: 'Alex Rivera',
} as const;

export const DEMO_DISABLED_MESSAGE = 'Not available in the Local Manager demo.';

// Answered only by the demo API: the real Kanban page frames tasks-next, which
// keeps its boards in its own board route.
export const DEMO_KANBAN_BOARD_URL = '/api/kanban-board';
