export type Row = Record<string, unknown>;
export type Store = Record<string, Row[]>;

export const DEMO_TOKEN = 'hearth-demo-token';
export const DEMO_HOME_ID = 1;

const DAY_MS = 24 * 60 * 60 * 1000;

const daysFromNow = (offset: number) => new Date(Date.now() + offset * DAY_MS);
const dateKey = (offset: number) =>
  daysFromNow(offset).toISOString().slice(0, 10);
const atHour = (offset: number, hour: number) => {
  const date = daysFromNow(offset);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
};

const user = (id: string, email: string, displayName: string) => ({
  id,
  email,
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: { display_name: displayName },
  created_at: daysFromNow(-90).toISOString(),
});

export const DEMO_USER = user(
  '00000000-0000-4000-8000-000000000001',
  'jordan@hearth.demo',
  'Jordan',
);
const PRIYA = user(
  '00000000-0000-4000-8000-000000000002',
  'priya@hearth.demo',
  'Priya',
);
const SAM = user(
  '00000000-0000-4000-8000-000000000003',
  'sam@hearth.demo',
  'Sam',
);

export const DEMO_USERS = [DEMO_USER, PRIYA, SAM];

const id = (n: number) =>
  `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`;
const timestamps = { created_at: daysFromNow(-30).toISOString() };
const rowTimestamps = {
  ...timestamps,
  updated_at: daysFromNow(-2).toISOString(),
};
const inHome = { home_id: DEMO_HOME_ID };

const ALL_WEEK = [0, 1, 2, 3, 4, 5, 6];

// One-off items are single-occurrence tasks; the first of each list is done,
// so it is an archived task with one completion.
const oneOffItems = (
  list: string,
  base: number,
  titles: string[],
  assigned: (string | null)[] = [],
) =>
  titles.map((title, index) => {
    const completedAt = index === 0 ? daysFromNow(-1).toISOString() : null;
    return {
      task: {
        id: id(base + index),
        list,
        title,
        days: ALL_WEEK,
        once_date: dateKey(-4),
        position: 10 + index,
        assigned_user_id: completedAt ? null : (assigned[index] ?? null),
        archived_at: completedAt,
        ...inHome,
        ...rowTimestamps,
        created_at: daysFromNow(-3).toISOString(),
      },
      completion: completedAt
        ? {
            id: id(200 + base + index),
            task_id: id(base + index),
            date: dateKey(-1),
            assigned_user_id: assigned[index] ?? null,
            created_at: completedAt,
            ...inHome,
          }
        : null,
    };
  });

const ONE_OFF_ITEMS = [
  ...oneOffItems(
    'home-tasks',
    30,
    [
      'Book the landlord walkthrough',
      'Fix the squeaky pantry door',
      'Order a second dish rack',
      'Recycle the moving boxes',
    ],
    [null, SAM.id, null, PRIYA.id],
  ),
  ...oneOffItems('kitchen-tasks', 50, [
    'Empty the dishwasher',
    'Descale the kettle',
    'Wipe the counters',
    'Rotate the pantry',
  ]),
  ...oneOffItems('grocery', 40, [
    'Oat milk',
    'Sourdough flour',
    'Cherry tomatoes',
    'Basil',
    'Free-range eggs',
    'Lemons',
  ]),
];

