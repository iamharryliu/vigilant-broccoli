'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSeenWords } from './use-seen-words';
import { useCloudSync } from './use-cloud-sync';
import { SEEN_SORT_OPTIONS, sortSeen, useSeenSort } from './use-seen-sort';
import { useAutoplayLanguages } from './use-autoplay-languages';
import { SPEECH_SPEEDS, useSpeechSpeed } from './use-speech-speed';
import { useVisibleLanguages } from './use-visible-languages';
import { useUserLanguage } from './use-user-language';
import { formsOf, isMastered, useMasteredWords } from './use-mastered-words';
import {
  needsReview,
  nextReviewWord,
  pickReviewWords,
  syncReviewOrder,
} from './review-cycle';
import {
  REVIEW_FOCUS_ALL,
  reviewLanguages,
  useReviewFocus,
  type ReviewFocus,
} from './use-review-focus';
import {
  SPEECH_LANGUAGE_ATTRIBUTE,
  useSpeakOnSelect,
} from './use-speak-on-select';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import { AudioButton } from '@vigilant-broccoli/react-lib-media';
import {
  ActionCard,
  badgeVariants,
  Button,
  DangerCard,
  DeleteItemConfirmationDialog,
  downloadJson,
  SegmentedControl,
  Select,
  IconTabList,
  SEARCH_INPUT_SIZE,
  SearchInput,
  SPINNER_SIZE,
  Spinner,
  Tabs,
} from '@vigilant-broccoli/react-lib';
import { useTextToSpeech } from '@vigilant-broccoli/react-lib-speech';
import {
  ArrowLeftRight,
  ArrowUpDown,
  CircleCheck,
  Download,
  Eye,
  Loader2,
  type LucideIcon,
  MessageSquareText,
  PlayCircle,
  Repeat,
  Settings,
  SkipForward,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  LANGUAGE,
  LANGUAGE_META,
  LANGUAGE_ORDER,
  WORD_TYPE,
  type Language,
  type SentenceResult,
  type WordResult,
  type WordType,
} from './language-learning-words';
import { EntryList, ListViewToggle, useListView } from './entry-list';
import { LanguagePicker } from './language-picker';
import { LearnWordDialog } from './learn-word-dialog';
import { SentenceText } from './sentence-text';
import {
  createSnapshot,
  type LanguageLearningSnapshot,
  parseSnapshot,
  restoreSnapshot,
  snapshotFilename,
} from './data-transfer';

// Both apps serve these routes: the first two from `handleWordRequest` and
// `handleSentenceRequest` (language-learning.server.ts), the last as a speech proxy.
const ENDPOINT = {
  WORD: '/api/language-learning/word',
  SENTENCE: '/api/language-learning/sentence',
  TEXT_TO_SPEECH: '/api/text-to-speech',
  STATE: '/api/language-learning/state',
} as const;

export type AuthFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

// Caps the prompt size; older seen words stay stored but are no longer sent.
const EXCLUDE_LIMIT = 300;
// Candidates the model chooses from; it uses only the few that fit naturally.
const REVIEW_PROMPT_COUNT = 12;
const SEEN_LABEL = 'Seen words';
const SEEN_SEARCH_PLACEHOLDER = 'Search seen words';
const SEEN_NO_MATCH = 'No seen words match.';
const SEEN_SORT_LABEL = 'Sort seen words';
const CLEAR_ALL_LABEL = 'Clear all';
const CLEAR_SEEN_TITLE = 'Clear seen words';
const CLEAR_CONFIRM = 'Clear all seen words? They can come up again.';
const CLEAR_DESCRIPTION = 'Removes every word from the Seen list.';
const BACKUP_TITLE = 'Back up progress';
const BACKUP_DESCRIPTION =
  'Seen and mastered words and these settings, as a file to import on another device.';
const EXPORT_LABEL = 'Export';
const IMPORT_LABEL = 'Import';
const IMPORT_CONFIRM =
  "Replace this device's seen words, mastered words and settings with the file's?";
