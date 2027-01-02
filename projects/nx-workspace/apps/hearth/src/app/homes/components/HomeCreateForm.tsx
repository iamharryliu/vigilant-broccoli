'use client';

import { useState } from 'react';
import { Text } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../../i18n';
import { HomeForm } from './HomeForm';

type Props = {
  // Resolves false when the home was not created.
  onSubmit: (name: string, description: string) => Promise<boolean>;
};

export const HomeCreateForm = ({ onSubmit }: Props) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setFailed(false);
    setFailed(!(await onSubmit(name.trim(), description)));
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <Text size="6" weight="bold">
        Create Your Home
      </Text>
      <HomeForm
        name={name}
        description={description}
        onNameChange={setName}
        onDescriptionChange={setDescription}
        onSave={handleSave}
        saving={saving}
      />
      {failed && (
        <Text size="2" color="red" as="p" role="alert">
          {t('HOME_SETTINGS.CREATE_FAILED')}
        </Text>
      )}
    </div>
  );
};
