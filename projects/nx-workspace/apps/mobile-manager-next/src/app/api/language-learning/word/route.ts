import { NextRequest, NextResponse } from 'next/server';
import { LLM_MODEL, VB_EXPRESS_ENDPOINT } from '@vigilant-broccoli/common-js';
import { proxyToExpress } from '../../../utils/express.utils';
import { requireAuth } from '../../../../../libs/api-auth';
import { EVERYDAY_WORDS } from '../../../constants/everyday-words';
import {
  LANGUAGE,
  LANGUAGE_ORDER,
  type Language,
  WORD_TYPE_ORDER,
  type WordEntry,
  type WordResult,
  type WordType,
} from '../../../constants/language-learning-words';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const buildSystemPrompt = (
  languages: Language[],
) => `You are a vocabulary assistant for a beginner language learner.
You are given one English word or phrase, sometimes with its part of speech; use exactly that word in the sense of that part of speech.
If instead you are given a word or phrase in another language, first pick the single most common everyday English equivalent in the same sense, then answer for that English word, with the "English" entry being that equivalent.
Give the equivalent in ${languages.join(', ')} (for English, the word itself), and for each of those languages two or three common synonyms (everyday alternatives, also common words).
If Chinese is included, fill its "pinyin" with Hanyu Pinyin using tone marks; for every other language set "pinyin" to an empty string "".
Also set "type" to the English word's part of speech (noun, adjective, verb or phrase) and "antonym" to its single most common English antonym of the same part of speech (for example "open" and "close", "day" and "night", "please" and "no thanks"), or "" if it has no natural antonym. Do not invent forced antonyms.`;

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
      required: [...languages, 'type', 'antonym'],
      properties: {
        ...Object.fromEntries(
          languages.map(language => [language, languageSchema]),
        ),
        type: { type: 'string', enum: WORD_TYPE_ORDER },
        antonym: { type: 'string' },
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

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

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
    outputs: (Partial<WordEntry> & { type: WordType; antonym: string })[];
  };
  const { type: llmType, antonym, ...translated } = outputs[0];
  // Languages left out come back empty; the client asks again when one is turned on.
  const entry = Object.fromEntries(
    LANGUAGE_ORDER.map(language => [
      language,
      translated[language] ?? EMPTY_TRANSLATION,
    ]),
  ) as WordEntry;
  return NextResponse.json({
    entry,
    type: chosen.type ?? llmType,
    antonym,
  } satisfies WordResult);
}
