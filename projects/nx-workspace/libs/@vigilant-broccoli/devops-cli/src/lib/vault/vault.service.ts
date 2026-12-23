import { runCli } from '../cli/cli.utils';
import { GcloudService } from '../gcloud/gcloud.service';
import { VAULT_ADDR, VAULT_CLI, VAULT_KV_SECRETS_PATH } from './vault.consts';

// The token reaches the CLI through its environment, never argv, so it stays
// out of the process listing.
const readSecretField = async (
  field: string,
  caCertPath: string,
): Promise<string> => {
  const { stdout } = await runCli(
    VAULT_CLI,
    ['kv', 'get', `-field=${field}`, VAULT_KV_SECRETS_PATH],
    {
      env: {
        VAULT_ADDR,
        VAULT_CACERT: caCertPath,
        VAULT_TOKEN: await GcloudService.readVaultToken(),
      },
    },
  );
  return stdout.trim();
};

export const VaultService = { readSecretField };
