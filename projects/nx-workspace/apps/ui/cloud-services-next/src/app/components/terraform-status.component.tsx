'use client';

import {
  MonospaceText,
  StatusCardListItem,
  Text,
} from '@vigilant-broccoli/react-lib';
import { TERRAFORM_STATE_LINK } from '@vigilant-broccoli/private-infrastructure';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { StatusListCard } from './status-list-card.component';
import { usePolledResource } from '../hooks/usePolledResource';
import {
  StatusDot,
  StatusLegendEntry,
  getDotBorder,
} from './status-dot.component';

const TERRAFORM_POLL_INTERVAL_MS = 30000;
const TERRAFORM_STATE_BUCKET_LINK = {
  href: TERRAFORM_STATE_LINK.BUCKET.URL,
  label: 'State bucket',
};

const LOGIN_COMMAND = 'gcloud auth application-default login';

interface TerraformStateStatus {
  authenticated: boolean;
  bucket: string;
  prefixes: string[];
}

const LEGEND: StatusLegendEntry[] = [
  { color: 'green', label: 'Credentials available' },
  { color: 'red', label: 'No Application Default Credentials' },
];

const toItem = (status: TerraformStateStatus): StatusCardListItem => {
  const color = status.authenticated ? 'green' : 'red';
  const label = `gs://${status.bucket}`;
  return {
    id: status.bucket,
    label,
    borderClassName: getDotBorder(color),
    badges: (
      <StatusDot
        color={color}
        title={
          status.authenticated
            ? 'Credentials available'
            : 'No Application Default Credentials'
        }
      />
    ),
    children: status.authenticated ? (
      <Text size="1" color="gray">
        Prefixes: {status.prefixes.join(', ')}
      </Text>
    ) : (
      <MonospaceText text={LOGIN_COMMAND} truncate={true} />
    ),
  };
};

export const TerraformStatusComponent = () => {
  const { data, loading, error } = usePolledResource<TerraformStateStatus>({
    endpoint: API_ENDPOINTS.TERRAFORM_STATUS,
    intervalMs: TERRAFORM_POLL_INTERVAL_MS,
    errorMessage: 'Failed to fetch Terraform status',
  });

  return (
    <StatusListCard
      title="Terraform"
      loading={loading}
      error={error}
      skeletonRows={1}
      headerLink={TERRAFORM_STATE_BUCKET_LINK}
      legend={LEGEND}
      items={data ? [toItem(data)] : []}
      emptyMessage="No Terraform status"
    />
  );
};
