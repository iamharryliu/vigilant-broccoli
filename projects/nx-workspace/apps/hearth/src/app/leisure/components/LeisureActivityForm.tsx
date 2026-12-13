'use client';

import { useState } from 'react';

import {
  Button,
  Input,
  Select,
  Textarea,
  Text,
} from '@vigilant-broccoli/react-lib';
import { LEISURE_CATEGORIES, LeisureCategory } from '../../../lib/types';
import { useTranslation } from '../../i18n';

export interface LeisureActivityFormData {
  title: string;
  description: string;
  category: LeisureCategory;
}

interface Props {
  initialData?: Partial<LeisureActivityFormData>;
  onSubmit: (data: LeisureActivityFormData) => void;
  onDelete?: () => void;
  onCancel: () => void;
  isEdit?: boolean;
}

export function LeisureActivityForm({
  initialData,
  onSubmit,
  onDelete,
  onCancel,
  isEdit,
}: Props) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(initialData?.title ?? '');
  const [description, setDescription] = useState(
    initialData?.description ?? '',
  );
  const [category, setCategory] = useState<LeisureCategory>(
    initialData?.category ?? 'Other',
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ title, description, category });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-3 mt-2">
        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            {t('LEISURE.FORM.TITLE')}
          </Text>
          <Input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder={t('LEISURE.FORM.TITLE_PLACEHOLDER')}
            required
          />
        </div>

        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            {t('LEISURE.FORM.DESCRIPTION')}
          </Text>
          <Textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder={t('LEISURE.FORM.NOTES_PLACEHOLDER')}
            rows={2}
          />
        </div>

        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            {t('LEISURE.FORM.CATEGORY')}
          </Text>
          <Select
            value={category}
            onValueChange={setCategory}
            options={LEISURE_CATEGORIES as unknown as LeisureCategory[]}
          />
        </div>

        <div className="flex justify-between gap-2 pt-2">
          <div>
            {isEdit && onDelete && (
              <Button type="button" variant="destructive" onClick={onDelete}>
                {t('COMMON.DELETE')}
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onCancel}>
              {t('COMMON.CANCEL')}
            </Button>
            <Button type="submit">
              {isEdit ? t('COMMON.SAVE') : t('COMMON.ADD')}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
