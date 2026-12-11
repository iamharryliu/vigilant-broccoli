import { getNewspaper } from '@vigilant-broccoli/newspaper';
// Imported at build time: the server's cwd differs between `next dev` and the
// PM2 build in dist, so a runtime read of the workspace manifest is fragile.
// The rule sees the workspace root as a project, but only its dependency list
// is bundled.
// eslint-disable-next-line @nx/enforce-module-boundaries
import workspacePackage from '../../../../../../../package.json';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(await getNewspaper({ manifest: workspacePackage }));
}
