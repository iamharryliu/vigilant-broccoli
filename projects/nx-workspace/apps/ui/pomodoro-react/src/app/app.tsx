import { ThemeProvider } from '@vigilant-broccoli/react-lib';
import {
  PomodoroEngine,
  PomodoroUtilityContent,
} from '@vigilant-broccoli/react-pomodoro';

const THEME_STORAGE_KEY = 'pomodoro-react-theme';

const MUSIC_TRACKS = [
  { id: 'soft-calm', label: 'Soft Calm', src: '/music/soft-calm.ogg' },
  { id: 'stay-calm', label: 'Stay Calm', src: '/music/stay-calm.ogg' },
  { id: 'calm-down', label: 'Calm Down', src: '/music/calm-down.ogg' },
];

export function App() {
  return (
    <ThemeProvider storageKey={THEME_STORAGE_KEY}>
      <PomodoroEngine musicTracks={MUSIC_TRACKS} />
      <main className="flex min-h-dvh items-center justify-center bg-background p-4 text-foreground">
        <PomodoroUtilityContent />
      </main>
    </ThemeProvider>
  );
}
export default App;
