'use client';

import { useEffect, useState } from 'react';
import { CardSkeleton } from '@vigilant-broccoli/react-lib';
import { toast } from '@vigilant-broccoli/react-lib/toaster';
import {
  EMPTY_SIGNATURE_PROFILE,
  SignatureProfile,
  SignatureProfileForm,
} from '@vigilant-broccoli/react-lib-email-signature';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import { API_ENDPOINTS } from '../../constants/api-endpoints';
import {
  errorMessage,
  isReconnectError,
  jsonInit,
  request,
} from './email-signature-request';

const LOAD_ERROR = 'Failed to load profile';
const PUSH_FAILED = 'Gmail signature not updated';
const RECONNECT_HINT =
  'Sign in with Google again to grant the Gmail settings permission.';

export function ProfileSettings() {
  const [profile, setProfile] = useState<SignatureProfile>(
    EMPTY_SIGNATURE_PROFILE,
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    request(API_ENDPOINTS.EMAIL_SIGNATURE_PROFILE)
      .then(response => response.json())
      .then(({ profile: saved }: { profile: SignatureProfile }) =>
        setProfile(saved),
      )
      .catch(() => toast.error(LOAD_ERROR))
      .finally(() => setLoaded(true));
  }, []);

  const saveProfile = async (next: SignatureProfile) => {
    try {
      await request(
        API_ENDPOINTS.EMAIL_SIGNATURE_PROFILE,
        jsonInit(HTTP_METHOD.PUT, next),
      );
    } catch (error) {
      toast.error(PUSH_FAILED, {
        description: isReconnectError(error)
          ? RECONNECT_HINT
          : errorMessage(error),
      });
      throw error;
    }
  };

  if (!loaded) return <CardSkeleton rows={3} />;

  return (
    <SignatureProfileForm profile={profile} onProfileChange={saveProfile} />
  );
}
