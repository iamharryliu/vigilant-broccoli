'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Input, Text } from '@vigilant-broccoli/react-lib';
import {
  DEFAULT_SIGNATURE_MANAGER_COPY,
  SignatureManagerCopy,
} from './signature-copy';
import {
  EMPTY_SIGNATURE_PROFILE,
  SIGNATURE_PROFILE_FIELDS,
  SignatureProfile,
  SignatureProfileField,
} from './signature-profile';

const PHONE_FIELD = 'phone';
const AUTOSAVE_DELAY_MS = 800;
const LINK_FIELDS: SignatureProfileField[] = [
  'website',
  'linkedin',
  'github',
  'calendar',
];
const DETAIL_FIELDS = SIGNATURE_PROFILE_FIELDS.filter(
  field => !LINK_FIELDS.includes(field),
);

const SAVE_STATUS = {
  IDLE: 'idle',
  SAVING: 'saving',
  SAVED: 'saved',
  ERROR: 'error',
} as const;

type SaveStatus = (typeof SAVE_STATUS)[keyof typeof SAVE_STATUS];

const isDirty = (draft: SignatureProfile, saved: SignatureProfile) =>
  SIGNATURE_PROFILE_FIELDS.some(field => draft[field] !== saved[field]);

// `profile` seeds the form once; later edits are saved on their own, so a
// slow save never overwrites what the user has typed since.
export const SignatureProfileForm = ({
  profile,
  onProfileChange,
  copy: copyOverrides,
}: {
  profile: SignatureProfile;
  onProfileChange: (profile: SignatureProfile) => Promise<void>;
  copy?: Partial<SignatureManagerCopy>;
}) => {
  const copy = useMemo(
    () => ({ ...DEFAULT_SIGNATURE_MANAGER_COPY, ...copyOverrides }),
    [copyOverrides],
  );
  const [draft, setDraft] = useState<SignatureProfile>({
    ...EMPTY_SIGNATURE_PROFILE,
    ...profile,
  });
  const [status, setStatus] = useState<SaveStatus>(SAVE_STATUS.IDLE);
  const savedRef = useRef(draft);
  const latestRef = useRef({ draft, onProfileChange });
  latestRef.current = { draft, onProfileChange };

  // The owner reports failures (e.g. a toast); the next edit retries.
  const save = async (next: SignatureProfile) => {
    setStatus(SAVE_STATUS.SAVING);
    try {
      await latestRef.current.onProfileChange(next);
      savedRef.current = next;
      setStatus(SAVE_STATUS.SAVED);
    } catch {
      setStatus(SAVE_STATUS.ERROR);
    }
  };

  useEffect(() => {
    if (!isDirty(draft, savedRef.current)) return;
    const timer = setTimeout(() => void save(draft), AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  // Leaving the tab inside the debounce window must not drop the last edit.
  useEffect(
    () => () => {
      const { draft: latest, onProfileChange: flush } = latestRef.current;
      if (isDirty(latest, savedRef.current))
        void flush(latest).catch(() => undefined);
    },
    [],
  );

  const renderField = (field: SignatureProfileField) => (
    <div key={field}>
      <Text size="1" weight="medium" as="p" mb="1">
        {copy.profileFields[field]}
      </Text>
      <Input
        type={field === PHONE_FIELD ? 'tel' : 'text'}
        value={draft[field]}
        onChange={e => setDraft(prev => ({ ...prev, [field]: e.target.value }))}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        {DETAIL_FIELDS.map(renderField)}
      </div>
      {LINK_FIELDS.map(renderField)}
      <Text size="1" color="gray">
        {status === SAVE_STATUS.SAVING && copy.profileSaving}
        {status === SAVE_STATUS.SAVED && copy.profileSaved}
        {status === SAVE_STATUS.ERROR && copy.profileSaveFailed}
      </Text>
    </div>
  );
};
