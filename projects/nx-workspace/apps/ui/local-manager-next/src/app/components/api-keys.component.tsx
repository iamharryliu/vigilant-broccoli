'use client';
import {
  Badge,
  Button,
  Callout,
  CalloutText,
  Checkbox,
  Code,
  Input,
  MonospaceText,
  Switch,
  Text,
} from '@vigilant-broccoli/react-lib';
import {
  CRUDFormProps,
  CRUDItemTable,
  CRUDTableColumn,
} from '@vigilant-broccoli/react-lib-crud-list';
import { FORM_TYPE, VB_EXPRESS_SERVICE } from '@vigilant-broccoli/common-js';
import { useEffect, useState } from 'react';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { authFetch } from '../../../libs/auth';

const ALL_SERVICES = Object.values(VB_EXPRESS_SERVICE);
const DEFAULT_EMAIL = 'harryliu1995@gmail.com';
const KEY_START_LENGTH = 6;
const NEVER = 'never';
const FETCH_ERROR = 'Failed to fetch API keys';
const CREATE_ERROR = 'Failed to create API key';
const UPDATE_ERROR = 'Failed to update API key';
const DELETE_ERROR = 'Failed to delete API key';
const SHOW_ONCE_NOTICE =
  'Copy this key now — it is only shown once and cannot be recovered.';
const EMPTY_MESSAGE = 'No API keys.';

const LIST_COPY = {
  LIST: {
    TITLE: 'API Keys',
    EMPTY_MESSAGE,
  },
  [FORM_TYPE.CREATE]: {
    TITLE: 'Create API Key',
    DESCRIPTION: 'The key value is shown once after creation.',
  },
  [FORM_TYPE.UPDATE]: {
    TITLE: 'Update API Key',
    DESCRIPTION: 'Rename the key or change its service access.',
  },
};

interface ApiKeyItem {
  id: string;
  name: string;
  email: string;
  services: string[];
  start: string | null;
  enabled: boolean;
  createdAt: string | null;
  lastRequest: string | null;
}

const CREATE_FORM_DEFAULT_VALUES: ApiKeyItem = {
  id: '',
  name: '',
  email: DEFAULT_EMAIL,
  services: ALL_SERVICES,
  start: null,
  enabled: true,
  createdAt: null,
  lastRequest: null,
};

const SHORT_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
};

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString('en-US', SHORT_DATE_FORMAT)
    : NEVER;

