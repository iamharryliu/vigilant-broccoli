import {
  PROJECT_GRAPH_URL,
  PROJECT_TYPE,
  toRepoPath,
  toShortName,
  type GraphProject,
  type ProjectGraphData,
} from './projectGraph';

// The lib list comes from the generated project graph, so every lib on the
// graph has a page and libs the graph excludes (private ones) never get one.
export const fetchGraphLibs = async (
  signal?: AbortSignal,
): Promise<GraphProject[]> => {
  const response = await fetch(PROJECT_GRAPH_URL, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data: ProjectGraphData = await response.json();
  return data.projects.filter(project => project.type === PROJECT_TYPE.LIB);
};

export const toLibSlug = (name: string) => toShortName(name);

const TAG_SEPARATOR = ' · ';
export const toLibDescription = (lib: GraphProject) =>
  lib.tags.join(TAG_SEPARATOR);

export const toLibReadmePath = (lib: GraphProject) =>
  `${toRepoPath(lib.root)}/README.md`;
