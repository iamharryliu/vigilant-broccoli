import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { handleDemoApiRequest } from '../../../../../libs/demo/demo-api';
import { IS_DEMO } from '../../../../../libs/demo/demo-mode';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ path: string[] }> };

// In demo mode next.config.js rewrites every /api/* call here, so no real
// route handler (and none of its Supabase, Google, GitHub or local-machine
// calls) runs. Outside demo mode the route does not exist.
const handle = async (request: Request, { params }: Context) => {
  if (!IS_DEMO)
    return new Response(null, { status: HTTP_STATUS_CODES.INVALID_PATH });
  const { path } = await params;
  return handleDemoApiRequest(request, `/api/${path.join('/')}`);
};

export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
};