const IMPORT_ERROR = 'That file is not a language learning export.';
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
  REVIEW: 'review',
  SEEN: 'seen',
  SETTINGS: 'settings',
} as const;
type Tab = (typeof TAB)[keyof typeof TAB];

const TABS: { tab: Tab; label: string; Icon: LucideIcon }[] = [
  { tab: TAB.LEARN, label: 'Learn new words', Icon: Sparkles },
  { tab: TAB.REVIEW, label: 'Review', Icon: Repeat },
  { tab: TAB.SEEN, label: 'Seen', Icon: Eye },
  { tab: TAB.SETTINGS, label: 'Settings', Icon: Settings },
];

// Learn and Review show the same word view; each keeps its own current word.
const STUDY_MODE = {
  LEARN: 'learn',
  REVIEW: 'review',
} as const;
type StudyMode = (typeof STUDY_MODE)[keyof typeof STUDY_MODE];

const MASTERED_LABEL = 'Mastered';
const MARK_MASTERED_LABEL = 'Mark as mastered';
const NOTHING_TO_REVIEW =
  'Nothing to review. Words from Learn new words show up here until you mark them as mastered.';

const SPEED_LABEL = 'Speech speed';
const LANGUAGES_LABEL = 'Languages shown';
const USER_LANGUAGE_LABEL = 'Your language';
const USER_LANGUAGE_SELECT_ID = 'user-language-select';
const REVIEW_FOCUS_LABEL = 'Focus';
const REVIEW_FOCUS_SELECT_ID = 'review-focus-select';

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

// The studied rows: every shown language except the learner's own, which heads
// the view instead and is never marked mastered or autoplayed.
const studyLanguagesOf = (visible: Language[], userLanguage: Language) =>
  visible.filter(language => language !== userLanguage);

