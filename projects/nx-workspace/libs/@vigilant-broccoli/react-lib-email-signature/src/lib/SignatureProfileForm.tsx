'use client';

import { useContext, useEffect, useState } from 'react';
import { Button, Input, Text } from '@vigilant-broccoli/react-lib';
import {
  EMPTY_SIGNATURE_PROFILE,
  SIGNATURE_PROFILE_FIELDS,
  SignatureProfile,
} from './signature-profile';
import { SignatureManagerContext } from './signature-manager-context';

const PHONE_FIELD = 'phone';

export const SignatureProfileForm = ({
  profile,
  onProfileChange,
}: {
  profile: SignatureProfile;
  onProfileChange: (profile: SignatureProfile) => Promise<void>;
}) => {
  const { copy } = useContext(SignatureManagerContext);
  const [draft, setDraft] = useState({
    ...EMPTY_SIGNATURE_PROFILE,
    ...profile,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft({ ...EMPTY_SIGNATURE_PROFILE, ...profile });
  }, [profile]);

  const dirty = SIGNATURE_PROFILE_FIELDS.some(
    field => draft[field] !== (profile[field] ?? ''),
  );

  // The owner reports failures (e.g. a toast); the draft stays so it can be
  // saved again.
  const save = async () => {
    setSaving(true);
    try {
      await onProfileChange(draft);
    } catch {
      // reported by the owner
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 border border-gray-200 rounded-md p-4 dark:border-gray-700">
      <Text weight="bold" size="2">
        {copy.profileTitle}
      </Text>
      <div className="grid gap-3 md:grid-cols-2">
        {SIGNATURE_PROFILE_FIELDS.map(field => (
          <div key={field}>
            <Text size="1" weight="medium" as="p" mb="1">
              {copy.profileFields[field]}
            </Text>
            <Input
              type={field === PHONE_FIELD ? 'tel' : 'text'}
              value={draft[field]}
              onChange={e =>
                setDraft(prev => ({ ...prev, [field]: e.target.value }))
              }
            />
          </div>
        ))}
      </div>
      <div>
        <Button loading={saving} disabled={!dirty} onClick={save}>
          {copy.profileSave}
        </Button>
      </div>
    </div>
  );
};
