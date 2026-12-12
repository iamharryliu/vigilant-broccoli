'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSeenWords } from '../../hooks/useSeenWords';
import { useAutoplayLanguages } from '../../hooks/useAutoplayLanguages';
import { SPEECH_SPEEDS, useSpeechSpeed } from '../../hooks/useSpeechSpeed';
import { useVisibleLanguages } from '../../hooks/useVisibleLanguages';
import {
  SPEECH_LANGUAGE_ATTRIBUTE,
  useSpeakOnSelect,
} from '../../hooks/useSpeakOnSelect';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import { AudioButton } from '@vigilant-broccoli/react-lib-media';
import {
  badgeVariants,
  DangerCard,
  DeleteItemConfirmationDialog,
  SegmentedControl,
  Select,
  IconTabList,
  Tabs,
} from '@vigilant-broccoli/react-lib';
import { useTextToSpeech } from '@vigilant-broccoli/react-lib-speech';
import {
  ArrowLeftRight,
  Eye,
  Loader2,
  type LucideIcon,
  MessageSquareText,
  PlayCircle,
  Settings,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { API_ENDPOINTS } from '../../constants/api-endpoints';
import {
  LANGUAGE,
  LANGUAGE_META,
  WORD_TYPE,
  type Language,
  type SentenceResult,
  type WordResult,
  type WordType,
} from '../../constants/language-learning-words';
import { EntryList, ListViewToggle, useListView } from './entry-list.component';
import { LanguagePicker } from './language-picker.component';
import { LearnWordDialog } from './learn-word-dialog.component';
import { SentenceText } from './sentence-text.component';
import { authFetch } from '../../../../libs/auth';

// Caps the prompt size; older seen words stay stored but are no longer sent.
const EXCLUDE_LIMIT = 300;
const SEEN_LABEL = 'Seen words';
const CLEAR_ALL_LABEL = 'Clear all';
const CLEAR_CONFIRM = 'Clear all seen words? They can come up again.';
const CLEAR_DESCRIPTION = 'Removes every word from the Seen list.';
const ANTONYM_LABEL = 'Opposite';
const COPY_LABEL = 'Copy';
const COPIED_LABEL = 'Copied';
const COPIED_DURATION_MS = 1500;
const WORD_TYPE_LABEL = 'Word type';
const WORD_TYPE_SELECT_ID = 'word-type-select';
const LEARN_LABEL = 'Learn';
const AUTOPLAY_LABEL = 'Autoplay';
const SENTENCE_LABEL = 'Example sentence';
const ID_SEPARATOR = ':';
const SENTENCE_ID_SUFFIX = `${ID_SEPARATOR}sentence`;
// Matches no speaker button, so speaking a selection lights none of them up.
const SELECTION_ID_SUFFIX = `${ID_SEPARATOR}selection`;
const LOADING_LABEL = 'Loading words';
const ERROR_MESSAGE =
  'Could not load a word. Tap the next button to try again.';
// Pause between a word and its sentence, and between autoplay languages.
const SPEECH_GAP_MS = 400;

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

const TAB = {
  LEARN: 'learn',
  SEEN: 'seen',
  SETTINGS: 'settings',
} as const;
type Tab = (typeof TAB)[keyof typeof TAB];

const TABS: { tab: Tab; label: string; Icon: LucideIcon }[] = [
  { tab: TAB.LEARN, label: 'Learn new words', Icon: Sparkles },
  { tab: TAB.SEEN, label: 'Seen', Icon: Eye },
  { tab: TAB.SETTINGS, label: 'Settings', Icon: Settings },
];

const SPEED_LABEL = 'Speech speed';
const LANGUAGES_LABEL = 'Languages shown';

const TYPE_ALL = 'All';
type WordTab = typeof TYPE_ALL | WordType;

const TYPE_LABELS: Record<WordTab, string> = {
  [TYPE_ALL]: 'All',
  [WORD_TYPE.NOUN]: 'Nouns',
  [WORD_TYPE.ADJECTIVE]: 'Adjectives',
  [WORD_TYPE.VERB]: 'Verbs',
  [WORD_TYPE.PHRASE]: 'Phrases',
};
const TYPE_OPTIONS = Object.keys(TYPE_LABELS) as WordTab[];

export const LanguageLearningComponent = () => {
  const [result, setResult] = useState<WordResult | null>(null);
  const [tab, setTab] = useState<Tab>(TAB.LEARN);
  const [wordTab, setWordTab] = useState<WordTab>(TYPE_ALL);
  // Starts true: the mount effect requests the first word.
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [pendingWord, setPendingWord] = useState<{
    language: Language;
    word: string;
  } | null>(null);
  const [sentences, setSentences] = useState<
    Partial<Record<Language, SentenceResult>>
  >({});
  const [sentenceLoading, setSentenceLoading] = useState<Language | null>(null);
  const [copiedLanguage, setCopiedLanguage] = useState<Language | null>(null);
  const copiedTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { seen, seenRef, hydrate, add, remove, clear } = useSeenWords();
  const {
    visible: visibleLanguages,
    visibleRef,
    hydrate: hydrateLanguages,
    update: updateLanguages,
  } = useVisibleLanguages();
  const {
    speed,
    hydrate: hydrateSpeed,
    update: updateSpeed,
  } = useSpeechSpeed();
  const {
    autoplay,
    autoplayRef,
    hydrate: hydrateAutoplay,
    toggle: toggleAutoplay,
  } = useAutoplayLanguages();
  const requestId = useRef(0);
  // Bumped by each autoplay run and manual playback, so only the latest goes on.
  const playbackId = useRef(0);
  const listRef = useRef<HTMLUListElement>(null);
  const { speak, prefetch } = useTextToSpeech({
    authFetch,
    endpoint: API_ENDPOINTS.TEXT_TO_SPEECH,
    cacheAudio: true,
  });

  // `word` loads that specific word instead of a random one; `wordLanguage`
  // says which language it is in when it is not English (a clicked synonym).
  const loadWord = useCallback(
    async (nextTab: WordTab, word?: string, wordLanguage?: Language) => {
      const id = ++requestId.current;
      setIsLoading(true);
      setHasError(false);
      try {
        const res = await authFetch(API_ENDPOINTS.LANGUAGE_LEARNING_WORD, {
          method: HTTP_METHOD.POST,
          body: JSON.stringify({
            type: nextTab === TYPE_ALL ? undefined : nextTab,
            exclude: seenRef.current.slice(-EXCLUDE_LIMIT),
            word,
            wordLanguage,
            languages: visibleRef.current,
          }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as WordResult;
        if (id !== requestId.current) return;
        add(next.entry[LANGUAGE.ENGLISH].word);
        setResult(next);
        setSentences({});
      } catch {
        if (id === requestId.current) setHasError(true);
      } finally {
        if (id === requestId.current) setIsLoading(false);
      }
    },
    [add, seenRef, visibleRef],
  );

  // Hydrate before the first load so the stored list reaches the LLM.
  useEffect(() => {
    hydrate();
    hydrateLanguages();
    hydrateAutoplay();
    hydrateSpeed();
    loadWord(TYPE_ALL);
  }, [hydrate, hydrateLanguages, hydrateAutoplay, hydrateSpeed, loadWord]);

  const { view, changeView } = useListView();

  // Leaves the Seen tab to study the word again, under the current type filter.
  const learnAgain = (word: string) => {
    setTab(TAB.LEARN);
    loadWord(wordTab, word);
  };

  // The server only translates the languages it was asked for, so a language
  // turned on after this word loaded needs the same word loaded again.
  const changeLanguages = (next: Language[]) => {
    updateLanguages(next);
    if (result && next.some(language => !result.entry[language].word))
      loadWord(wordTab, result.entry[LANGUAGE.ENGLISH].word);
  };

  const selectWordTab = (next: WordTab) => {
    setWordTab(next);
    loadWord(next);
  };

  const copyWord = async (language: Language, word: string) => {
    await navigator.clipboard.writeText(word);
    setCopiedLanguage(language);
    clearTimeout(copiedTimeout.current);
    copiedTimeout.current = setTimeout(
      () => setCopiedLanguage(null),
      COPIED_DURATION_MS,
    );
  };

  // Ids are a language, or `<language>:sentence` / `<language>:selection`.
  const handleSpeak = async (text: string, id: string) => {
    setActiveId(id);
    const [language] = id.split(ID_SEPARATOR);
    await speak(text, {
      playbackRate: speed,
      languageCode: LANGUAGE_META[language as Language].code,
    });
    // A newer clip that cut this one short keeps its own highlight.
    setActiveId(current => (current === id ? null : current));
  };

  // Returns whether the run is still the latest word and playback.
  const startPlayback = useCallback(() => {
    const wordId = requestId.current;
    const id = ++playbackId.current;
    return () => wordId === requestId.current && id === playbackId.current;
  }, []);

  const speakManually = (text: string, id: string) => {
    startPlayback();
    return handleSpeak(text, id);
  };

  // Fetches and shows the sentence without speaking it.
  const fetchSentence = async (language: Language, word: string) => {
    const wordRequestId = requestId.current;
    setSentenceLoading(language);
    let loaded: SentenceResult | null = null;
    try {
      const res = await authFetch(API_ENDPOINTS.LANGUAGE_LEARNING_SENTENCE, {
        method: HTTP_METHOD.POST,
        body: JSON.stringify({ language, word }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const sentence = (await res.json()) as SentenceResult;
      // A new word arrived while this was loading; its sentence no longer fits.
      if (wordRequestId !== requestId.current) return null;
      setSentences(current => ({ ...current, [language]: sentence }));
      loaded = sentence;
    } catch {
      setHasError(true);
    } finally {
      setSentenceLoading(null);
    }
    return loaded;
  };

  const speakSentence = (language: Language, sentence: SentenceResult) =>
    handleSpeak(sentence.sentence, `${language}${SENTENCE_ID_SUFFIX}`);

  const loadSentence = async (language: Language, word: string) => {
    startPlayback();
    const loaded = await fetchSentence(language, word);
    if (loaded) await speakSentence(language, loaded);
  };

  // Speaks the new word, then its example sentence, in each autoplay language,
  // one after another; a newer word or manual playback cancels the rest.
  const playRef =
    useRef<(word: WordResult, isCurrent: () => boolean) => void>(undefined);
  const playLanguage = async (
    word: WordResult,
    language: Language,
    isCurrent: () => boolean,
  ) => {
    const { word: text } = word.entry[language];
    // The sentence request runs while the word is spoken, so it is usually
    // ready when the word and the gap after it end.
    const [, sentence] = await Promise.all([
      handleSpeak(text, language).then(() => wait(SPEECH_GAP_MS)),
      fetchSentence(language, text).then(loaded => {
        // Fetch its audio too, so it is cached when the word ends.
        if (loaded)
          prefetch(loaded.sentence, {
            languageCode: LANGUAGE_META[language].code,
          });
        return loaded;
      }),
    ]);
    if (sentence && isCurrent()) await speakSentence(language, sentence);
  };
  playRef.current = async (word, isCurrent) => {
    let isFirst = true;
    for (const language of visibleLanguages) {
      if (!autoplayRef.current.includes(language)) continue;
      if (!isFirst) await wait(SPEECH_GAP_MS);
      isFirst = false;
      if (!isCurrent()) return;
      await playLanguage(word, language, isCurrent);
    }
  };

  // Turning a language on also plays the word already on screen.
  const handleAutoplayToggle = (language: Language) => {
    const isTurningOn = !autoplay.includes(language);
    toggleAutoplay(language);
    if (!isTurningOn || !result) return;
    playLanguage(result, language, startPlayback());
  };
  useEffect(() => {
    if (!result) return;
    playRef.current?.(result, startPlayback());
  }, [result, startPlayback]);

  useSpeakOnSelect(listRef, (text, language) =>
    speakManually(text, `${language}${SELECTION_ID_SUFFIX}`),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <Tabs
        value={tab}
        onValueChange={value => setTab(value as Tab)}
        className="shrink-0"
      >
        <IconTabList
          tabs={TABS.map(({ tab: value, label, Icon }) => ({
            value,
            label,
            Icon,
          }))}
        />
      </Tabs>
      {tab === TAB.LEARN && (
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <label htmlFor={WORD_TYPE_SELECT_ID} className="shrink-0">
              {WORD_TYPE_LABEL}
            </label>
            <Select
              id={WORD_TYPE_SELECT_ID}
              value={wordTab}
              onValueChange={selectWordTab}
              options={TYPE_OPTIONS}
              displayMapper={TYPE_LABELS}
            />
          </div>
          <button
            type="button"
            onClick={() => loadWord(wordTab)}
            disabled={isLoading}
            aria-label="New word"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-gray-500 hover:text-gray-900 disabled:opacity-40 dark:text-gray-400 dark:hover:text-gray-100"
          >
            <SkipForward
              size={20}
              className={isLoading ? 'animate-pulse' : ''}
            />
          </button>
        </div>
      )}
      {tab === TAB.LEARN && hasError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {ERROR_MESSAGE}
        </p>
      )}
      {tab === TAB.LEARN && isLoading && !result && (
        <div
          role="status"
          aria-label={LOADING_LABEL}
          className="flex min-h-0 flex-1 items-center justify-center"
        >
          <Loader2
            size={28}
            className="animate-spin text-gray-500 dark:text-gray-400"
          />
        </div>
      )}
      {tab === TAB.LEARN && result && (
        <ul
          ref={listRef}
          className={`flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-[env(safe-area-inset-bottom)] transition-opacity ${isLoading ? 'opacity-40' : ''}`}
        >
          {visibleLanguages.map(language => {
            const { word, pinyin, synonyms } = result.entry[language];
            if (!word) return null;
            const sentence = sentences[language];
            const isSentenceButtonHidden =
              autoplay.includes(language) || sentence !== undefined;
            return (
              <li
                key={language}
                className="flex flex-col gap-1"
                {...{ [SPEECH_LANGUAGE_ATTRIBUTE]: language }}
              >
                <div className="flex items-baseline gap-2">
                  <span
                    role="img"
                    aria-label={language}
                    className="shrink-0 text-base"
                  >
                    {LANGUAGE_META[language].flag}
                  </span>
                  <p className="min-w-0 flex-1 text-gray-500 dark:text-gray-400">
                    <button
                      type="button"
                      onClick={() => copyWord(language, word)}
                      title={COPY_LABEL}
                      className="text-left text-xl font-semibold text-gray-900 dark:text-gray-100"
                    >
                      {word}
                    </button>
                    <span className="ml-1 inline-block align-middle">
                      <AudioButton
                        text={word}
                        id={language}
                        activeId={activeId}
                        onSpeak={speakManually}
                      />
                    </span>
                    {copiedLanguage === language && (
                      <span role="status" className="ml-2 text-xs">
                        {COPIED_LABEL}
                      </span>
                    )}
                    {pinyin && <span className="ml-2 text-sm">{pinyin}</span>}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleAutoplayToggle(language)}
                    aria-pressed={autoplay.includes(language)}
                    aria-label={`${AUTOPLAY_LABEL} (${language})`}
                    title={AUTOPLAY_LABEL}
                    className={`self-center rounded p-1 transition-colors hover:bg-muted ${autoplay.includes(language) ? 'text-blue-500' : 'text-muted-foreground'}`}
                  >
                    <PlayCircle size={16} />
                  </button>
                  {/* Autoplay speaks the sentence and a loaded one is already shown, so the button collapses away. */}
                  <span
                    aria-hidden={isSentenceButtonHidden}
                    className={`overflow-hidden transition-all duration-300 ease-out motion-reduce:transition-none ${isSentenceButtonHidden ? 'pointer-events-none max-w-0 opacity-0' : 'max-w-8 opacity-100'}`}
                  >
                    <button
                      type="button"
                      onClick={() => loadSentence(language, word)}
                      disabled={sentenceLoading !== null}
                      tabIndex={isSentenceButtonHidden ? -1 : undefined}
                      aria-label={`${SENTENCE_LABEL} (${language})`}
                      title={SENTENCE_LABEL}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40"
                    >
                      {sentenceLoading === language ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <MessageSquareText size={16} />
                      )}
                    </button>
                  </span>
                </div>
                {synonyms.length > 0 && (
                  <div className="ml-7 flex flex-wrap gap-1">
                    {synonyms.map(synonym => (
                      <button
                        key={synonym}
                        type="button"
                        onClick={() => loadWord(wordTab, synonym, language)}
                        disabled={isLoading}
                        title={`${LEARN_LABEL} ${synonym}`}
                        className={`${badgeVariants({ size: '1', color: 'gray', variant: 'soft' })} cursor-pointer hover:bg-gray-200 disabled:opacity-40 dark:hover:bg-gray-700`}
                      >
                        {synonym}
                      </button>
                    ))}
                  </div>
                )}
                {sentence && (
                  <div className="ml-7 flex animate-in items-start gap-2 text-sm text-gray-500 fade-in-0 slide-in-from-top-1 duration-300 motion-reduce:animate-none dark:text-gray-400">
                    <p className="min-w-0 flex-1">
                      <span className="text-gray-900 dark:text-gray-100">
                        <SentenceText
                          sentence={sentence.sentence}
                          language={language}
                          onWordSelect={text =>
                            setPendingWord({ language, word: text })
                          }
                        />
                      </span>
                      {sentence.pinyin && (
                        <span className="block text-xs">{sentence.pinyin}</span>
                      )}
                      {language !== LANGUAGE.ENGLISH && (
                        <span className="block text-xs">
                          {sentence.english}
                        </span>
                      )}
                    </p>
                    <AudioButton
                      text={sentence.sentence}
                      id={`${language}${SENTENCE_ID_SUFFIX}`}
                      activeId={activeId}
                      onSpeak={speakManually}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {tab === TAB.LEARN && result?.antonym && (
        <button
          type="button"
          onClick={() => loadWord(wordTab, result.antonym)}
          disabled={isLoading}
          className="flex shrink-0 items-center gap-2 self-start rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <ArrowLeftRight size={16} />
          {ANTONYM_LABEL}: {result.antonym}
        </button>
      )}
      {tab === TAB.SETTINGS && (
        <section className="flex flex-col gap-3 text-sm text-gray-500 dark:text-gray-400">
          <span>{LANGUAGES_LABEL}</span>
          <LanguagePicker
            selected={visibleLanguages}
            onChange={changeLanguages}
          />
          <span>{SPEED_LABEL}</span>
          <SegmentedControl
            label={SPEED_LABEL}
            size="sm"
            className="self-start"
            value={String(speed)}
            options={SPEECH_SPEEDS.map(option => ({
              value: String(option),
              label: `${option.toFixed(2)}x`,
            }))}
            onChange={next => updateSpeed(Number(next))}
          />
          <DangerCard
            title={CLEAR_ALL_LABEL}
            description={CLEAR_DESCRIPTION}
            actionLabel={CLEAR_ALL_LABEL}
            actionDisabled={seen.length === 0}
            onAction={() => setIsClearing(true)}
          />
        </section>
      )}
      {tab === TAB.SEEN && (
        <div className="flex min-h-0 flex-1 flex-col gap-2 text-sm text-gray-500 dark:text-gray-400">
          <div className="flex shrink-0 items-center justify-between gap-4">
            <span>
              {SEEN_LABEL} ({seen.length})
            </span>
            <div className="flex items-center gap-2">
              <ListViewToggle view={view} onChange={changeView} />
              {seen.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsClearing(true)}
                  className="py-1 hover:text-gray-900 dark:hover:text-gray-100"
                >
                  {CLEAR_ALL_LABEL}
                </button>
              )}
            </div>
          </div>
          <EntryList
            items={[...seen]
              .reverse()
              .map(word => ({ key: word, label: word }))}
            view={view}
            onRemove={remove}
            onSelect={learnAgain}
            className="min-h-0 flex-1 content-start overflow-y-auto pb-[env(safe-area-inset-bottom)]"
          />
        </div>
      )}
      <LearnWordDialog
        word={pendingWord?.word ?? null}
        onCancel={() => setPendingWord(null)}
        onConfirm={() => {
          if (pendingWord)
            loadWord(wordTab, pendingWord.word, pendingWord.language);
          setPendingWord(null);
        }}
      />
      <DeleteItemConfirmationDialog
        open={isClearing}
        onOpenChange={setIsClearing}
        title={CLEAR_ALL_LABEL}
        description={CLEAR_CONFIRM}
        confirmLabel={CLEAR_ALL_LABEL}
        deleteItem={async () => clear()}
      />
    </div>
  );
};
