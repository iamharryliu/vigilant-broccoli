'use client';

import { useState } from 'react';
import { type DateRange } from 'react-day-picker';

import {
  Button,
  Input,
  Select,
  Textarea,
  Text,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../../i18n';
import { DateRangePicker, toMidnight } from './DateRangePicker';

export interface CalendarEventFormData {
  title: string;
  description: string;
  start: string;
  end: string;
  allDay: boolean;
  color: string;
}

interface Props {
  initialData?: Partial<CalendarEventFormData>;
  onSubmit: (data: CalendarEventFormData) => void;
  onDelete?: () => void;
  onCancel: () => void;
  isEdit?: boolean;
}

const NO_COLOR = 'none';

const EVENT_COLORS = [
  { labelKey: 'CALENDAR_EVENT.COLORS.DEFAULT', value: NO_COLOR },
  { labelKey: 'CALENDAR_EVENT.COLORS.BLUE', value: '#3b82f6' },
  { labelKey: 'CALENDAR_EVENT.COLORS.GREEN', value: '#22c55e' },
  { labelKey: 'CALENDAR_EVENT.COLORS.RED', value: '#ef4444' },
  { labelKey: 'CALENDAR_EVENT.COLORS.ORANGE', value: '#f97316' },
  { labelKey: 'CALENDAR_EVENT.COLORS.PURPLE', value: '#a855f7' },
  { labelKey: 'CALENDAR_EVENT.COLORS.PINK', value: '#ec4899' },
  { labelKey: 'CALENDAR_EVENT.COLORS.TEAL', value: '#14b8a6' },
] as const;

export function CalendarEventForm({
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
  const [range, setRange] = useState<DateRange | undefined>(
    initialData?.start
      ? {
          from: new Date(initialData.start),
          to: initialData.end ? new Date(initialData.end) : undefined,
        }
      : undefined,
  );
  const colorOptions = EVENT_COLORS.map(c => ({
    value: c.value,
    label: t(c.labelKey),
  }));
  const [color, setColor] = useState(initialData?.color || NO_COLOR);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!range?.from) return;
    onSubmit({
      title,
      description,
      start: toMidnight(range.from).toISOString(),
      end: toMidnight(range.to ?? range.from).toISOString(),
      allDay: true,
      color: color === NO_COLOR ? '' : color,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-3 mt-2">
        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            {t('CALENDAR_EVENT.TITLE')}
          </Text>
          <Input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder={t('CALENDAR_EVENT.TITLE_PLACEHOLDER')}
            required
          />
        </div>

        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            {t('CALENDAR_EVENT.DESCRIPTION')}
          </Text>
          <Textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder={t('CALENDAR_EVENT.DESCRIPTION_PLACEHOLDER')}
            rows={3}
          />
        </div>

        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            {t('CALENDAR_EVENT.DATES')}
          </Text>
          <DateRangePicker value={range} onChange={setRange} />
        </div>

        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            {t('CALENDAR_EVENT.COLOR')}
          </Text>
          <Select
            value={colorOptions.find(c => c.value === color)}
            onValueChange={c => setColor(c.value)}
            options={colorOptions}
            optionIdentifier="value"
            optionDisplayKey="label"
            placeholder={t('CALENDAR_EVENT.COLORS.DEFAULT')}
            renderItem={c => (
              <div className="flex items-center gap-2">
                {c.value !== NO_COLOR && (
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: c.value,
                      display: 'inline-block',
                    }}
                  />
                )}
                {c.label}
              </div>
            )}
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
            <Button type="submit" disabled={!range?.from}>
              {isEdit ? t('COMMON.SAVE') : t('CALENDAR_EVENT.CREATE')}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
