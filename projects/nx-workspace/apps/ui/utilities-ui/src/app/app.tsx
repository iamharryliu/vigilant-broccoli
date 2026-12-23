import { useState } from 'react';
import {
  CollapsibleList,
  SEARCH_INPUT_SIZE,
  SearchInput,
  ThemeProvider,
} from '@vigilant-broccoli/react-lib';
import { UTILITY_ITEMS } from './utilities.const';

const THEME_STORAGE_KEY = 'utilities-ui-theme';
const STORAGE_KEY_PREFIX = 'utilities';
const SEARCH_PLACEHOLDER = 'Search utilities...';
const NO_RESULTS_TEXT = 'No utilities match your search.';

export const App = () => {
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const filteredItems = UTILITY_ITEMS.filter(item =>
    item.title?.toLowerCase().includes(normalizedQuery),
  );

  return (
    <ThemeProvider storageKey={THEME_STORAGE_KEY}>
      <main className="mx-auto w-full max-w-xl px-4 py-6">
        <h1 className="mb-4 text-2xl font-bold">Utilities</h1>
        <SearchInput
          inputSize={SEARCH_INPUT_SIZE.DEFAULT}
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onClear={() => setQuery('')}
          placeholder={SEARCH_PLACEHOLDER}
          aria-label={SEARCH_PLACEHOLDER}
          autoFocus
          containerClassName="mb-4"
        />
        {filteredItems.length ? (
          <CollapsibleList
            items={filteredItems}
            storageKeyPrefix={STORAGE_KEY_PREFIX}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{NO_RESULTS_TEXT}</p>
        )}
      </main>
    </ThemeProvider>
  );
};

export default App;
