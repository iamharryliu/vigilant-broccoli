'use client';

import { Checklist } from '../components/Checklist';
import { useTranslation } from '../i18n';

type Props = {
  onCalendarEventAdded?: () => void;
  fill?: boolean;
};

export function KitchenChoresList({ onCalendarEventAdded, fill }: Props) {
  const { t } = useTranslation();
  return (
    <Checklist
      endpoint="/api/kitchen-chores"
      storageKeyPrefix="kitchen-chores"
      addPlaceholder={t('KITCHEN_CHORES.ADD_PLACEHOLDER')}
      emptyText={t('KITCHEN_CHORES.EMPTY')}
      onCalendarEventAdded={onCalendarEventAdded}
      fill={fill}
    />
  );
}