export const LanguageLearning = ({ authFetch }: { authFetch: AuthFetch }) => {
  const [results, setResults] = useState<Record<StudyMode, WordResult | null>>({
    [STUDY_MODE.LEARN]: null,
    [STUDY_MODE.REVIEW]: null,
  });
  // Set only when a word finishes loading, so switching tabs never replays autoplay.
  const [playTarget, setPlayTarget] = useState<WordResult | null>(null);
  const [tab, setTab] = useState<Tab>(TAB.LEARN);
  const mode = tab === TAB.REVIEW ? STUDY_MODE.REVIEW : STUDY_MODE.LEARN;
  const modeRef = useRef<StudyMode>(mode);
  modeRef.current = mode;
  const result = results[mode];
  const isStudyTab = tab === TAB.LEARN || tab === TAB.REVIEW;
  const [wordTab, setWordTab] = useState<WordTab>(TYPE_ALL);
  // Starts true: the mount effect requests the first word.
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [pendingImport, setPendingImport] =
    useState<LanguageLearningSnapshot | null>(null);
  const [hasImportError, setHasImportError] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [seenQuery, setSeenQuery] = useState('');
  const [pendingWord, setPendingWord] = useState<{
    language: Language;
    word: string;
  } | null>(null);
  // Lookup of the tapped sentence word: `null` while loading, `false` when it
  // failed. Shows its definition and spares Mastered a second request.
  const [pendingLookup, setPendingLookup] = useState<WordResult | false | null>(
    null,
  );
  const [isMastering, setIsMastering] = useState(false);
  const [sentences, setSentences] = useState<
    Partial<Record<Language, SentenceResult>>
  >({});
  const [sentenceLoading, setSentenceLoading] = useState<Language | null>(null);
  const [copiedLanguage, setCopiedLanguage] = useState<Language | null>(null);
  const copiedTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { seen, seenRef, hydrate, add, remove, clear } = useSeenWords();
  const {
    mastered,
    masteredRef,
    forms: masteredForms,
    hydrate: hydrateMastered,
    toggle: toggleMastered,
  } = useMasteredWords();
  // The English seen word Review last showed, so the next one follows it.
  const reviewCurrent = useRef<string | undefined>(undefined);
  // Seen words shuffled once per page load, so each visit reviews in a new order.
  const reviewOrder = useRef<string[]>([]);
  const {
    visible: visibleLanguages,
    visibleRef,
    hydrate: hydrateLanguages,
    update: updateLanguages,
  } = useVisibleLanguages();
  const {
    userLanguage,
    userLanguageRef,
    hydrate: hydrateUserLanguage,
    update: updateUserLanguage,
  } = useUserLanguage();
  const studyLanguages = studyLanguagesOf(visibleLanguages, userLanguage);
  const currentStudyLanguages = useCallback(
    () => studyLanguagesOf(visibleRef.current, userLanguageRef.current),
    [userLanguageRef, visibleRef],
  );
  const {
    focus: reviewFocus,
    focusRef: reviewFocusRef,
    hydrate: hydrateReviewFocus,
    update: updateReviewFocus,
  } = useReviewFocus();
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
    endpoint: ENDPOINT.TEXT_TO_SPEECH,
    cacheAudio: true,
  });

  // `word` loads that specific word instead of a random one; `wordLanguage`
  // says which language it is in when it is not English (a clicked synonym).
  // `forMode` is the view the word is for; it defaults to the open tab's, which
  // a handler that also changes tab must pass because the tab is not rendered yet.
  const loadWord = useCallback(
    async (
      nextTab: WordTab,
      word?: string,
      wordLanguage?: Language,
      forMode: StudyMode = modeRef.current,
    ) => {
      const id = ++requestId.current;
      setIsLoading(true);
      setHasError(false);
      try {
        const res = await authFetch(ENDPOINT.WORD, {
          method: HTTP_METHOD.POST,
          body: JSON.stringify({
            type: nextTab === TYPE_ALL ? undefined : nextTab,
            exclude: seenRef.current.slice(-EXCLUDE_LIMIT),
            word,
            wordLanguage,
            languages: [userLanguageRef.current, ...visibleRef.current],
          }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as WordResult;
        if (id !== requestId.current) return;
        // Review revisits seen words, so it must not reorder the Seen list.
        if (forMode === STUDY_MODE.LEARN)
          add(next.entry[LANGUAGE.ENGLISH].word);
        setResults(current => ({ ...current, [forMode]: next }));
        setPlayTarget(next);
        setSentences({});
      } catch {
        if (id === requestId.current) setHasError(true);
      } finally {
        if (id === requestId.current) setIsLoading(false);
      }
    },
    [add, authFetch, seenRef, userLanguageRef, visibleRef],
  );

  const rehydrate = useCallback(() => {
    hydrate();
    hydrateMastered();
    hydrateLanguages();
    hydrateUserLanguage();
    hydrateReviewFocus();
    hydrateAutoplay();
    hydrateSpeed();
  }, [
    hydrate,
    hydrateMastered,
    hydrateLanguages,
    hydrateUserLanguage,
    hydrateReviewFocus,
    hydrateAutoplay,
    hydrateSpeed,
  ]);

  // Hydrate before the first load so the stored list reaches the LLM.
  useEffect(() => {
    rehydrate();
    loadWord(TYPE_ALL, undefined, undefined, STUDY_MODE.LEARN);
  }, [rehydrate, loadWord]);

  const { view, changeView } = useListView();
  const { sort: seenSort, changeSort: changeSeenSort } = useSeenSort();

  const { requestSync } = useCloudSync({
    authFetch,
    endpoint: ENDPOINT.STATE,
    onRemoteChange: rehydrate,
  });
  // The values are unused: any change to what the hooks store queues a sync.
  useEffect(
    () => requestSync(),
    [
      requestSync,
      seen,
      mastered,
      masteredForms,
      visibleLanguages,
      userLanguage,
      reviewFocus,
      speed,
      autoplay,
      view,
      seenSort,
    ],
  );

  // Shows the next seen word not yet mastered in the focus language (every shown
  // one for All), or the empty message when there is none.
  const loadReviewWord = useCallback(() => {
    reviewOrder.current = syncReviewOrder(reviewOrder.current, seenRef.current);
    const next = nextReviewWord(
      reviewOrder.current,
      masteredRef.current,
      reviewLanguages(reviewFocusRef.current, currentStudyLanguages()),
      reviewCurrent.current,
    );
    if (!next) {
      setResults(current => ({ ...current, [STUDY_MODE.REVIEW]: null }));
      return;
    }
    reviewCurrent.current = next;
    loadWord(TYPE_ALL, next, undefined, STUDY_MODE.REVIEW);
  }, [currentStudyLanguages, loadWord, masteredRef, reviewFocusRef, seenRef]);

  // Counts the learner's own language too: it heads the view.
  const hasMissingLanguage = (
    shown: WordResult,
    languages: Language[],
    own: Language = userLanguageRef.current,
  ) => [own, ...languages].some(language => !shown.entry[language].word);

  // Review loads its first word when it opens. A language turned on since its
  // word loaded needs that same word loaded again.
  const selectTab = (next: Tab) => {
    setTab(next);
    if (next !== TAB.REVIEW) return;
    const review = results[STUDY_MODE.REVIEW];
    if (!review) loadReviewWord();
    else if (hasMissingLanguage(review, visibleRef.current))
      loadWord(
        TYPE_ALL,
        review.entry[LANGUAGE.ENGLISH].word,
        undefined,
        STUDY_MODE.REVIEW,
      );
  };

  // Leaves the Seen tab to study the word again, under the current type filter.
  const learnAgain = (word: string) => {
    setTab(TAB.LEARN);
    loadWord(wordTab, word, undefined, STUDY_MODE.LEARN);
  };

  const lookupWord = useCallback(
    async (language: Language, word: string) => {
      const res = await authFetch(ENDPOINT.WORD, {
        method: HTTP_METHOD.POST,
        body: JSON.stringify({
          word,
          wordLanguage: language,
          languages: [LANGUAGE.ENGLISH, language],
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()) as WordResult;
    },
    [authFetch],
  );

  useEffect(() => {
    setPendingLookup(null);
    if (!pendingWord) return;
    let isCurrent = true;
    lookupWord(pendingWord.language, pendingWord.word)
      .then(lookup => isCurrent && setPendingLookup(lookup))
      .catch(() => isCurrent && setPendingLookup(false));
    return () => {
      isCurrent = false;
    };
  }, [pendingWord, lookupWord]);

  // Marks a word tapped in a sentence as mastered in its language. Mastery is
  // keyed by English headword, so the word is looked up first (unless the dialog
  // already did); the word on screen and the Seen list stay as they are.
  const masterPendingWord = async () => {
    if (!pendingWord) return;
    const { language, word } = pendingWord;
    setIsMastering(true);
    try {
      const { entry } = pendingLookup || (await lookupWord(language, word));
      const english = entry[LANGUAGE.ENGLISH].word;
      if (!isMastered(masteredRef.current, language, english))
        toggleMastered(language, english, [entry[language].word, word]);
      setPendingWord(null);
    } catch {
      setHasError(true);
      setPendingWord(null);
    } finally {
      setIsMastering(false);
    }
  };

  // The server only translates the languages it was asked for, so a language
  // turned on after this word loaded needs the same word loaded again.
  const changeLanguages = (next: Language[]) => {
    updateLanguages(next);
    if (result && hasMissingLanguage(result, next))
      loadWord(wordTab, result.entry[LANGUAGE.ENGLISH].word);
  };

  const changeUserLanguage = (next: Language) => {
    updateUserLanguage(next);
    setSentences({});
    if (result && hasMissingLanguage(result, visibleLanguages, next))
      loadWord(wordTab, result.entry[LANGUAGE.ENGLISH].word);
  };

  const exportData = () => {
    const snapshot = createSnapshot();
    downloadJson(snapshot, snapshotFilename(snapshot));
  };

  const readImportFile = async (file: File | undefined) => {
    if (!file) return;
    const snapshot = parseSnapshot(await file.text());
    setHasImportError(!snapshot);
    setPendingImport(snapshot);
  };

  // The current words were loaded for the old languages, so Learn loads a new
  // one and Review starts over from the imported seen list when next opened.
  const importData = async () => {
    if (!pendingImport) return;
    restoreSnapshot(pendingImport);
    rehydrate();
    reviewOrder.current = [];
    reviewCurrent.current = undefined;
    setResults(current => ({ ...current, [STUDY_MODE.REVIEW]: null }));
    loadWord(TYPE_ALL, undefined, undefined, STUDY_MODE.LEARN);
  };

  const loadNextWord = () =>
    mode === STUDY_MODE.REVIEW ? loadReviewWord() : loadWord(wordTab);

  const englishWord = result?.entry[LANGUAGE.ENGLISH].word;
  const reviewCount = seen.filter(word =>
    needsReview(word, mastered, studyLanguages),
  ).length;
  const focusedReviewCount = seen.filter(word =>
    needsReview(word, mastered, reviewLanguages(reviewFocus, studyLanguages)),
  ).length;
  // In the chosen order, narrowed to the English headwords containing the query.
  const normalizedSeenQuery = seenQuery.trim().toLowerCase();
  const matchingSeen = sortSeen(seen, seenSort).filter(word =>
    word.toLowerCase().includes(normalizedSeenQuery),
  );

  const changeReviewFocus = (next: ReviewFocus) => {
    updateReviewFocus(next);
    loadReviewWord();
  };

  // Mastery is per language. Once the focus language (every shown one for All)
  // is mastered the word leaves the review cycle, so Review moves on.
  const handleMasteredToggle = (language: Language) => {
    if (englishWord === undefined) return;
    toggleMastered(language, englishWord, [result?.entry[language].word ?? '']);
    if (
      mode === STUDY_MODE.REVIEW &&
      !needsReview(
        englishWord,
        masteredRef.current,
        reviewLanguages(reviewFocusRef.current, currentStudyLanguages()),
      )
    )
      loadReviewWord();
  };

  // A seen word's mark: a check once every studied language is mastered, else
  // the flags of the languages that are.
  const masteredMark = (word: string) => {
    const done = studyLanguages.filter(language =>
      isMastered(mastered, language, word),
    );
    if (done.length === 0) return undefined;
    if (done.length === studyLanguages.length)
      return (
        <CircleCheck size={14} className="text-green-600 dark:text-green-500" />
      );
    return (
      <span className="text-xs">
        {done.map(language => LANGUAGE_META[language].flag).join('')}
      </span>
    );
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

  // Fetches and shows the sentence without speaking it. `shown` is the word on
  // screen: its English meaning and part of speech go along, because a word
  // can have several senses (Swedish "ren" is both "clean" and "reindeer") and
  // the sentence must use the one being learned.
  const fetchSentence = async (
    language: Language,
    word: string,
    shown: WordResult,
  ) => {
    const wordRequestId = requestId.current;
    const english = shown.entry[LANGUAGE.ENGLISH].word;
    // Review sentences work words not yet mastered in this language in.
    const masteredHere = masteredRef.current[language] ?? [];
    setSentenceLoading(language);
    let loaded: SentenceResult | null = null;
    try {
      const res = await authFetch(ENDPOINT.SENTENCE, {
        method: HTTP_METHOD.POST,
        body: JSON.stringify({
          language,
          word,
          english,
          type: shown.type,
          userLanguage: userLanguageRef.current,
          // Review sentences work some words not yet mastered in this language
          // in, so the learner meets them in context.
          reviewWords:
            modeRef.current === STUDY_MODE.REVIEW
              ? pickReviewWords(
                  seenRef.current,
                  masteredHere,
                  english,
                  REVIEW_PROMPT_COUNT,
                )
              : undefined,
        }),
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
    if (!result) return;
    startPlayback();
    const loaded = await fetchSentence(language, word, result);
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
      fetchSentence(language, text, word).then(loaded => {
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
    for (const language of studyLanguages) {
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
    if (!playTarget) return;
    playRef.current?.(playTarget, startPlayback());
  }, [playTarget, startPlayback]);

  useSpeakOnSelect(listRef, (text, language) =>
    speakManually(text, `${language}${SELECTION_ID_SUFFIX}`),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <Tabs
        value={tab}
        onValueChange={value => selectTab(value as Tab)}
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
      {isStudyTab && (
        <div className="flex shrink-0 items-center justify-between gap-2">
          {tab === TAB.LEARN ? (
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
          ) : (
            <div className="flex min-w-0 items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <label htmlFor={REVIEW_FOCUS_SELECT_ID} className="shrink-0">
                {REVIEW_FOCUS_LABEL}
              </label>
              <Select
                id={REVIEW_FOCUS_SELECT_ID}
                value={
                  studyLanguages.includes(reviewFocus as Language)
                    ? reviewFocus
                    : REVIEW_FOCUS_ALL
                }
                onValueChange={changeReviewFocus}
                options={[REVIEW_FOCUS_ALL, ...studyLanguages]}
              />
              <span className="shrink-0">{focusedReviewCount} to review</span>
            </div>
          )}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={loadNextWord}
              disabled={isLoading}
              aria-label="New word"
              className="flex h-11 w-11 shrink-0 items-center justify-center text-gray-500 hover:text-gray-900 disabled:cursor-wait dark:text-gray-400 dark:hover:text-gray-100"
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <SkipForward size={20} />
              )}
            </button>
          </div>
        </div>
      )}
      {isStudyTab && hasError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {ERROR_MESSAGE}
        </p>
      )}
      {tab === TAB.REVIEW && !isLoading && !result && !hasError && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {NOTHING_TO_REVIEW}
        </p>
      )}
      {isStudyTab && isLoading && !result && (
        <Spinner fill size={SPINNER_SIZE.XL} label={LOADING_LABEL} />
      )}
      {isStudyTab && result && (
        <ul
          ref={listRef}
          className={`flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-[env(safe-area-inset-bottom)] transition-opacity ${isLoading ? 'opacity-40' : ''}`}
        >
          {result.entry[userLanguage].word && (
            <li
              className="flex items-baseline gap-2 border-b border-gray-200 pb-4 dark:border-gray-700"
              {...{ [SPEECH_LANGUAGE_ATTRIBUTE]: userLanguage }}
            >
              <span
                role="img"
                aria-label={userLanguage}
                className="shrink-0 text-lg"
              >
                {LANGUAGE_META[userLanguage].flag}
              </span>
              <p className="min-w-0 flex-1 text-gray-500 dark:text-gray-400">
                <button
                  type="button"
                  onClick={() =>
                    copyWord(userLanguage, result.entry[userLanguage].word)
                  }
                  title={COPY_LABEL}
                  className="text-left text-2xl font-bold text-gray-900 dark:text-gray-100"
                >
                  {result.entry[userLanguage].word}
                </button>
                <span className="ml-1 inline-block align-middle">
                  <AudioButton
                    text={result.entry[userLanguage].word}
                    id={userLanguage}
                    activeId={activeId}
                    onSpeak={speakManually}
                  />
                </span>
                {copiedLanguage === userLanguage && (
                  <span role="status" className="ml-2 text-xs">
                    {COPIED_LABEL}
                  </span>
                )}
                {result.entry[userLanguage].pinyin && (
                  <span className="ml-2 text-sm">
                    {result.entry[userLanguage].pinyin}
                  </span>
                )}
              </p>
            </li>
          )}
          {studyLanguages.map(language => {
            const { word, pinyin, synonyms } = result.entry[language];
            if (!word) return null;
            const sentence = sentences[language];
            const isSentenceButtonHidden =
              autoplay.includes(language) || sentence !== undefined;
            const isLanguageMastered = isMastered(
              mastered,
              language,
              result.entry[LANGUAGE.ENGLISH].word,
            );
            const masteredLabel = isLanguageMastered
              ? MASTERED_LABEL
              : MARK_MASTERED_LABEL;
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
                    onClick={() => handleMasteredToggle(language)}
                    aria-pressed={isLanguageMastered}
                    aria-label={`${masteredLabel} (${language})`}
                    title={masteredLabel}
                    className={`self-center rounded p-1 transition-colors hover:bg-muted ${isLanguageMastered ? 'text-green-600 dark:text-green-500' : 'text-muted-foreground'}`}
                  >
                    <CircleCheck size={16} />
                  </button>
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
                          masteredForms={formsOf(masteredForms, language)}
                          onWordSelect={text =>
                            setPendingWord({ language, word: text })
                          }
                        />
                      </span>
                      {sentence.pinyin && (
                        <span className="block text-xs">{sentence.pinyin}</span>
                      )}
                      {language !== userLanguage && (
                        <span className="block text-xs">
                          {sentence.translation}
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
      {isStudyTab && result?.antonym && (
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
          <label htmlFor={USER_LANGUAGE_SELECT_ID}>{USER_LANGUAGE_LABEL}</label>
          <Select
            id={USER_LANGUAGE_SELECT_ID}
            className="self-start"
            value={userLanguage}
            onValueChange={changeUserLanguage}
            options={LANGUAGE_ORDER}
          />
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
          <ActionCard
            title={BACKUP_TITLE}
            description={
              hasImportError ? (
                <span role="alert">{IMPORT_ERROR}</span>
              ) : (
                BACKUP_DESCRIPTION
              )
            }
            actionLabel={EXPORT_LABEL}
            actionIcon={<Download size={16} />}
            onAction={exportData}
            extraActions={
              <Button
                variant="outline"
                onClick={() => importInputRef.current?.click()}
              >
                <Upload size={16} />
                {IMPORT_LABEL}
              </Button>
            }
          >
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={event => {
                readImportFile(event.target.files?.[0]);
                // Lets the same file be picked again after a cancelled import.
                event.target.value = '';
              }}
            />
          </ActionCard>
          <DangerCard
            title={CLEAR_SEEN_TITLE}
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
              {SEEN_LABEL} ({seen.length}
              {seen.length > reviewCount &&
                `, ${seen.length - reviewCount} ${MASTERED_LABEL.toLowerCase()}`}
              )
            </span>
            <ListViewToggle view={view} onChange={changeView} />
          </div>
          {seen.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <SearchInput
                placeholder={SEEN_SEARCH_PLACEHOLDER}
                value={seenQuery}
                onChange={event => setSeenQuery(event.target.value)}
                onClear={() => setSeenQuery('')}
                inputSize={SEARCH_INPUT_SIZE.DEFAULT}
                containerClassName="min-w-0 flex-1"
              />
              <Select
                aria-label={SEEN_SORT_LABEL}
                value={seenSort}
                onValueChange={changeSeenSort}
                options={SEEN_SORT_OPTIONS}
                icon={<ArrowUpDown size={14} />}
              />
            </div>
          )}
          {seen.length > 0 && matchingSeen.length === 0 && (
            <p>{SEEN_NO_MATCH}</p>
          )}
          <EntryList
            items={matchingSeen.map(word => ({
              key: word,
              label: word,
              prefix: masteredMark(word),
            }))}
            view={view}
            onRemove={remove}
            onSelect={learnAgain}
            className="min-h-0 flex-1 content-start overflow-y-auto pb-[env(safe-area-inset-bottom)]"
          />
        </div>
      )}
      <LearnWordDialog
        word={pendingWord?.word ?? null}
        definition={
          pendingLookup === null
            ? null
            : pendingLookup
              ? pendingLookup.definition
              : ''
        }
        isMastering={isMastering}
        onMaster={masterPendingWord}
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
      <DeleteItemConfirmationDialog
        open={pendingImport !== null}
        onOpenChange={open => {
          if (!open) setPendingImport(null);
        }}
        title={IMPORT_LABEL}
        description={IMPORT_CONFIRM}
        confirmLabel={IMPORT_LABEL}
        deleteItem={importData}
      />
    </div>
  );
};
