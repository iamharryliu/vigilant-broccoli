import { NextResponse } from 'next/server';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  GCLOUD_CLI,
  GcloudCommand,
  tryRunCli,
} from '@vigilant-broccoli/devops-cli';
import { TERRAFORM_STATE_BUCKET } from '@vigilant-broccoli/private-infrastructure';

const TF_STATE_PREFIXES = ['infrastructure', 'vault'];
const ADC_PROBE_TIMEOUT_MS = 5000;

interface TerraformStateStatus {
  authenticated: boolean;
  bucket: string;
  prefixes: string[];
}

// The gcs backend reads state with Application Default Credentials, so a
// printable ADC token is what `pnpm tf:*` needs to reach state.
export async function GET() {
  try {
    const token = await tryRunCli(GCLOUD_CLI, GcloudCommand.printAdcToken, {
      timeoutMs: ADC_PROBE_TIMEOUT_MS,
    });

    const status: TerraformStateStatus = {
      authenticated: Boolean(token?.trim()),
      bucket: TERRAFORM_STATE_BUCKET,
      prefixes: TF_STATE_PREFIXES,
    };

    return NextResponse.json(status);
  } catch (error) {
    console.error('Error fetching Terraform state status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch Terraform state status' },
      { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR },
    );
  }
}
