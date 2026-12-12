# Language Learning

- Home's **Language** tab (GraduationCap icon, `/?tab=Language`) is the same view as mobile-manager-next's. Behaviour, word list, speech and settings are described in [language-learning.md](../../../../mobile-manager-next/docs/features/language-learning.md); this note covers only what differs here.
- A spinner (`role="status"`, "Loading words") shows while the first word loads, before any word is on screen. Later loads dim the current word instead.
- The tab is `LanguageLearningComponent` (`src/app/components/language-learning/`), with its hooks in `src/app/hooks/` (`useSeenWords`, `useVisibleLanguages`, `useAutoplayLanguages`, `useSpeechSpeed`, `useSpeakOnSelect`). Seen words, languages, autoplay and speed are saved in this origin's `localStorage` under the same `language-learning-*` keys, so they are separate from the phone's.
- `POST /api/language-learning/word` and `/sentence` run the same prompts as mobile-manager-next's routes through `proxyToExpress` (`src/lib/vb-express.ts`) and VB Express's LLM endpoint. Like the other routes here they have no sign-in check, since the app runs locally. Spoken audio goes through this app's existing `/api/text-to-speech`.
- `src/app/constants/everyday-words.ts` and `language-learning-words.ts` are copies of mobile-manager-next's. Regenerate the word list with its `scripts/generate-everyday-words.py`, then copy the file here so the two stay in step.
- The demo shows the "not available in the demo" notice instead, because both calls are paid services.
