import { SearchTrigger } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { useOpenSearch } from './search-context';

export function SearchButton() {
  const { t } = useTranslation();
  const openSearch = useOpenSearch();
  if (!openSearch) return null;

  return (
    <SearchTrigger
      label={t('SEARCH.OPEN')}
      placeholder={t('SEARCH.PLACEHOLDER')}
      onClick={openSearch}
      className="min-w-0 sm:w-56"
    />
  );
}