export const ApiKeysComponent = () => {
  const [items, setItems] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mintedKey, setMintedKey] = useState<string | null>(null);

  useEffect(() => {
    const fetchKeys = async () => {
      try {
        const response = await authFetch(API_ENDPOINTS.API_KEYS);
        if (!response.ok) throw new Error(FETCH_ERROR);
        const data = await response.json();
        setItems(data.keys);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : FETCH_ERROR);
      } finally {
        setLoading(false);
      }
    };
    fetchKeys();
  }, []);

  const createItem = async (item: ApiKeyItem) => {
    const response = await authFetch(API_ENDPOINTS.API_KEYS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: item.email,
        name: item.name,
        services: item.services,
      }),
    });
    if (!response.ok) throw new Error(CREATE_ERROR);
    const data = await response.json();
    setMintedKey(data.key);
    setError(null);
    return {
      ...item,
      id: data.id,
      start: data.key.slice(0, KEY_START_LENGTH),
      createdAt: new Date().toISOString(),
    };
  };

  const updateItem = async (item: ApiKeyItem) => {
    const response = await authFetch(`${API_ENDPOINTS.API_KEYS}/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: item.name, services: item.services }),
    });
    if (!response.ok) {
      setError(UPDATE_ERROR);
      throw new Error(UPDATE_ERROR);
    }
    setError(null);
  };

  const deleteItem = async (id: string | number) => {
    const response = await authFetch(`${API_ENDPOINTS.API_KEYS}/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      setError(DELETE_ERROR);
      throw new Error(DELETE_ERROR);
    }
    setError(null);
  };

  const toggleEnabled = async (id: string, enabled: boolean) => {
    const response = await authFetch(`${API_ENDPOINTS.API_KEYS}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    if (!response.ok) {
      setError(UPDATE_ERROR);
      return;
    }
    setError(null);
    setItems(current =>
      current.map(item => (item.id === id ? { ...item, enabled } : item)),
    );
  };

  const columns: CRUDTableColumn<ApiKeyItem>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: item => <Text weight="medium">{item.name}</Text>,
    },
    {
      key: 'start',
      header: 'Key',
      cell: item => <Code size="1">{item.start}…</Code>,
    },
    {
      key: 'email',
      header: 'Email',
      cell: item => (
        <Text size="1" color="gray">
          {item.email}
        </Text>
      ),
    },
    {
      key: 'services',
      header: 'Services',
      cell: item => (
        <div className="flex flex-wrap gap-1">
          {item.services.length === ALL_SERVICES.length ? (
            <Badge color="blue" size="1">
              all services
            </Badge>
          ) : (
            item.services.map(service => (
              <Badge key={service} size="1">
                {service}
              </Badge>
            ))
          )}
        </div>
      ),
    },
    {
      key: 'lastRequest',
      header: 'Last used',
      cell: item => formatDate(item.lastRequest),
      className: 'whitespace-nowrap',
    },
    {
      key: 'createdAt',
      header: 'Created',
      cell: item => formatDate(item.createdAt),
      className: 'whitespace-nowrap',
    },
    {
      key: 'enabled',
      header: 'Enabled',
      cell: item => (
        <Text size="1" as="label">
          <div className="flex items-center gap-2">
            <Switch
              checked={item.enabled}
              onCheckedChange={checked => toggleEnabled(item.id, checked)}
            />
            {item.enabled ? 'Enabled' : 'Disabled'}
          </div>
        </Text>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <Callout color="red">
          <CalloutText>{error}</CalloutText>
        </Callout>
      )}
      {mintedKey && (
        <Callout color="green">
          <CalloutText>
            <div className="flex flex-col gap-1">
              <Text size="1">{SHOW_ONCE_NOTICE}</Text>
              <MonospaceText text={mintedKey} />
            </div>
          </CalloutText>
        </Callout>
      )}
      <CRUDItemTable
        items={items}
        setItems={setItems}
        columns={columns}
        FormComponent={ApiKeyForm}
        createItem={createItem}
        createItemFormDefaultValues={CREATE_FORM_DEFAULT_VALUES}
        updateItem={updateItem}
        deleteItem={deleteItem}
        copy={{
          ...LIST_COPY,
          LIST: {
            ...LIST_COPY.LIST,
            EMPTY_MESSAGE: loading ? '' : EMPTY_MESSAGE,
          },
        }}
      />
    </div>
  );
};

const ApiKeyForm = ({
  formType,
  initialFormValues,
  submitHandler,
}: CRUDFormProps<ApiKeyItem>) => {
  const [item, setItem] = useState(initialFormValues);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleService = (service: string) => {
    setItem(current => ({
      ...current,
      services: current.services.includes(service)
        ? current.services.filter(entry => entry !== service)
        : [...current.services, service],
    }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setFormError(null);
    try {
      await submitHandler(item, formType);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : CREATE_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-3">
      {formError && (
        <Callout color="red">
          <CalloutText>{formError}</CalloutText>
        </Callout>
      )}
      <Input
        placeholder="Key name (e.g. hearth)"
        value={item.name}
        onChange={event => setItem({ ...item, name: event.target.value })}
      />
      {formType === FORM_TYPE.CREATE && (
        <Input
          placeholder="Account email"
          value={item.email}
          onChange={event => setItem({ ...item, email: event.target.value })}
        />
      )}
      <div className="grid grid-cols-3 gap-2">
        {ALL_SERVICES.map(service => (
          <Text key={service} size="1" as="label">
            <div className="flex items-center gap-1">
              <Checkbox
                checked={item.services.includes(service)}
                onCheckedChange={() => toggleService(service)}
              />
              {service}
            </div>
          </Text>
        ))}
      </div>
      <Button
        variant="secondary"
        onClick={() =>
          setItem({
            ...item,
            services:
              item.services.length === ALL_SERVICES.length ? [] : ALL_SERVICES,
          })
        }
      >
        Toggle all services
      </Button>
      <Button
        onClick={handleSubmit}
        loading={submitting}
        disabled={!item.name || !item.email || !item.services.length}
        className="w-full"
      >
        Submit
      </Button>
    </div>
  );
};
