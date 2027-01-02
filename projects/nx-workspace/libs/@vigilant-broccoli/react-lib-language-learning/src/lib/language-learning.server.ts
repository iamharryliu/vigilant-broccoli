import { LLM_MODEL, VB_EXPRESS_ENDPOINT } from '@vigilant-broccoli/common-js';
import { EVERYDAY_WORDS } from './everyday-words';
import {
  LANGUAGE,
  LANGUAGE_ORDER,
  type Language,
  type SentenceResult,
  WORD_TYPE_ORDER,
  type WordEntry,
  type WordResult,
  type WordType,
} from './language-learning-words';

export {
  handleStateRequest,
  type LanguageLearningStateStore,
} from './language-learning-state.server';

// Each app's own VB Express proxy: posts the body and answers the upstream
// JSON, or an error response when the call fails. Kept out of this lib because
// it reads the app's environment.
export type ProxyToExpress = (
  endpoint: string,
  body: unknown,
) => Promise<Response>;

const buildSystemPrompt = (
  languages: Language[],
) => `You are a vocabulary assistant for a beginner language learner.
You are given one English word or phrase, sometimes with its part of speech; use exactly that word in the sense of that part of speech.
If instead you are given a word or phrase in another language, first pick the single most common everyday English equivalent in the same sense, then answer for that English word, with the "English" entry being that equivalent.
Give the equivalent in ${languages.join(', ')} (for English, the word itself), and for each of those languages two or three common synonyms (everyday alternatives, also common words).
If Chinese is included, fill its "pinyin" with Hanyu Pinyin using tone marks; for every other language set "pinyin" to an empty string "".
Also set "type" to the English word's part of speech (noun, adjective, verb or phrase) and "antonym" to its single most common English antonym of the same part of speech (for example "open" and "close", "day" and "night", "please" and "no thanks"), or "" if it has no natural antonym. Do not invent forced antonyms. Also set "definition" to a short plain-English definition (one sentence, at most 15 words) of the English word in that sense, written for a beginner.`;

const languageSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['word', 'pinyin', 'synonyms'],
  properties: {
    word: { type: 'string' },
    pinyin: { type: 'string' },
    synonyms: { type: 'array', items: { type: 'string' } },
  },
} as const;

const buildWordSchema = (languages: Language[]) =>
  ({
    name: 'everyday_word',
    schema: {
      type: 'object',
      additionalProperties: false,
      required: [...languages, 'type', 'antonym', 'definition'],
      properties: {
        ...Object.fromEntries(
          languages.map(language => [language, languageSchema]),
        ),
        type: { type: 'string', enum: WORD_TYPE_ORDER },
        antonym: { type: 'string' },
        definition: { type: 'string' },
      },
    },
  }) as const;

// English is always asked for: it is the key of the seen list.
const resolveLanguages = (requested: Language[] | undefined) =>
  LANGUAGE_ORDER.filter(
    language =>
      language === LANGUAGE.ENGLISH ||
      (requested ?? LANGUAGE_ORDER).includes(language),
  );

const EMPTY_TRANSLATION = { word: '', synonyms: [], pinyin: '' };

const pickRandom = <T>(items: T[]): T =>
  items[Math.floor(Math.random() * items.length)];

// Picks a type first so the short phrase list is not drowned out by nouns on
// the "All" tab.
const pickWord = (type: WordType | undefined, exclude: string[]) => {
  const seen = new Set(exclude.map(word => word.toLowerCase()));
  const candidateTypes = type ? [type] : WORD_TYPE_ORDER;
  const unseen = (candidate: WordType) =>
    EVERYDAY_WORDS[candidate].filter(word => !seen.has(word.toLowerCase()));

  const typesWithUnseen = candidateTypes.filter(
    candidate => unseen(candidate).length > 0,
  );
  // Every word of the tab has been seen: start over instead of failing.
  const picked = pickRandom(
    typesWithUnseen.length > 0 ? typesWithUnseen : candidateTypes,
  );
  const pool =
    typesWithUnseen.length > 0 ? unseen(picked) : EVERYDAY_WORDS[picked];
  return { word: pickRandom(pool), type: picked };
};

