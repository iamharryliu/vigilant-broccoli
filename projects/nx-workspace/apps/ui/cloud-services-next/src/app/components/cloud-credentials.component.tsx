'use client';

import {
  CardContainer,
  CopyButton,
  StatusCardList,
  StatusCardListItem,
  Text,
} from '@vigilant-broccoli/react-lib';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import {
  CLOUD_CREDENTIAL_SERVICE,
  CloudCredentialService,
} from '../constants/cloud-credentials';
import { authFetch } from '../../../libs/auth';

const TITLE = 'Cloud Credentials';

interface CloudCredential {
  service: CloudCredentialService;
  label: string;
  detail: string;
  url?: string;
}

const CLOUD_CREDENTIALS: CloudCredential[] = [
  {
    service: CLOUD_CREDENTIAL_SERVICE.VAULT,
    label: 'Vault',
    detail: 'Root token',
    url: 'https://vault.vigilant-broccoli.app',
  },
  {
    service: CLOUD_CREDENTIAL_SERVICE.RABBITMQ,
    label: 'RabbitMQ',
    detail: 'Admin password (user: admin)',
    url: 'https://queue.vigilant-broccoli.app',
  },
  {
    service: CLOUD_CREDENTIAL_SERVICE.CODE_SERVER,
    label: 'code-server',
    detail: 'Web login and sudo password',
    url: 'https://code.vigilant-broccoli.app',
  },
];

const fetchCredential = async (
  service: CloudCredentialService,
): Promise<string> => {
  const response = await authFetch(
    `${API_ENDPOINTS.CLOUD_CREDENTIALS}?service=${service}`,
  );
  if (!response.ok) throw new Error(`Failed to read ${service} credential`);
  const { value } = await response.json();
  return value;
};

const toItem = (credential: CloudCredential): StatusCardListItem => ({
  id: credential.service,
  label: credential.label,
  actions: (
    <CopyButton
      text={() => fetchCredential(credential.service)}
      label={`Copy ${credential.label} credential`}
    />
  ),
  children: (
    <Text size="1" color="gray">
      {credential.detail}
      {credential.url && (
        <>
          {' · '}
          <a
            href={credential.url}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            {new URL(credential.url).host}
          </a>
        </>
      )}
    </Text>
  ),
});

export const CloudCredentialsComponent = () => (
  <CardContainer title={TITLE}>
    <StatusCardList items={CLOUD_CREDENTIALS.map(toItem)} />
  </CardContainer>
);
