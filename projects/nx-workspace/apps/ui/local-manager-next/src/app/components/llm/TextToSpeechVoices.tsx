'use client';

import { Button, Select, Textarea, Text } from '@vigilant-broccoli/react-lib';
import { useTextToSpeech } from '@vigilant-broccoli/react-lib-speech';
import {
  ELEVENLABS_FREE_VOICE_OPTIONS,
  DEFAULT_VOICE_ID,
  TTS_PROVIDER,
  TTS_PROVIDER_OPTIONS,
} from '@vigilant-broccoli/audio';
import { useEffect, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { API_ENDPOINTS } from '../../constants/api-endpoints';
import { authFetch } from '../../../../libs/auth';

const DEFAULT_TEXT =
  'Hello! This is a text to speech demo. How does my voice sound?';
const PLACEHOLDER_TEXT = 'Enter text to speak...';
const PLACEHOLDER_VOICE = 'Select voice';
const PLACEHOLDER_PROVIDER = 'Select provider';
const PLACEHOLDER_LANGUAGE = 'Language';
const AUDIO_TYPE = 'audio/mpeg';
const LABEL_GENERATING = 'Generating...';
const LABEL_SPEAK = 'Speak';
const LABEL_LOADING_VOICES = 'Loading voices...';
const ERROR_VOICES = 'Failed to load Cartesia voices';
const DEFAULT_CARTESIA_LANGUAGE = 'en';

type VoiceOption = (typeof ELEVENLABS_FREE_VOICE_OPTIONS)[number];
type ProviderOption = (typeof TTS_PROVIDER_OPTIONS)[number];
type CartesiaVoice = {
  id: string;
  name: string;
  language: string;
  gender?: string;
};
type LanguageOption = { label: string; value: string };

const DEFAULT_VOICE =
  ELEVENLABS_FREE_VOICE_OPTIONS.find(v => v.value === DEFAULT_VOICE_ID) ??
  ELEVENLABS_FREE_VOICE_OPTIONS[0];

const DEFAULT_PROVIDER = TTS_PROVIDER_OPTIONS[0];

const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });

const toLanguageOption = (code: string): LanguageOption => ({
  label: `${languageNames.of(code) ?? code} (${code})`,
  value: code,
});

const toVoiceOption = (voice: CartesiaVoice): VoiceOption =>
  ({
    label: voice.gender ? `${voice.name} (${voice.gender})` : voice.name,
    value: voice.id,
  }) as VoiceOption;

export const TextToSpeechVoices = () => {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [voice, setVoice] = useState<VoiceOption>(DEFAULT_VOICE);
  const [provider, setProvider] = useState<ProviderOption>(DEFAULT_PROVIDER);
  const [cartesiaVoices, setCartesiaVoices] = useState<CartesiaVoice[]>();
  const [cartesiaVoice, setCartesiaVoice] = useState<VoiceOption>();
  const [language, setLanguage] = useState<LanguageOption>(
    toLanguageOption(DEFAULT_CARTESIA_LANGUAGE),
  );
  const [voicesError, setVoicesError] = useState<string>();
  const isElevenLabs = provider.value === TTS_PROVIDER.ELEVENLABS;
  const { audioUrl, error, isLoading, speak } = useTextToSpeech({
    authFetch,
    endpoint: API_ENDPOINTS.TEXT_TO_SPEECH,
  });

  useEffect(() => {
    if (isElevenLabs || cartesiaVoices) return;
    authFetch(API_ENDPOINTS.TEXT_TO_SPEECH_VOICES)
      .then(res =>
        res.ok ? res.json() : Promise.reject(new Error(ERROR_VOICES)),
      )
      .then(setCartesiaVoices)
      .catch(() => setVoicesError(ERROR_VOICES));
  }, [isElevenLabs, cartesiaVoices]);

  const languageOptions = useMemo(
    () =>
      [...new Set((cartesiaVoices ?? []).map(v => v.language))]
        .sort()
        .map(toLanguageOption),
    [cartesiaVoices],
  );
  const cartesiaVoiceOptions = useMemo(
    () =>
      (cartesiaVoices ?? [])
        .filter(v => v.language === language.value)
        .map(toVoiceOption),
    [cartesiaVoices, language],
  );
  const selectedCartesiaVoice = cartesiaVoiceOptions.find(
    v => v.value === cartesiaVoice?.value,
  );

  const handleSpeak = () =>
    speak(
      text,
      isElevenLabs
        ? { provider: provider.value, voiceId: voice.value }
        : {
            provider: provider.value,
            languageCode: language.value,
            voiceId: (selectedCartesiaVoice ?? cartesiaVoiceOptions[0])?.value,
          },
    );

  return (
    <div className="flex flex-col gap-4">
      <Textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={PLACEHOLDER_TEXT}
        rows={4}
        className="w-full"
      />

      <div className="flex flex-wrap gap-2 items-center">
        <Select
          options={TTS_PROVIDER_OPTIONS as unknown as ProviderOption[]}
          value={provider}
          onValueChange={setProvider}
          optionDisplayKey="label"
          optionIdentifier="value"
          placeholder={PLACEHOLDER_PROVIDER}
        />

        {isElevenLabs ? (
          <Select
            options={ELEVENLABS_FREE_VOICE_OPTIONS as unknown as VoiceOption[]}
            value={voice}
            onValueChange={setVoice}
            optionDisplayKey="label"
            optionIdentifier="value"
            placeholder={PLACEHOLDER_VOICE}
          />
        ) : cartesiaVoices ? (
          <>
            <Select
              options={languageOptions}
              value={language}
              onValueChange={setLanguage}
              optionDisplayKey="label"
              optionIdentifier="value"
              placeholder={PLACEHOLDER_LANGUAGE}
            />
            <Select
              options={cartesiaVoiceOptions}
              value={selectedCartesiaVoice}
              onValueChange={setCartesiaVoice}
              optionDisplayKey="label"
              optionIdentifier="value"
              placeholder={PLACEHOLDER_VOICE}
            />
          </>
        ) : (
          !voicesError && <Text size="2">{LABEL_LOADING_VOICES}</Text>
        )}

        <Button
          onClick={handleSpeak}
          disabled={isLoading || !text.trim()}
          loading={isLoading}
        >
          <Volume2 size={16} />
          {isLoading ? LABEL_GENERATING : LABEL_SPEAK}
        </Button>
      </div>

      {(error || voicesError) && (
        <Text size="2" color="red">
          {error ?? voicesError}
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