type WordRequest = {
  type?: WordType;
  exclude?: string[];
  word?: string;
  // Language of `word` when it is not English, such as a clicked synonym.
  wordLanguage?: Language;
  // Languages to translate into, so unshown ones cost no tokens; all by default.
  languages?: Language[];
};

// Answers `POST /api/language-learning/word`; the app checks sign-in first.
export const handleWordRequest = async (
  request: Request,
  proxyToExpress: ProxyToExpress,
): Promise<Response> => {
  const {
    type,
    exclude = [],
    word,
    wordLanguage,
    languages: requestedLanguages,
  } = (await request.json()) as WordRequest;
  const chosen = word
    ? { word, type: undefined }
    : pickWord(
        type && WORD_TYPE_ORDER.includes(type) ? type : undefined,
        exclude,
      );

  const languages = resolveLanguages(requestedLanguages);
  const res = await proxyToExpress(VB_EXPRESS_ENDPOINT.LLM, {
    userPrompt: `${wordLanguage && LANGUAGE_ORDER.includes(wordLanguage) ? wordLanguage : LANGUAGE.ENGLISH} word: ${chosen.word}${chosen.type ? ` (${chosen.type}).` : '.'}`,
    systemPrompt: buildSystemPrompt(languages),
    model: LLM_MODEL.GPT_4O,
    jsonSchema: buildWordSchema(languages),
  });
  if (!res.ok) return res;

  const { outputs } = (await res.json()) as {
    outputs: (Partial<WordEntry> & {
      type: WordType;
      antonym: string;
      definition: string;
    })[];
  };
  const { type: llmType, antonym, definition, ...translated } = outputs[0];
  // Languages left out come back empty; the client asks again when one is turned on.
  const entry = Object.fromEntries(
    LANGUAGE_ORDER.map(language => [
      language,
      translated[language] ?? EMPTY_TRANSLATION,
    ]),
  ) as WordEntry;
  return Response.json({
    entry,
    type: chosen.type ?? llmType,
    antonym,
    definition,
  } satisfies WordResult);
};

const MAX_USED_REVIEW_WORDS = 3;

const SENTENCE_SYSTEM_PROMPT = `You write example sentences for a beginner language learner.
Write one short, natural, everyday sentence (at most 12 words) in the requested language that uses the given word, so the learner sees how it is used. Vary the situation each time; use simple vocabulary.
A word can have several meanings (Swedish "ren" is both "clean" and "reindeer"). When an English meaning is given, use the word only in that sense, never another one.
When candidate review words are given, first pick up to ${MAX_USED_REVIEW_WORDS} of them that belong together with the given word in one realistic everyday situation, and list the chosen English candidates in "reviewWordsUsed". Use them in the sense of their listed part of speech, as their equivalents in the requested language. They are optional: pick fewer, or none (an empty list), rather than write a sentence a native speaker would not actually say. You may go up to 14 words to fit them; the given word and its sense still come first.
Also give its translation into the learner's language, named in the request (when that is the same language as the sentence, repeat the sentence). For Chinese only, fill "pinyin" with Hanyu Pinyin using tone marks; otherwise set "pinyin" to an empty string "".`;

// `reviewWordsUsed` comes first so the model settles on words that fit before
// writing the sentence, rather than forcing in words it already started with.
const SENTENCE_SCHEMA = {
  name: 'example_sentence',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['reviewWordsUsed', 'sentence', 'translation', 'pinyin'],
    properties: {
      reviewWordsUsed: { type: 'array', items: { type: 'string' } },
      sentence: { type: 'string' },
      translation: { type: 'string' },
      pinyin: { type: 'string' },
    },
  },
} as const;

