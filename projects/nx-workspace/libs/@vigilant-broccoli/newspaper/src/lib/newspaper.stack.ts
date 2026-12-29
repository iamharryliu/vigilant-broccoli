import { SourceItem } from './newspaper.parse';
import { SECTION } from './newspaper.sources';

// What the repo runs on beyond its npm dependencies (those match by advisory
// package name). Generic names like Vault are qualified so passing mentions in
// news prose don't count; GitHub stays bare because it hosts the repo.
const STACK_TERMS = [
  'Ansible',
  'Caddy',
  'Cloudflare',
  'code-server',
  'Debian',
  'Docker',
  'Fly.io',
  'Gitea',
  'GitHub',
  'Google Cloud',
  'Grafana',
  'HashiCorp Vault',
  'Jellyfin',
  'k3s',
  'Kubernetes',
  'Next.js',
  'nginx',
  'Node.js',
  'OpenSSH',
  'pnpm',
  'PostgreSQL',
  'RabbitMQ',
  'Redis',
  'Supabase',
  'Tailscale',
  'Terraform',
  'Traefik',
  'Ubuntu',
  'Vercel',
  'WireGuard',
];

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const STACK_TERM_PATTERN = new RegExp(
  `(?<![\\w.-])(${STACK_TERMS.map(escapeRegExp).join('|')})(?![\\w-])`,
  'i',
);

// Names what ties the item to the stack, or undefined when nothing does.
// Status pages only cover providers the repo uses.
export const getStackMatch = (
  item: SourceItem,
  text: string,
  stackPackages: ReadonlySet<string>,
) => {
  if (item.stack || item.section === SECTION.STATUS) return item.source;
  return (
    item.packages?.find(name => stackPackages.has(name)) ??
    text.match(STACK_TERM_PATTERN)?.[1]
  );
};
