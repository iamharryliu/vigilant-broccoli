import { API_SERVICES, toApiServiceDocsHref } from './apiServices';
import { toLibSlug } from './libs';
import { NPM_PACKAGE_SLUGS, toPackageName } from './npmPackages';
import {
  PROJECT_TYPE,
  toRepoPath,
  toShortName,
  type GraphProject,
} from './projectGraph';
import {
  HOME_ROUTE,
  NPM_ROUTE,
  toLibRoute,
  toWebApplicationRoute,
} from './routes';
import WEB_APPLICATIONS from './webApplications.json';

// This site's own project: its README serves the Career and Games cards, so
// it links home instead.
const SITE_PROJECT = 'project-overview';

const WEB_APPLICATION_ENTRIES = [
  ...WEB_APPLICATIONS.applications,
  ...WEB_APPLICATIONS.demos,
  ...WEB_APPLICATIONS.private,
];

// Cards point at their project through `readmePath`. A project with several
// cards links to the one named after it, or to none rather than to an
// unrelated card.
const toWebApplicationId = ({ name, root }: GraphProject) => {
  const readmePath = `${toRepoPath(root)}/README.md`;
  const entries = WEB_APPLICATION_ENTRIES.filter(
    entry => entry.readmePath === readmePath,
  );
  const named = entries.find(entry => entry.id === toShortName(name));
  return (named ?? (entries.length === 1 ? entries[0] : undefined))?.id;
};

const toAppRoute = (project: GraphProject) => {
  if (project.name === SITE_PROJECT) return HOME_ROUTE;
  const webApplicationId = toWebApplicationId(project);
  if (webApplicationId) return toWebApplicationRoute(webApplicationId);
  const apiService = API_SERVICES.find(({ slug }) => slug === project.name);
  return apiService && toApiServiceDocsHref(apiService.slug);
};

const toLibProjectRoute = (project: GraphProject) => {
  const npmSlug = NPM_PACKAGE_SLUGS.find(
    slug => toPackageName(slug) === project.name,
  );
  return npmSlug
    ? `${NPM_ROUTE}/${npmSlug}`
    : toLibRoute(toLibSlug(project.name));
};

// The project's page on this site. Every lib has one; apps without a web
// application card or API service page (local-only and zone apps) have none.
export const toProjectRoute = (project: GraphProject): string | undefined =>
  project.type === PROJECT_TYPE.LIB
    ? toLibProjectRoute(project)
    : toAppRoute(project);
