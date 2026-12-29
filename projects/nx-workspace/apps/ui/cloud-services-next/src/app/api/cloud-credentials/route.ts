import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { GcloudService, VaultService } from '@vigilant-broccoli/devops-cli';
import {
  CLOUD_CREDENTIAL_SERVICE,
  CloudCredentialService,
} from '../../constants/cloud-credentials';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CACHE_CONTROL_HEADER = 'Cache-Control';
const NO_STORE = 'no-store';
const RABBITMQ_CONNECTION_STRING_FIELD = 'RABBITMQ_CONNECTION_STRING';
const CODE_SERVER_PASSWORD_FIELD = 'CODE_SERVER_PASSWORD';
// Both `next dev` and PM2 run from this app's directory.
const VAULT_CA_CERT_PATH = path.resolve(
  process.cwd(),
  '../../../scripts/vault-ca.crt',
);

// The service name is matched against this map, never passed through.
const READ_CREDENTIAL: Record<CloudCredentialService, () => Promise<string>> = {
  [CLOUD_CREDENTIAL_SERVICE.VAULT]: () => GcloudService.readVaultToken(),
  // The broker password only exists inside the connection string
  // (amqps://user:password@host:port). Read it from Vault per request instead
  // of through fetch-secrets: an env var lands in PM2's dump.pm2 on disk.
  [CLOUD_CREDENTIAL_SERVICE.RABBITMQ]: async () =>
    decodeURIComponent(
      new URL(
        await VaultService.readSecretField(
          RABBITMQ_CONNECTION_STRING_FIELD,
          VAULT_CA_CERT_PATH,
        ),
      ).password,
    ),
  [CLOUD_CREDENTIAL_SERVICE.CODE_SERVER]: () =>
    VaultService.readSecretField(
      CODE_SERVER_PASSWORD_FIELD,
      VAULT_CA_CERT_PATH,
    ),
};

const isService = (value: string | null): value is CloudCredentialService =>
  Object.values(CLOUD_CREDENTIAL_SERVICE).includes(
    value as CloudCredentialService,
  );

export async function GET(request: NextRequest) {
  const service = request.nextUrl.searchParams.get('service');
  if (!isService(service)) {
    return NextResponse.json(
      { error: 'Unknown service' },
      { status: HTTP_STATUS_CODES.BAD_REQUEST },
    );
  }

  try {
    return NextResponse.json(
      { value: await READ_CREDENTIAL[service]() },
      { headers: { [CACHE_CONTROL_HEADER]: NO_STORE } },
    );
  } catch {
    return NextResponse.json(
      { error: `Failed to read the ${service} credential` },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  }
}
