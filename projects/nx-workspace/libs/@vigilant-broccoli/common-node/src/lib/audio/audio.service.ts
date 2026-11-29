import { TTS_PROVIDER, TtsProvider } from '@vigilant-broccoli/common-js';
import {
  ELEVENLABS_ENDPOINTS,
  ELEVENLABS_VOICES,
  ELEVENLABS_TTS_MODELS,
  ELEVENLABS_TTS_OUTPUT_FORMATS,
  ELEVENLABS_STT_MODELS,
  ELEVENLABS_LANGUAGES,
  ELEVENLABS_QUOTA_EXCEEDED_STATUS,
  CARTESIA_ENDPOINTS,
  CARTESIA_API_VERSION,
  CARTESIA_TTS_MODELS,
  CARTESIA_DEFAULT_VOICE_ID,
  CARTESIA_DEFAULT_LANGUAGE,
  CARTESIA_VOICES_PAGE_SIZE,
} from './audio.consts';

interface TextToSpeechOptions {
  provider?: TtsProvider;
  voiceId?: string;
  modelId?: string;
  outputFormat?: string;
  languageCode?: string;
}

const DEFAULT_TTS_OPTIONS = {
  voiceId: ELEVENLABS_VOICES.DEFAULT,
  modelId: ELEVENLABS_TTS_MODELS.MULTILINGUAL_V2,
  outputFormat: ELEVENLABS_TTS_OUTPUT_FORMATS.MP3_44100_128,
};

interface TranscribeOptions {
  modelId?: string;
  diarize?: boolean;
  tagAudioEvents?: boolean;
  languageCode?: string;
}

const DEFAULT_OPTIONS: Required<TranscribeOptions> = {
  modelId: ELEVENLABS_STT_MODELS.V2,
  diarize: false,
  tagAudioEvents: false,
  languageCode: ELEVENLABS_LANGUAGES.ENGLISH,
};

const getApiKey = () => {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set');
  return key;
};

const HTTP_TOO_MANY_REQUESTS = 429;

const cartesiaHeaders = () => ({
  'X-API-Key': process.env.CARTESIA_API_KEY as string,
  'Cartesia-Version': CARTESIA_API_VERSION,
});

export interface CartesiaVoice {
  id: string;
  name: string;
  language: string;
  gender?: string;
  description?: string;
}

let cartesiaVoicesCache: CartesiaVoice[] | undefined;

const fetchCartesiaVoices = async (): Promise<CartesiaVoice[]> => {
  const voices: CartesiaVoice[] = [];
  let startingAfter: string | undefined;
  do {
    const url = new URL(CARTESIA_ENDPOINTS.VOICES);
    url.searchParams.set('limit', String(CARTESIA_VOICES_PAGE_SIZE));
    if (startingAfter) url.searchParams.set('starting_after', startingAfter);
    const res = await fetch(url, { headers: cartesiaHeaders() });
    if (!res.ok) {
      throw new Error(
        `Cartesia voice list failed: ${res.status} ${await res.text()}`,
      );
    }
    const page = await res.json();
    voices.push(
      ...page.data.map((voice: CartesiaVoice) => ({
        id: voice.id,
        name: voice.name,
        language: voice.language,
        gender: voice.gender,
        description: voice.description,
      })),
    );
    startingAfter = page.has_more ? page.next_page : undefined;
  } while (startingAfter);
  return voices;
};

// Cartesia voices are not ElevenLabs voices, so the quota fallback passes no
// voiceId and uses CARTESIA_VOICE_ID.
const streamCartesiaTextToSpeech = async (
  text: string,
  languageCode?: string,
  voiceId?: string,
): Promise<ReadableStream> => {
  const res = await fetch(CARTESIA_ENDPOINTS.TEXT_TO_SPEECH, {
    method: 'POST',
    headers: { ...cartesiaHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model_id: CARTESIA_TTS_MODELS.SONIC_LATEST,
      transcript: text,
      voice: {
        mode: 'id',
        id:
          voiceId ?? process.env.CARTESIA_VOICE_ID ?? CARTESIA_DEFAULT_VOICE_ID,
      },
      language: languageCode ?? CARTESIA_DEFAULT_LANGUAGE,
      output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 },
    }),
  });

  if (!res.ok) {
    throw new Error(
      `Cartesia text to speech failed: ${res.status} ${await res.text()}`,
    );
  }
  return res.body as ReadableStream;
};

const isElevenLabsQuotaError = (status: number, detail: unknown) =>
  status === HTTP_TOO_MANY_REQUESTS ||
  (typeof detail === 'object' &&
    detail !== null &&
    (detail as { status?: string }).status ===
      ELEVENLABS_QUOTA_EXCEEDED_STATUS);

export const AudioService = {
  getTranscriptText: async (
    audio: Blob,
    options: TranscribeOptions = {},
  ): Promise<string> => {
    const { modelId, diarize, tagAudioEvents, languageCode } = {
      ...DEFAULT_OPTIONS,
      ...options,
    };

    const body = new FormData();
    body.append('file', audio, 'recording.webm');
    body.append('model_id', modelId);
    body.append('diarize', String(diarize));
    body.append('tag_audio_events', String(tagAudioEvents));
    body.append('language_code', languageCode);

    const res = await fetch(ELEVENLABS_ENDPOINTS.SPEECH_TO_TEXT, {
      method: 'POST',
      headers: { 'xi-api-key': getApiKey() },
      body,
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.detail ?? 'Transcription failed');
    return data.text as string;
  },

  getCartesiaVoices: async (): Promise<CartesiaVoice[]> => {
    cartesiaVoicesCache ??= await fetchCartesiaVoices();
    return cartesiaVoicesCache;
  },

  streamTextToSpeech: async (
    text: string,
    options: TextToSpeechOptions = {},
  ): Promise<ReadableStream> => {
    const { languageCode, provider } = options;
    if (provider === TTS_PROVIDER.CARTESIA) {
      return streamCartesiaTextToSpeech(text, languageCode, options.voiceId);
    }
    const { voiceId, modelId, outputFormat } = {
      ...DEFAULT_TTS_OPTIONS,
      ...(languageCode && { modelId: ELEVENLABS_TTS_MODELS.TURBO_V2_5 }),
      ...options,
    };

    const res = await fetch(
      `${ELEVENLABS_ENDPOINTS.TEXT_TO_SPEECH}/${voiceId}?output_format=${outputFormat}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': getApiKey(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          model_id: modelId,
          ...(languageCode && { language_code: languageCode }),
        }),
      },
    );

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const detail = data.detail;
      if (
        process.env.CARTESIA_API_KEY &&
        isElevenLabsQuotaError(res.status, detail)
      ) {
        return streamCartesiaTextToSpeech(text, languageCode);
      }
      const message =
        typeof detail === 'string' ? detail : JSON.stringify(detail);
      throw new Error(message ?? 'Text to speech failed');
    }

    return res.body as ReadableStream;
  },
};
