import { defaultKeyHasher } from '@better-auth/api-key';
import { getEnvironmentVariable } from '@vigilant-broccoli/common-node';
import { VB_EXPRESS_SERVICE } from '@vigilant-broccoli/common-js';
import { API_KEY_MODEL, auth, buildServicePermissions } from '../auth';

const SEED_ACCOUNT_EMAIL = 'harryliu1995@gmail.com';
const KEY_START_LENGTH = 6;

type SeededApiKey = {
  name: string;
  envVar: string;
  services: string[];
};

type StoredApiKey = { id: string; permissions: string | null };

// legacy-shared is the admin key: the admin routes compare against the raw
// VB_EXPRESS_API_KEY, so only vb-express and local-manager-next may hold it.
// Each client app gets its own key scoped to the services it calls.
const SEEDED_API_KEYS: SeededApiKey[] = [
  {
    name: 'legacy-shared',
    envVar: 'VB_EXPRESS_API_KEY',
    services: Object.values(VB_EXPRESS_SERVICE),
  },
  {
    name: 'chat',
    envVar: 'VB_EXPRESS_API_KEY_CHAT',
    services: [
      VB_EXPRESS_SERVICE.SPEECH_TO_TEXT,
      VB_EXPRESS_SERVICE.TEXT_TO_SPEECH,
    ],
  },
  {
    name: 'docs-md',
    envVar: 'VB_EXPRESS_API_KEY_DOCS_MD',
    services: [VB_EXPRESS_SERVICE.LLM],
  },
  {
    name: 'hearth',
    envVar: 'VB_EXPRESS_API_KEY_HEARTH',
    services: [
      VB_EXPRESS_SERVICE.LLM,
      VB_EXPRESS_SERVICE.MESSAGING,
      VB_EXPRESS_SERVICE.PRICE_TRACKER,
      VB_EXPRESS_SERVICE.STORAGE,
      VB_EXPRESS_SERVICE.WHERE_IS,
    ],
  },
  {
    name: 'mobile-manager',
    envVar: 'VB_EXPRESS_API_KEY_MOBILE_MANAGER',
    services: [
      VB_EXPRESS_SERVICE.CALENDAR,
      VB_EXPRESS_SERVICE.LLM,
      VB_EXPRESS_SERVICE.SPEECH_TO_TEXT,
      VB_EXPRESS_SERVICE.TASKS,
      VB_EXPRESS_SERVICE.TEXT_TO_SPEECH,
    ],
  },
];

const getSeedUserId = async (
  context: Awaited<typeof auth.$context>,
): Promise<string> => {
  const existingUser =
    await context.internalAdapter.findUserByEmail(SEED_ACCOUNT_EMAIL);
  if (existingUser) return existingUser.user.id;
  const user = await context.internalAdapter.createUser(
    {
      email: SEED_ACCOUNT_EMAIL,
      name: SEED_ACCOUNT_EMAIL,
      emailVerified: true,
    },
    { method: 'admin' },
  );
  return user.id;
};

const syncSeededApiKey = async ({ name, envVar, services }: SeededApiKey) => {
  const seedValue = getEnvironmentVariable(envVar);
  if (!seedValue) return;
  const hashedKey = await defaultKeyHasher(seedValue);
  const context = await auth.$context;
  const permissions = buildServicePermissions(services);
  // Writes through the adapter directly since auth.api.updateApiKey requires
  // a live session, unavailable in this unauthenticated boot-time context.
  const serializedPermissions = JSON.stringify(permissions);

  const existingByHash = (await context.adapter.findOne({
    model: API_KEY_MODEL,
    where: [{ field: 'key', value: hashedKey }],
  })) as StoredApiKey | null;
  if (existingByHash) {
    if (existingByHash.permissions !== serializedPermissions) {
      await context.adapter.update({
        model: API_KEY_MODEL,
        where: [{ field: 'id', value: existingByHash.id }],
        update: { permissions: serializedPermissions },
      });
    }
    return;
  }

  const seedKeyUpdate = {
    key: hashedKey,
    start: seedValue.slice(0, KEY_START_LENGTH),
  };
  const existingByName = (await context.adapter.findOne({
    model: API_KEY_MODEL,
    where: [{ field: 'name', value: name }],
  })) as StoredApiKey | null;
  if (existingByName) {
    await context.adapter.update({
      model: API_KEY_MODEL,
      where: [{ field: 'id', value: existingByName.id }],
      update: {
        ...seedKeyUpdate,
        ...(existingByName.permissions !== serializedPermissions
          ? { permissions: serializedPermissions }
          : {}),
      },
    });
    return;
  }

  const createdKey = await auth.api.createApiKey({
    body: { name, userId: await getSeedUserId(context), permissions },
  });
  await context.adapter.update({
    model: API_KEY_MODEL,
    where: [{ field: 'id', value: createdKey.id }],
    update: seedKeyUpdate,
  });
};

// Sequential so the first key's seed-account creation is visible to the rest.
export const syncSeededApiKeys = async () => {
  for (const seededKey of SEEDED_API_KEYS) {
    await syncSeededApiKey(seededKey);
  }
};
