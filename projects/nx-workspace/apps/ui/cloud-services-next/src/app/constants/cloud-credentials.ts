export const CLOUD_CREDENTIAL_SERVICE = {
  VAULT: 'vault',
  RABBITMQ: 'rabbitmq',
} as const;

export type CloudCredentialService =
  (typeof CLOUD_CREDENTIAL_SERVICE)[keyof typeof CLOUD_CREDENTIAL_SERVICE];
