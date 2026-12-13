import { useCallback, useState } from 'react';
import {
  SearchTrigger,
  Text,
  useFocusSearchShortcut,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

export const SearchTriggerDemo = () => {
  const { t } = useTranslation();
  const [count, setCount] = useState(0);
  const open = useCallback(() => setCount(previous => previous + 1), []);
  useFocusSearchShortcut(open);

  return (
    <DemoSection title={t('SEARCH_TRIGGER.TITLE')}>
      <SearchTrigger
        label={t('SEARCH_TRIGGER.LABEL')}
        placeholder={t('SEARCH_TRIGGER.PLACEHOLDER')}
        onClick={open}
        className="sm:w-56"
      />
      <Text size="2" color="gray" role="status">
        {t('SEARCH_TRIGGER.OPENED', { count })}
      </Text>
    </DemoSection>
  );
};
