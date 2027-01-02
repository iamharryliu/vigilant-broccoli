// Only the apps that mount FeedbackProvider may call the service from a browser,
// and each environment only accepts its own deploys of them. Staging also
// accepts the loopback origins of `nx serve`, which posts to staging.
const LOOPBACK_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000'];

export const DEPLOY_ENVIRONMENT = {
  STAGING: 'staging',
  PRODUCTION: 'production',
} as const;

const ORIGINS_BY_ENVIRONMENT: Record<string, string[]> = {
  [DEPLOY_ENVIRONMENT.STAGING]: [
    'https://staging-hearth.harryliu.dev',
    'https://staging-hearth.vercel.app',
    'https://staging-manager.harryliu.dev',
    'https://staging-vb-manager-next-mobile.vercel.app',
    ...LOOPBACK_ORIGINS,
  ],
  [DEPLOY_ENVIRONMENT.PRODUCTION]: [
    'https://hearth.harryliu.dev',
    'https://production-hearth.vercel.app',
    'https://manager.harryliu.dev',
    'https://production-vb-manager-next-mobile.vercel.app',
    // local-manager-next runs under PM2 on the owner's machine.
    'https://manager.vigilant-broccoli.internal',
    'http://127.0.0.1:1337',
    // job-hunt-next's container, direct and behind the local cluster's proxy.
    'https://job-hunt.vigilant-broccoli.internal',
    'http://localhost:4300',
    'http://127.0.0.1:4300',
  ],
};

export const getAllowedOrigins = (environment?: string): string[] =>
  (environment && ORIGINS_BY_ENVIRONMENT[environment]) || LOOPBACK_ORIGINS;