export const createSeed = (): Store => ({
  app_admins: [{ user_id: DEMO_USER.id, ...timestamps }],
  home_creation_invites: [],
  homes: [
    {
      id: DEMO_HOME_ID,
      name: 'Maple House',
      description:
        'Three friends sharing a kitchen, a garden and a chore wheel.',
      user_id: DEMO_USER.id,
      ...timestamps,
    },
  ],
  home_members: [
    {
      id: id(1),
      home_id: DEMO_HOME_ID,
      email: PRIYA.email,
      user_id: PRIYA.id,
      status: 'accepted',
      role: 'HOME_MEMBER',
      origin: 'invited',
      ...timestamps,
    },
    {
      id: id(2),
      home_id: DEMO_HOME_ID,
      email: SAM.email,
      user_id: SAM.id,
      status: 'accepted',
      role: 'HOME_ADMIN',
      origin: 'invited',
      ...timestamps,
    },
    {
      id: id(3),
      home_id: DEMO_HOME_ID,
      email: 'alex@hearth.demo',
      user_id: null,
      status: 'pending',
      role: 'HOME_MEMBER',
      origin: 'invited',
      invited_by_email: DEMO_USER.email,
      ...timestamps,
    },
  ],
  home_recurring_tasks: [
    ...ONE_OFF_ITEMS.map(({ task }) => task),
    ...[
      ['Take out the compost', [1, 4], PRIYA.id],
      ['Water the herbs', [0, 2, 5], null],
      ['Wipe down the stove', [3], SAM.id],
      ['Vacuum the living room', [6], DEMO_USER.id],
      ['Clean the fridge shelves', [0], null],
    ].map(([title, days, assigned], index) => ({
      id: id(10 + index),
      list: 'home-tasks',
      title,
      days,
      position: index,
      assigned_user_id: assigned,
      archived_at: null,
      ...inHome,
      ...rowTimestamps,
      // Recent enough that the list shows no long "missed" backlog.
      created_at: daysFromNow(-3).toISOString(),
    })),
  ],
  home_recurring_task_completions: [
    {
      id: id(20),
      task_id: id(10),
      date: dateKey(-1),
      assigned_user_id: PRIYA.id,
    },
    { id: id(21), task_id: id(11), date: dateKey(-2), assigned_user_id: null },
  ]
    .map(row => ({ ...row, ...inHome, ...timestamps }))
    .concat(
      ONE_OFF_ITEMS.flatMap(({ completion }) =>
        completion ? [completion] : [],
      ),
    ),
  kitchen_project_items: [
    {
      id: id(60),
      name: 'Sourdough starter',
      kind: 'COMPONENT',
      location: 'COUNTER',
      notes: 'Feed every morning.',
      started_at: daysFromNow(-12).toISOString(),
      ready_at: daysFromNow(-5).toISOString(),
      use_by_at: null,
      resolution: null,
      resolved_at: null,
      ...inHome,
      ...rowTimestamps,
    },
    {
      id: id(61),
      name: 'Napa cabbage kimchi',
      kind: 'FERMENT',
      location: 'FRIDGE',
      notes: 'Open on day 7.',
      started_at: daysFromNow(-4).toISOString(),
      ready_at: daysFromNow(3).toISOString(),
      use_by_at: daysFromNow(60).toISOString(),
      resolution: null,
      resolved_at: null,
      ...inHome,
      ...rowTimestamps,
    },
  ],
  recipes: [
    {
      title: 'Tomato basil pasta',
      description: 'A fifteen-minute weeknight staple.',
      markdown:
        '## Ingredients\n\n- 400 g spaghetti\n- 500 g cherry tomatoes\n- 1 bunch basil\n- 3 cloves garlic\n- Olive oil, salt\n\n## Method\n\n1. Boil the pasta.\n2. Blister the tomatoes with garlic in olive oil.\n3. Toss everything together with the basil.',
    },
    {
      title: 'Miso roasted vegetables',
      description: 'Sheet-pan dinner for whatever is in the crisper.',
      markdown:
        '## Ingredients\n\n- 2 carrots\n- 1 head broccoli\n- 2 tbsp white miso\n- 1 tbsp maple syrup\n\n## Method\n\n1. Whisk the miso and syrup.\n2. Coat the vegetables.\n3. Roast at 220 °C for 25 minutes.',
    },
    {
      title: 'Lemon ricotta pancakes',
      description: 'Sunday brunch.',
      markdown:
        '## Ingredients\n\n- 1 cup ricotta\n- 3 eggs\n- 1 lemon\n- 1/2 cup flour\n\n## Method\n\n1. Mix the batter.\n2. Cook in butter until golden.',
    },
  ].map((recipe, index) => ({
    id: id(70 + index),
    ...recipe,
    tags: { flavours: [], temperatures: [], methods: [], textures: [] },
    tags_status: null,
    tags_attempted_at: null,
    revision: 1,
    tags_revision: 1,
    ...inHome,
    ...rowTimestamps,
  })),
  meals: [
    ['Tomato basil pasta', 'DINNER', 3],
    ['Lemon ricotta pancakes', 'BREAKFAST', 3],
    ['Miso roasted vegetables', 'DINNER', 4],
  ].map(([title, category, servings], index) => ({
    id: id(80 + index),
    title,
    description: null,
    category,
    servings,
    ...inHome,
    ...rowTimestamps,
  })),
  calendar_events: [
    ['Housemates dinner', 1, 18, 21],
    ['Farmers market', 3, 9, 11],
    ['Landlord walkthrough', 5, 14, 15],
    ['Garden clean-up', 8, 10, 13],
  ].map(([title, offset, start, end], index) => ({
    id: id(90 + index),
    title,
    description: null,
    start: atHour(offset as number, start as number),
    end: atHour(offset as number, end as number),
    all_day: false,
    color: null,
    google_event_id: null,
    kitchen_event: false,
    leisure_activity_id: null,
    meal_id: null,
    user_id: DEMO_USER.id,
    ...inHome,
    ...rowTimestamps,
  })),
  household_rules: [
    ['Quiet hours', 'No loud music after 10 pm on weeknights.'],
    ['Dishes', 'Wash your own dishes by the next morning.'],
    ['Guests', 'Give the house a heads-up for overnight guests.'],
    ['Shared shelf', 'Label anything on the shared shelf you want left alone.'],
  ].map(([name, description], index) => ({
    id: id(100 + index),
    name,
    description,
    position: index,
    ...inHome,
    ...rowTimestamps,
  })),
  leisure_activities: [
    ['Board game night', 'Games', 'Bring snacks.'],
    ['Sunday bike ride', 'Outdoors', 'Along the waterfront trail.'],
    ['Movie marathon', 'Indoors', 'Pick a theme.'],
  ].map(([title, category, description], index) => ({
    id: id(110 + index),
    title,
    description,
    category,
    user_id: DEMO_USER.id,
    ...inHome,
    ...rowTimestamps,
  })),
  resources: [
    ['Cargo bike', 'Transport', 1],
    ['Camping tent', 'Outdoors', 1],
    ['Projector', 'Electronics', 1],
  ].map(([name, category, quantity], index) => ({
    id: id(120 + index),
    name,
    description: null,
    category,
    quantity,
    user_id: DEMO_USER.id,
    ...inHome,
    ...rowTimestamps,
  })),
  resource_bookings: [
    {
      id: id(130),
      resource_id: id(121),
      title: 'Weekend camping trip',
      description: null,
      start_date: dateKey(10),
      end_date: dateKey(12),
      calendar_event_id: null,
      ...inHome,
      ...rowTimestamps,
    },
  ],
  home_projects: [
    ['Build a compost bin', 'Garden', 'In Progress'],
    ['Repaint the hallway', 'Repairs', 'Todo'],
    ['Install shelf brackets', 'Repairs', 'Done'],
  ].map(([title, category, status], index) => ({
    id: id(140 + index),
    title,
    description: null,
    category,
    status,
    user_id: DEMO_USER.id,
    ...inHome,
    ...rowTimestamps,
  })),
  where_is_rooms: ['Kitchen', 'Hallway closet', 'Garage'].map(
    (name, index) => ({
      id: id(150 + index),
      name,
      ...inHome,
      ...timestamps,
    }),
  ),
  where_is_items: [
    ['Spare light bulbs', 'Top shelf, behind the batteries.', 1],
    ['Stand mixer', 'Bottom pantry shelf.', 0],
    ['Bike pump', 'Hook by the garage door.', 2],
  ].map(([title, description, room], index) => ({
    id: id(160 + index),
    title,
    description,
    tags: [],
    room_id: id(150 + (room as number)),
    position: index,
    ...inHome,
    ...timestamps,
  })),
  where_is_notes: [
    [0, 'Only two bulbs left', 'low_supply'],
    [2, 'Borrowed by the neighbours', 'checked_out'],
  ].map(([item, text, category], index) => ({
    id: id(170 + index),
    item_id: id(160 + (item as number)),
    text,
    category,
    user_id: DEMO_USER.id,
    ...inHome,
    ...timestamps,
  })),
});