type SentenceRequest = {
  language?: Language;
  word?: string;
  // The English word the learner is studying and its part of speech: the sense
  // the sentence must use.
  english?: string;
  type?: WordType;
  // The learner's own language, which the translation is written in.
  userLanguage?: Language;
  // English words still being reviewed, for a review sentence to work in.
  reviewWords?: string[];
};

const MAX_MEANING_LENGTH = 100;
const MAX_LISTED_WORD_LENGTH = 40;
const MAX_REVIEW_WORDS = 12;

// Seen words are stored without their part of speech; a word in several lists
// (such as "close") gets every type, so the model can pick the sense that fits.
const WORD_TYPES_BY_WORD = WORD_TYPE_ORDER.reduce<Record<string, WordType[]>>(
  (lookup, type) => {
    EVERYDAY_WORDS[type].forEach(word => {
      const key = word.toLowerCase();
      lookup[key] = [...(lookup[key] ?? []), type];
    });
    return lookup;
  },
  {},
);

const describeReviewWord = (word: string) => {
  const types = WORD_TYPES_BY_WORD[word.toLowerCase()];
  return types ? `${word} (${types.join(' or ')})` : word;
};

const toWordList = (words: unknown, limit: number) =>
  Array.isArray(words)
    ? words
        .filter((word): word is string => typeof word === 'string')
        .map(word => word.trim().slice(0, MAX_LISTED_WORD_LENGTH))
        .filter(Boolean)
        .slice(0, limit)
    : [];

// For English the word is its own meaning.
const describeMeaning = ({ language, english, type }: SentenceRequest) =>
  typeof english === 'string' && english.trim() && language !== LANGUAGE.ENGLISH
    ? ` In English it means "${english.trim().slice(0, MAX_MEANING_LENGTH)}"${type && WORD_TYPE_ORDER.includes(type) ? ` (${type})` : ''}; use that sense.`
    : '';

const buildSentencePrompt = (
  body: SentenceRequest,
  language: Language,
  word: string,
  review: string[],
) => {
  const reviewNote = review.length
    ? ` Candidate review words (optional, up to ${MAX_USED_REVIEW_WORDS}, only those that fit naturally): ${review.map(describeReviewWord).join(', ')}.`
    : '';
  const translateTo =
    body.userLanguage && LANGUAGE_ORDER.includes(body.userLanguage)
      ? body.userLanguage
      : LANGUAGE.ENGLISH;
  return `Language: ${language}. Word: ${word}.${describeMeaning(body)} Translate into: ${translateTo}.${reviewNote}`;
};

// Answers `POST /api/language-learning/sentence`; the app checks sign-in first.
export const handleSentenceRequest = async (
  request: Request,
  proxyToExpress: ProxyToExpress,
): Promise<Response> => {
  const body = (await request.json()) as SentenceRequest;
  const { language, word } = body;
  if (!language || !word || !LANGUAGE_ORDER.includes(language)) {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }

  const review = toWordList(body.reviewWords, MAX_REVIEW_WORDS);
  const res = await proxyToExpress(VB_EXPRESS_ENDPOINT.LLM, {
    userPrompt: buildSentencePrompt(body, language, word, review),
    systemPrompt: SENTENCE_SYSTEM_PROMPT,
    // Choosing review words that fit naturally needs the stronger model; plain
    // sentences stay on the cheap one. Both are in OpenAI's free daily tiers.
    model: review.length ? LLM_MODEL.GPT_5_4 : LLM_MODEL.GPT_4O_MINI,
    jsonSchema: SENTENCE_SCHEMA,
  });
  if (!res.ok) return res;

  const { outputs } = (await res.json()) as { outputs: SentenceResult[] };
  const { sentence, translation, pinyin } = outputs[0];
  return Response.json({
    sentence,
    translation,
    pinyin,
  } satisfies SentenceResult);
};
