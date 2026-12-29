'use client';

import { useState } from 'react';
import {
  CardContainer,
  CopyButton,
  Select,
  StatusCardList,
  StatusCardListItem,
  Text,
} from '@vigilant-broccoli/react-lib';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import {
  LOCAL_CREDENTIAL_SERVICE,
  LocalCredentialService,
} from '../constants/local-credentials';
import { authFetch } from '../../../libs/auth';

const TITLE = 'Local Credentials';
const SSH_KEY_ITEM_ID = 'ssh-key';
const GENERATOR_ITEM_ID = 'value-generator';

interface LocalCredential {
  service: LocalCredentialService;
  label: string;
  url: string;
  detail: string;
}

type ValueFormat = 'hex' | 'base64' | 'url-safe' | 'uuid';

const VALUE_FORMAT_OPTIONS: {
  value: ValueFormat;
  label: string;
  description: string;
}[] = [
  {
    value: 'hex',
    label: 'Hex',
    description: '64-character hex string. Safe for most use cases.',
  },
  {
    value: 'base64',
    label: 'Base64',
    description: 'Base64 encoding with +, /, and = characters. Compact format.',
  },
  {
    value: 'url-safe',
    label: 'URL-Safe',
    description: 'Base64 encoding safe for URLs (replaces +, / with -, _).',
  },
  {
    value: 'uuid',
    label: 'UUID v4',
    description: 'Standard UUID v4 format. 36 characters with hyphens.',
  },
];

const LOCAL_CREDENTIALS: LocalCredential[] = [
  {
    service: LOCAL_CREDENTIAL_SERVICE.GRAFANA,
    label: 'Grafana',
    url: 'https://grafana.vigilant-broccoli.internal',
    detail: 'Admin password (user: admin)',
  },
  {
    service: LOCAL_CREDENTIAL_SERVICE.HEADLAMP,
    label: 'Headlamp',
    url: 'https://headlamp.vigilant-broccoli.internal',
    detail: 'Login token, valid 24h',
  },
];

const fetchCredential = async (
  service: LocalCredentialService,
): Promise<string> => {
  const response = await authFetch(
    `${API_ENDPOINTS.LOCAL_CREDENTIALS}?service=${service}`,
  );
  if (!response.ok) throw new Error(`Failed to read ${service} credential`);
  const { value } = await response.json();
  return value;
};

const fetchSshKey = async (): Promise<string> => {
  const data = await (await authFetch(API_ENDPOINTS.SSH_KEY)).json();
  if (!data.success) throw new Error('Failed to read the public SSH key');
  return data.key;
};

const generateSecret = async (type: ValueFormat): Promise<string> => {
  const data = await (
    await authFetch(`${API_ENDPOINTS.GENERATE_SECRET}?type=${type}`)
  ).json();
  return data.success ? data.secret : '';
};

const toItem = (credential: LocalCredential): StatusCardListItem => ({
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
      {credential.detail} ·{' '}
      <a
        href={credential.url}
        target="_blank"
        rel="noreferrer"
        className="underline"
      >
        {new URL(credential.url).host}
      </a>
    </Text>
  ),
});

const SSH_KEY_ITEM: StatusCardListItem = {
  id: SSH_KEY_ITEM_ID,
  label: 'Public SSH Key',
  actions: <CopyButton text={fetchSshKey} label="Copy public SSH key" />,
  children: (
    <Text size="1" color="gray">
      This computer&apos;s public key, read on copy
    </Text>
  ),
};

export const LocalCredentialsComponent = () => {
  const [valueFormat, setValueFormat] = useState<ValueFormat>('hex');
  const formatOption =
    VALUE_FORMAT_OPTIONS.find(o => o.value === valueFormat) ??
    VALUE_FORMAT_OPTIONS[0];

  const generatorItem: StatusCardListItem = {
    id: GENERATOR_ITEM_ID,
    label: 'Secret Gen',
    actions: (
      <div className="flex items-center gap-2">
        <Select
          value={formatOption}
          onValueChange={opt => setValueFormat(opt.value)}
          options={VALUE_FORMAT_OPTIONS}
          optionIdentifier="value"
          optionDisplayKey="label"
          triggerClassName="w-[100px]"
        />
        <CopyButton
          text={() => generateSecret(valueFormat)}
          label="Copy a new secret"
        />
      </div>
    ),
    children: (
      <Text size="1" color="gray">
        {formatOption.description} A new secret is generated on each copy.
      </Text>
    ),
  };

  return (
    <CardContainer title={TITLE}>
      <StatusCardList
        items={[...LOCAL_CREDENTIALS.map(toItem), SSH_KEY_ITEM, generatorItem]}
      />
    </CardContainer>
  );
};
