import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SearchDialog as LibSearchDialog,
  SEARCH_MATCH_MODE,
  useFocusSearchShortcut,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import {
  buildGithubSearchEntries,
  buildSearchEntries,
} from '../consts/searchEntries';
import type { SearchEntry } from '../consts/searchEntries';
import { fetchGithubRepos } from '../consts/githubRepos';
import type { GithubRepoInfo } from '../consts/githubRepos';
import { SearchContext } from './search-context';

export function SearchProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [repos, setRepos] = useState<GithubRepoInfo[]>([]);
  const [reposRequested, setReposRequested] = useState(false);

  // Repos come from the unauthenticated GitHub API (rate limited), so fetch
  // once on first open; a failure just leaves repos out of the results.
  useEffect(() => {
    if (!open || reposRequested) return;
    setReposRequested(true);
    fetchGithubRepos(new AbortController().signal)
      .then(setRepos)
      .catch(() => undefined);
  }, [open, reposRequested]);

  const entries = useMemo(
    () => [
      ...buildSearchEntries(t as (key: never) => string),
      ...buildGithubSearchEntries(t as (key: never) => string, repos),
    ],
    [t, repos],
  );

  const openDialog = useCallback(() => setOpen(true), []);
  useFocusSearchShortcut(openDialog);

  const select = (entry: SearchEntry) => {
    if (entry.route) navigate(entry.href);
    else window.location.href = entry.href;
  };

  return (
    <SearchContext.Provider value={openDialog}>
      <LibSearchDialog
        open={open}
        onOpenChange={setOpen}
        items={entries}
        onSelect={select}
        matchMode={SEARCH_MATCH_MODE.TOKENS}
        title={t('SEARCH.TITLE')}
        description={t('SEARCH.DESCRIPTION')}
        placeholder={t('SEARCH.PLACEHOLDER')}
        emptyLabel={t('SEARCH.EMPTY')}
      />
      {children}
    </SearchContext.Provider>
  );
}
