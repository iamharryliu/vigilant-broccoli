const ELEVENLABS_BASE_URL = 'https://api.elevenlabs.io/v1';

export const ELEVENLABS_ENDPOINTS = {
  SPEECH_TO_TEXT: `${ELEVENLABS_BASE_URL}/speech-to-text`,
  TEXT_TO_SPEECH: `${ELEVENLABS_BASE_URL}/text-to-speech`,
} as const;

export const ELEVENLABS_VOICES = {
  GEORGE: 'JBFqnCBsd6RMkjVDRZzb',
  ARIA: '9BWtsMINqrJLrRacOk9x',
  ROGER: 'CwhRBWXHgx4WhNpiEJuK',
  SARAH: 'EXAVITQu4vr4xnSDxMaL',
  LAURA: 'FGY2WhTYpPnrIDTdsKH5',
  CHARLIE: 'IKne3meq5aSn9XLyUdCD',
  CALLUM: 'N2lVS1w4EtoT3dr4eOWO',
  RIVER: 'SAz9YHcvj6GT2YYXdXww',
  LIAM: 'TX3LPaxmHKxFdv7VOQHJ',
  CHARLOTTE: 'XB0fDUnXU5powFXDhCwa',
  ALICE: 'Xb7hH8MSUJpSbSDYk0k2',
  MATILDA: 'XrExE9yKIg1WjnnlVkGX',
  WILL: 'bIHbv24MWmeRgasZH58o',
  JESSICA: 'cgSgspJ2msm6clMCkdW9',
  ERIC: 'cjVigY5qzO86Huf0OWal',
  CHRIS: 'iP95p4xoKVk53GoZ742B',
  BRIAN: 'nPczCjzI2devNBz1zQrb',
  DANIEL: 'onwK4e9ZLuTAKqWW03F9',
  LILY: 'pFZP5JQG7iQjIQuC4Bku',
  BILL: 'pqHfZKP75CvOlQylNhV4',
  DEFAULT: 'JBFqnCBsd6RMkjVDRZzb',
} as const;

export const ELEVENLABS_TTS_MODELS = {
  MULTILINGUAL_V2: 'eleven_multilingual_v2',
  TURBO_V2_5: 'eleven_turbo_v2_5',
} as const;

export const ELEVENLABS_TTS_OUTPUT_FORMATS = {
  MP3_44100_128: 'mp3_44100_128',
} as const;

export const ELEVENLABS_STT_MODELS = {
  V1: 'scribe_v1',
  V2: 'scribe_v2',
} as const;

export const ELEVENLABS_LANGUAGES = {
  ENGLISH: 'eng',
  SPANISH: 'es',
  FRENCH: 'fr',
  GERMAN: 'de',
  ITALIAN: 'it',
  PORTUGUESE: 'pt',
  DUTCH: 'nl',
  POLISH: 'pl',
  RUSSIAN: 'ru',
  JAPANESE: 'ja',
  CHINESE: 'zh',
  KOREAN: 'ko',
  SWEDISH: 'sv',
} as const;

export const ELEVENLABS_QUOTA_EXCEEDED_STATUS = 'quota_exceeded';

export const CARTESIA_ENDPOINTS = {
  TEXT_TO_SPEECH: 'https://api.cartesia.ai/tts/bytes',
  VOICES: 'https://api.cartesia.ai/voices',
} as const;

export const CARTESIA_VOICES_PAGE_SIZE = 100;

export const CARTESIA_API_VERSION = '2025-04-16';

export const CARTESIA_TTS_MODELS = {
  // Pinned model ids get sunset (sonic-2 already is); the alias tracks the current one.
  SONIC_LATEST: 'sonic-latest',
} as const;

// "Skylar - Friendly Guide", a public Cartesia voice; override with CARTESIA_VOICE_ID.
export const CARTESIA_DEFAULT_VOICE_ID = 'db6b0ed5-d5d3-463d-ae85-518a07d3c2b4';

export const CARTESIA_DEFAULT_LANGUAGE = 'en';
