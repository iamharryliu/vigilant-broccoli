'use client';

import { Button, Input, Text } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../../i18n';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

type Props = {
  name: string;
  description: string;
  onNameChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  status?: SaveStatus;
  onSave?: () => void;
  saveLabel?: string;
  saving?: boolean;
  disabled?: boolean;
};

export const HomeForm = ({
  name,
  description,
  onNameChange,
  onDescriptionChange,
  status,
  onSave,
  saveLabel = 'Save',
  saving = false,
  disabled = false,
}: Props) => {
  const { t } = useTranslation();
  const statusLabel: Record<SaveStatus, string> = {
    idle: '',
    saving: t('HOME_SETTINGS.FORM.SAVING'),
    saved: t('HOME_SETTINGS.FORM.SAVED'),
    error: t('HOME_SETTINGS.FORM.SAVE_FAILED'),
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="flex items-center justify-between mb-1">
          <Text size="1" weight="medium" as="p">
            {t('HOME_SETTINGS.FORM.NAME')}
          </Text>
          {!disabled && status && (
            <Text
              size="1"
              color={status === 'error' ? 'red' : 'gray'}
              className={`transition-opacity duration-300 ${
                status === 'idle' ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {statusLabel[status]}
            </Text>
          )}
        </div>
        <Input
          value={name}
          onChange={e => onNameChange(e.target.value)}
          placeholder={t('HOME_SETTINGS.FORM.NAME_PLACEHOLDER')}
          disabled={disabled}
        />
      </div>
      <div>
        <Text size="1" weight="medium" as="p" mb="1">
          {t('HOME_SETTINGS.FORM.DESCRIPTION')}
        </Text>
        <Input
          value={description}
          onChange={e => onDescriptionChange(e.target.value)}
          placeholder={t('HOME_SETTINGS.FORM.DESCRIPTION_PLACEHOLDER')}
          disabled={disabled}
        />
      </div>
      {onSave && (
        <Button
          onClick={onSave}
          disabled={saving || !name.trim()}
          className="cursor-pointer"
        >
          {saveLabel}
        </Button>
      )}
    </div>
  );
};
