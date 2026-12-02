'use client';

import { Checklist } from '../components/Checklist';
import { useTranslation } from '../i18n';
import { type GrocerySortMode } from './grocery-sections.consts';

export const GROCERY_STORAGE_KEY_PREFIX = 'grocery';

type Props = {
  sortMode: GrocerySortMode;
  refreshSignal?: number;
  onCalendarEventAdded?: () => void;
  fill?: boolean;
};

export function GroceryList({
  sortMode,
  refreshSignal,
  onCalendarEventAdded,
  fill,
}: Props) {
  const { t } = useTranslation();
  return (
    <Checklist
      endpoint="/api/grocery"
      storageKeyPrefix={GROCERY_STORAGE_KEY_PREFIX}
      addPlaceholder={t('GROCERY.ADD_PLACEHOLDER')}
      emptyText={t('GROCERY.EMPTY')}
      refreshSignal={refreshSignal}
      onCalendarEventAdded={onCalendarEventAdded}
      sectionSortMode={sortMode}
      fill={fill}
    />
  );
}
