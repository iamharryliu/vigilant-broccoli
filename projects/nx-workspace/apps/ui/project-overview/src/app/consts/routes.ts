export const STATUS_ROUTE = '/status';
export const DEPLOYMENTS_ROUTE = '/deployments';
export const CHANGELOG_ROUTE = '/changelog';
export const TECHNICAL_OVERVIEW_ROUTE = '/technical-overview';
export const PROJECT_GRAPH_ROUTE = '/project-graph';
export const CAREER_EXPERIENCE_ROUTE = '/personal-software-career-experience';
export const WEB_APPLICATIONS_ROUTE = '/web-applications';
export const toWebApplicationRoute = (id: string) =>
  `${WEB_APPLICATIONS_ROUTE}/${id}`;

export const GAMES_ROUTE = '/games';

export const HOME_ROUTE = '/';
export const REPO_TIMELINE_ROUTE = '/repo-timeline';
export const GITHUB_ROUTE = '/github';
export const DOCKER_ROUTE = '/docker';
export const NPM_ROUTE = '/npm';
export const LIBS_ROUTE = '/libs';
export const toLibRoute = (slug: string) => `${LIBS_ROUTE}/${slug}`;
export const API_SERVICES_ROUTE = '/api-services';
