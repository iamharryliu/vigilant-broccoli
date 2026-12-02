import { API_SERVICES, toApiServiceDocsHref } from './apiServices';
import { NPM_PACKAGE_SLUGS, toPackageName } from './npmPackages';
import { PROJECT_TYPE, toShortName, type GraphProject } from './projectGraph';
import { REPO_URL } from './repo';
import { NPM_ROUTE, toWebApplicationRoute } from './routes';
import WEB_APPLICATIONS from './webApplications.json';

// Nx roots are relative to the workspace; README paths and GitHub trees are
// relative to the repository root.
const NX_WORKSPACE_PATH = 'projects/nx-workspace';
const README_SUFFIX = '/README.md';

const toRepoPath = (root: string) => `${NX_WORKSPACE_PATH}/${root}`;

const WEB_APPLICATION_ENTRIES = [
  ...WEB_APPLICATIONS.applications,
  ...WEB_APPLICATIONS.demos,
  ...WEB_APPLICATIONS.private,
];

// Cards point at their project through `readmePath`. A project with several
// cards (project-overview serves Career and Games) links to the card named
// after it, or to none rather than to an unrelated card.
const toWebApplicationId = ({ name, root }: GraphProject) => {
  const readmePath = `${toRepoPath(root)}${README_SUFFIX}`;
  const entries = WEB_APPLICATION_ENTRIES.filter(
    entry => entry.readmePath === readmePath,
  );
  const named = entries.find(entry => entry.id === toShortName(name));
  return (named ?? (entries.length === 1 ? entries[0] : undefined))?.id;
};

const toSiteRoute = (project: GraphProject) => {
  const webApplicationId =
    project.type === PROJECT_TYPE.APP ? toWebApplicationId(project) : undefined;
  if (webApplicationId) return toWebApplicationRoute(webApplicationId);

  const npmSlug = NPM_PACKAGE_SLUGS.find(
    slug => toPackageName(slug) === project.name,
  );
  if (npmSlug) return `${NPM_ROUTE}/${npmSlug}`;

  const apiService = API_SERVICES.find(
    ({ slug }) => project.type === PROJECT_TYPE.APP && slug === project.name,
  );
  return apiService && toApiServiceDocsHref(apiService.slug);
};

export type ProjectLink =
  { route: string; external: false } | { href: string; external: true };

// A project-overview page when the site has one, else its source on GitHub.
export const toProjectLink = (project: GraphProject): ProjectLink => {
  const route = toSiteRoute(project);
  return route
    ? { route, external: false }
    : {
        href: `${REPO_URL}/tree/main/${toRepoPath(project.root)}`,
        external: true,
      };
};
