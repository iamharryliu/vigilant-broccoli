'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Callout,
  CalloutText,
  CardSkeleton,
  Text,
} from '@vigilant-broccoli/react-lib';
import { toast } from '@vigilant-broccoli/react-lib/toaster';
import {
  EMPTY_SIGNATURE_PROFILE,
  recipientFromFullName,
  SignatureManager,
  SignatureProfile,
  SignatureRecipient,
  SignatureTemplate,
} from '@vigilant-broccoli/react-lib-email-signature';
import {
  HTTP_HEADERS,
  HTTP_METHOD,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { authFetch, signInWithGoogle, useAuth } from '../../../../libs/auth';
import { API_ENDPOINTS } from '../../constants/api-endpoints';
import type { EmailSignature } from '../../constants/email-signatures';

const LOAD_ERROR = 'Failed to load signatures';
const PROFILE_SAVED = 'Signature details saved';
const REQUEST_ERROR = 'Request failed';
const PUSHED_TO_GMAIL = 'Signature is live in Gmail';
const PUSH_FAILED = 'Gmail signature not updated';
const CREATED = 'Signature created';
const UPDATED = 'Signature updated';
const DELETED = 'Signature deleted';
const RECONNECT_LABEL = 'Reconnect Google';
const RECONNECT_DESCRIPTION =
  'Updating your Gmail signature needs Google access with the Gmail settings permission. Reconnect to grant it; you stay signed in.';
const INTRO =
  'Click a signature to make it your Gmail signature. Editing the selected one updates Gmail straight away. Your name comes from your Google account; the other details come from the form below.';

const RECONNECT_STATUSES: number[] = [
  HTTP_STATUS_CODES.UNAUTHORIZED,
  HTTP_STATUS_CODES.FORBIDDEN,
];

type RequestError = Error & { status: number };

const isReconnectError = (error: unknown) =>
  RECONNECT_STATUSES.includes((error as Partial<RequestError>)?.status ?? 0);

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : REQUEST_ERROR;

const request = async (url: string, init?: RequestInit) => {
  const response = await authFetch(url, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw Object.assign(new Error(body.error ?? REQUEST_ERROR), {
      status: response.status,
    });
  }
  return response;
};

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: HTTP_HEADERS.CONTENT_TYPE.JSON,
  body: JSON.stringify(body),
});

const toTemplate = ({ id, label, template }: EmailSignature) => ({
  id,
  label,
  template,
});

export function EmailSignatureDemo() {
  const session = useAuth();
  const [templates, setTemplates] = useState<SignatureTemplate[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [profile, setProfile] = useState<SignatureProfile>(
    EMPTY_SIGNATURE_PROFILE,
  );
  const [loaded, setLoaded] = useState(false);
  const [needsReconnect, setNeedsReconnect] = useState(false);

  const recipient = useMemo<SignatureRecipient | undefined>(() => {
    const email = session?.user.email;
    if (!email) return undefined;
    const metadata = session.user.user_metadata ?? {};
    return recipientFromFullName(email, metadata.full_name ?? metadata.name);
  }, [session]);

  useEffect(() => {
    request(API_ENDPOINTS.EMAIL_SIGNATURE_PROFILE)
      .then(response => response.json())
      .then(({ profile }: { profile: SignatureProfile }) => setProfile(profile))
      .catch(() => toast.error(LOAD_ERROR));
    request(API_ENDPOINTS.EMAIL_SIGNATURES)
      .then(response => response.json())
      .then(({ signatures }: { signatures: EmailSignature[] }) => {
        setTemplates(signatures.map(toTemplate));
        setSelectedId(signatures.find(item => item.isSelected)?.id ?? '');
      })
      .catch(() => toast.error(LOAD_ERROR))
      .finally(() => setLoaded(true));
  }, []);

  const reportGmailError = (error: unknown) => {
    if (isReconnectError(error)) setNeedsReconnect(true);
    toast.error(PUSH_FAILED, { description: errorMessage(error) });
  };

  const withErrorToast = async <T,>(action: () => Promise<T>) => {
    try {
      return await action();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  const selectTemplate = async (template: SignatureTemplate) => {
    const previousId = selectedId;
    setSelectedId(template.id);
    try {
      await request(
        API_ENDPOINTS.emailSignatureSelect(template.id),
        jsonInit(HTTP_METHOD.POST, {}),
      );
      setNeedsReconnect(false);
      toast.success(PUSHED_TO_GMAIL);
    } catch (error) {
      setSelectedId(previousId);
      reportGmailError(error);
    }
  };

  const createTemplate = (form: SignatureTemplate) =>
    withErrorToast(async () => {
      const response = await request(
        API_ENDPOINTS.EMAIL_SIGNATURES,
        jsonInit(HTTP_METHOD.POST, {
          label: form.label,
          template: form.template,
        }),
      );
      toast.success(CREATED);
      return toTemplate(await response.json());
    });

  const updateTemplate = async (item: SignatureTemplate) => {
    try {
      const response = await request(
        API_ENDPOINTS.emailSignature(item.id),
        jsonInit(HTTP_METHOD.PATCH, {
          label: item.label,
          template: item.template,
        }),
      );
      const { pushed }: { pushed: boolean } = await response.json();
      if (pushed) setNeedsReconnect(false);
      toast.success(pushed ? PUSHED_TO_GMAIL : UPDATED);
    } catch (error) {
      if (item.id === selectedId) reportGmailError(error);
      else toast.error(errorMessage(error));
      throw error;
    }
  };

  const saveProfile = async (next: SignatureProfile) => {
    try {
      const response = await request(
        API_ENDPOINTS.EMAIL_SIGNATURE_PROFILE,
        jsonInit(HTTP_METHOD.PUT, next),
      );
      const { profile: saved, pushed } = (await response.json()) as {
        profile: SignatureProfile;
        pushed: boolean;
      };
      setProfile(saved);
      if (pushed) setNeedsReconnect(false);
      toast.success(pushed ? PUSHED_TO_GMAIL : PROFILE_SAVED);
    } catch (error) {
      reportGmailError(error);
      throw error;
    }
  };

  const deleteTemplate = (id: string) =>
    withErrorToast(async () => {
      await request(API_ENDPOINTS.emailSignature(id), {
        method: HTTP_METHOD.DELETE,
      });
      if (id === selectedId) setSelectedId('');
      toast.success(DELETED);
    });

  if (!loaded) return <CardSkeleton rows={3} />;

  return (
    <div className="flex flex-col gap-4">
      <Text size="2" color="gray">
        {INTRO}
      </Text>
      {needsReconnect && (
        <Callout color="orange">
          <CalloutText>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{RECONNECT_DESCRIPTION}</span>
              <Button onClick={() => void signInWithGoogle()}>
                {RECONNECT_LABEL}
              </Button>
            </div>
          </CalloutText>
        </Callout>
      )}
      <SignatureManager
        templates={templates}
        setTemplates={setTemplates}
        selectedId={selectedId}
        selectTemplate={selectTemplate}
        createTemplate={createTemplate}
        updateTemplate={updateTemplate}
        deleteTemplate={deleteTemplate}
        recipient={recipient}
        profile={profile}
        onProfileChange={saveProfile}
      />
    </div>
  );
}
