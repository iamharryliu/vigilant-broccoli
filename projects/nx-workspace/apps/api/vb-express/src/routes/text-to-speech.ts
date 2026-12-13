import { FastifyPluginAsync } from 'fastify';
import { Readable } from 'stream';
import { TtsProvider } from '@vigilant-broccoli/audio';
import {
  CONTENT_TYPE_HEADER,
  HTTP_STATUS_CODES,
} from '@vigilant-broccoli/common-js';
import { AudioService } from '../libs/audio.service';

const ERROR_TEXT_REQUIRED = 'Text is required';
const ERROR_TTS_FAILED = 'Failed to generate speech';
const ERROR_VOICES_FAILED = 'Failed to list voices';
const AUDIO_CONTENT_TYPE = 'audio/mpeg';
const CACHE_CONTROL_HEADER = 'Cache-Control';
const NO_STORE = 'no-store';

type TextToSpeechBody = {
  text?: string;
  voiceId?: string;
  languageCode?: string;
  provider?: TtsProvider;
};

const textToSpeechRoutes: FastifyPluginAsync = async app => {
  app.get('/voices', async (_req, reply) => {
    try {
      return await AudioService.getCartesiaVoices();
    } catch (err) {
      console.error(ERROR_VOICES_FAILED, err);
      return reply
        .code(HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR)
        .send({ error: ERROR_VOICES_FAILED });
    }
  });

  app.post('/', async (req, reply) => {
    const { text, voiceId, languageCode, provider } =
      req.body as TextToSpeechBody;

    if (!text?.trim()) {
      return reply
        .code(HTTP_STATUS_CODES.BAD_REQUEST)
        .send({ error: ERROR_TEXT_REQUIRED });
    }

    try {
      const audioStream = await AudioService.streamTextToSpeech(text.trim(), {
        ...(voiceId?.trim() && { voiceId: voiceId.trim() }),
        ...(languageCode?.trim() && { languageCode: languageCode.trim() }),
        ...(provider && { provider }),
      });

      reply.header(CONTENT_TYPE_HEADER, AUDIO_CONTENT_TYPE);
      reply.header(CACHE_CONTROL_HEADER, NO_STORE);
      return reply.send(
        Readable.fromWeb(audioStream as Parameters<typeof Readable.fromWeb>[0]),
      );
    } catch (err) {
      console.error(ERROR_TTS_FAILED, err);
      return reply
        .code(HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR)
        .send({ error: ERROR_TTS_FAILED });
    }
  });
};

export default textToSpeechRoutes;
