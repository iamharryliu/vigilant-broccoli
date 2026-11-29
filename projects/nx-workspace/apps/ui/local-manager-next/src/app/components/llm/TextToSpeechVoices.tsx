'use client';

import {
  Button,
  Select,
  Textarea,
  Text,
  useTextToSpeech,
} from '@vigilant-broccoli/react-lib';
import {
  ELEVENLABS_FREE_VOICE_OPTIONS,
  DEFAULT_VOICE_ID,
  TTS_PROVIDER,
  TTS_PROVIDER_OPTIONS,
} from '@vigilant-broccoli/common-js';
import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { API_ENDPOINTS } from '../../constants/api-endpoints';
import { authFetch } from '../../../../libs/auth';

const DEFAULT_TEXT =
  'Hello! This is a text to speech demo. How does my voice sound?';
const PLACEHOLDER_TEXT = 'Enter text to speak...';
const PLACEHOLDER_VOICE = 'Select voice';
const PLACEHOLDER_PROVIDER = 'Select provider';
const AUDIO_TYPE = 'audio/mpeg';
const LABEL_GENERATING = 'Generating...';
const LABEL_SPEAK = 'Speak';

type VoiceOption = (typeof ELEVENLABS_FREE_VOICE_OPTIONS)[number];

const DEFAULT_VOICE =
  ELEVENLABS_FREE_VOICE_OPTIONS.find(v => v.value === DEFAULT_VOICE_ID) ??
  ELEVENLABS_FREE_VOICE_OPTIONS[0];

type ProviderOption = (typeof TTS_PROVIDER_OPTIONS)[number];

const DEFAULT_PROVIDER = TTS_PROVIDER_OPTIONS[0];

export const TextToSpeechVoices = () => {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [voice, setVoice] = useState<VoiceOption>(DEFAULT_VOICE);
  const [provider, setProvider] = useState<ProviderOption>(DEFAULT_PROVIDER);
  const isElevenLabs = provider.value === TTS_PROVIDER.ELEVENLABS;
  const { audioUrl, error, isLoading, speak } = useTextToSpeech({
    authFetch,
    endpoint: API_ENDPOINTS.TEXT_TO_SPEECH,
  });

  return (
    <div className="flex flex-col gap-4">
      <Textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={PLACEHOLDER_TEXT}
        rows={4}
        className="w-full"
      />

      <div className="flex gap-2 items-center">
        <Select
          options={TTS_PROVIDER_OPTIONS as unknown as ProviderOption[]}
          value={provider}
          onValueChange={setProvider}
          optionDisplayKey="label"
          optionIdentifier="value"
          placeholder={PLACEHOLDER_PROVIDER}
        />

        {isElevenLabs && (
          <Select
            options={ELEVENLABS_FREE_VOICE_OPTIONS as unknown as VoiceOption[]}
            value={voice}
            onValueChange={setVoice}
            optionDisplayKey="label"
            optionIdentifier="value"
            placeholder={PLACEHOLDER_VOICE}
          />
        )}

        <Button
          onClick={() =>
            speak(text, {
              provider: provider.value,
              ...(isElevenLabs && { voiceId: voice.value }),
            })
          }
          disabled={isLoading || !text.trim()}
          loading={isLoading}
        >
          <Volume2 size={16} />
          {isLoading ? LABEL_GENERATING : LABEL_SPEAK}
        </Button>
      </div>

      {error && (
        <Text size="2" color="red">
          {error}
        </Text>
      )}

      {audioUrl && (
        <audio key={audioUrl} controls autoPlay className="w-full">
          <source src={audioUrl} type={AUDIO_TYPE} />
        </audio>
      )}
    </div>
  );
};
