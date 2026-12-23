import { parseSource, SourceItem } from './newspaper.parse';
import { NewspaperItem, ScreenedItem, screenItems } from './newspaper.screen';
import { Source, SOURCE_FORMAT, SOURCES } from './newspaper.sources';
import {
  applySubscriptions,
  DEFAULT_SUBSCRIPTIONS,
  NewspaperSubscription,
} from './newspaper.subscriptions';

const FETCH_TIMEOUT_MS = 15_000;
const CACHE_TTL_MS = 30 * 60 * 1000;
const USER_AGENT = 'vigilant-broccoli-newspaper/1.0';
const GITHUB_ACCEPT = 'application/vnd.github+json';
const ANY_ACCEPT = '*/*';

export type NewspaperResponse = {
  items: NewspaperItem[];
  failedSources: string[];
  checkedSources: number;
  fetchedAt: number;
};

type ScreenedPaper = Omit<NewspaperResponse, 'items'> & {
  items: ScreenedItem[];
};

export type DependencyManifest = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

let cache: ScreenedPaper | null = null;

const fetchSource = async (source: Source): Promise<SourceItem[]> => {
  const response = await fetch(source.url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept:
        source.format === SOURCE_FORMAT.GITHUB_ADVISORIES
          ? GITHUB_ACCEPT
          : ANY_ACCEPT,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: 'no-store',
  });
  if (!response.ok)
    throw new Error(`${response.status} ${response.statusText}`);
  return parseSource(await response.text(), source);
};

const loadPaper = async (
  stackPackages: ReadonlySet<string>,
): Promise<ScreenedPaper> => {
  const results = await Promise.allSettled(SOURCES.map(fetchSource));
  const failedSources = results.flatMap((result, index) =>
    result.status === 'rejected' ? [SOURCES[index].name] : [],
  );
  const items = results.flatMap(result =>
    result.status === 'fulfilled' ? result.value : [],
  );
  return {
    items: screenItems(items, stackPackages),
    failedSources,
    checkedSources: SOURCES.length,
    fetchedAt: Date.now(),
  };
};

// `manifest` supplies the npm dependencies whose advisories affect the stack.
// The cache is per process, so pass the same manifest on every call;
// subscriptions apply per call.
export const getNewspaper = async ({
  manifest = {},
  subscriptions = DEFAULT_SUBSCRIPTIONS,
}: {
  manifest?: DependencyManifest;
  subscriptions?: NewspaperSubscription[];
} = {}): Promise<NewspaperResponse> => {
  if (!cache || Date.now() - cache.fetchedAt > CACHE_TTL_MS)
    cache = await loadPaper(
      new Set(
        Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }),
      ),
    );
  return { ...cache, items: applySubscriptions(cache.items, subscriptions) };
};
