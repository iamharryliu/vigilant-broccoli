import { FastifyRequest } from 'fastify';

const FLY_CLIENT_IP_HEADER = 'fly-client-ip';

// Fly terminates at its proxy, so req.ip is the proxy's address and every
// caller would look the same. Fly-Client-IP is set by that proxy and
// overwrites any client-sent value, unlike X-Forwarded-For whose leftmost
// entry (what `trustProxy: true` resolves req.ip to) the client controls.
// Off Fly (local dev) the header is absent and req.ip is the real peer.
export const getClientIp = (req: FastifyRequest): string => {
  const flyClientIp = req.headers[FLY_CLIENT_IP_HEADER];
  return typeof flyClientIp === 'string' ? flyClientIp : req.ip;
};
