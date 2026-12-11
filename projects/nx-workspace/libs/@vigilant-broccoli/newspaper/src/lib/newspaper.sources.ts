export const SOURCE_FORMAT = {
  KEV: 'kev',
  GITHUB_ADVISORIES: 'github-advisories',
  RSS: 'rss',
} as const;

export type SourceFormat = (typeof SOURCE_FORMAT)[keyof typeof SOURCE_FORMAT];

// A section decides which of a source's items make the paper; a new section
// needs its screen in `SECTION_SCREENS` (newspaper.screen.ts).
export const SECTION = {
  SECURITY: 'security',
  // Provider status pages: incidents carry no impact level, only prose.
  STATUS: 'status',
} as const;

export type Section = (typeof SECTION)[keyof typeof SECTION];

export type Source = {
  name: string;
  url: string;
  format: SourceFormat;
  section: Section;
  // Every item concerns something the repo runs, so it always affects the stack.
  stack?: boolean;
};

export const SOURCES: Source[] = [
  {
    name: 'CISA Known Exploited Vulnerabilities',
    url: 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    format: SOURCE_FORMAT.KEV,
    section: SECTION.SECURITY,
  },
  {
    name: 'GitHub Security Advisories',
    url: 'https://api.github.com/advisories?per_page=100',
    format: SOURCE_FORMAT.GITHUB_ADVISORIES,
    section: SECTION.SECURITY,
  },
  {
    name: 'Node.js Security Releases',
    url: 'https://nodejs.org/en/feed/vulnerability.xml',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.SECURITY,
    stack: true,
  },
  {
    name: 'Fly.io Status',
    url: 'https://status.fly.io/history.rss',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.STATUS,
  },
  {
    name: 'Docker Status',
    url: 'https://www.dockerstatus.com/history.rss',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.STATUS,
  },
  {
    name: 'Proton Status',
    url: 'https://status.proton.me/history.rss',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.STATUS,
  },
  {
    name: 'Proton Blog',
    url: 'https://proton.me/blog/feed',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.SECURITY,
  },
  {
    name: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/feed/',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.SECURITY,
  },
  {
    name: 'Cloudflare Status',
    url: 'https://www.cloudflarestatus.com/history.rss',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.STATUS,
  },
  {
    name: 'GitHub Status',
    url: 'https://www.githubstatus.com/history.rss',
    format: SOURCE_FORMAT.RSS,
    section: SECTION.STATUS,
  },
];
