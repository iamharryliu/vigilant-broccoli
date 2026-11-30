'use client';

import { KeyboardEvent, useState } from 'react';
import { Search } from 'lucide-react';
import { EntryList, ListViewToggle, useListView } from './entry-list';
import {
  LANGUAGE_META,
  LANGUAGE_ORDER,
  type Language,
} from '../constants/language-learning-words';

const SEARCH_PLACEHOLDER = 'Search languages to add';
const EMPTY_LABEL = 'No matching languages';

type LanguagePickerProps = {
  selected: Language[];
  onChange: (languages: Language[]) => void;
};

export const LanguagePicker = ({ selected, onChange }: LanguagePickerProps) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const { view, changeView } = useListView();
  const remove = (language: Language) =>
    onChange(selected.filter(l => l !== language));
  const trimmed = query.trim().toLowerCase();
  const results = LANGUAGE_ORDER.filter(
    language =>
      !selected.includes(language) && language.toLowerCase().includes(trimmed),
  );

  const add = (language: Language) => {
    onChange(
      LANGUAGE_ORDER.filter(l => l === language || selected.includes(l)),
    );
    setQuery('');
    setActiveIndex(0);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!results.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex(index => (index + step + results.length) % results.length);
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const language = results[activeIndex];
      if (language) add(language);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <div className="relative min-w-0 flex-1">
          <div className="flex items-center gap-2 rounded-md border border-gray-300 px-3 dark:border-gray-600">
            <Search size={16} aria-hidden="true" className="shrink-0" />
            <input
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onKeyDown={handleKeyDown}
              placeholder={SEARCH_PLACEHOLDER}
              aria-label={SEARCH_PLACEHOLDER}
              className="h-10 w-full bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100"
            />
          </div>
          {isFocused && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-md border border-gray-200 bg-white p-1 shadow-md dark:border-gray-700 dark:bg-gray-900">
              {results.length === 0 && (
                <li className="px-3 py-2 text-center text-sm">{EMPTY_LABEL}</li>
              )}
              {results.map((language, index) => (
                <li key={language}>
                  <button
                    type="button"
                    // Keeps the input focused so the click lands before blur hides the list.
                    onMouseDown={e => e.preventDefault()}
                    onMouseMove={() => setActiveIndex(index)}
                    onClick={() => add(language)}
                    className={`w-full rounded px-3 py-2 text-left text-sm text-gray-900 dark:text-gray-100 ${index === activeIndex ? 'bg-gray-100 dark:bg-gray-800' : ''}`}
                  >
                    {LANGUAGE_META[language].flag} {language}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ListViewToggle view={view} onChange={changeView} />
      </div>
      <EntryList
        items={selected.map(language => ({
          key: language,
          label: language,
          prefix: LANGUAGE_META[language].flag,
        }))}
        view={view}
        onRemove={key => remove(key as Language)}
      />
    </div>
  );
};
