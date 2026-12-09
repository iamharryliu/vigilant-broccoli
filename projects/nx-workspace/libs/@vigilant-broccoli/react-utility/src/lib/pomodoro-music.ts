const GESTURE_EVENTS = ['pointerdown', 'keydown'] as const;
const MAX_VOLUME_PERCENT = 100;

export const MUSIC_TRACK_ALL = 'all';

export interface PomodoroMusicTrack {
  id: string;
  label: string;
  src: string;
}

interface PomodoroMusicSync {
  shouldPlay: boolean;
  volumePercent: number;
  trackId: string;
}

export interface PomodoroMusic {
  sync: (options: PomodoroMusicSync) => void;
  dispose: () => void;
}

// One shared element plays either the chosen track on repeat or, for "all",
// every track in order from a random start. Pausing keeps the position so
// music resumes where it stopped.
export const createPomodoroMusic = (
  tracks: readonly PomodoroMusicTrack[],
): PomodoroMusic => {
  const audio = new Audio();
  audio.preload = 'none';
  let index = Math.floor(Math.random() * tracks.length);
  let trackId = MUSIC_TRACK_ALL;
  let wantsPlay = false;
  let isWaitingForGesture = false;

  audio.src = tracks[index].src;

  const clearGestureRetry = () => {
    isWaitingForGesture = false;
    GESTURE_EVENTS.forEach(type => window.removeEventListener(type, retry));
  };

  // Browsers reject play() without a user gesture, e.g. a timer resumed by a
  // reload; retry on the next interaction.
  const play = () => {
    if (!wantsPlay) return;
    audio.play().catch(() => {
      if (isWaitingForGesture) return;
      isWaitingForGesture = true;
      GESTURE_EVENTS.forEach(type => window.addEventListener(type, retry));
    });
  };

  function retry() {
    clearGestureRetry();
    play();
  }

  const load = (nextIndex: number) => {
    index = nextIndex;
    audio.src = tracks[index].src;
  };

  const playNext = () => {
    load((index + 1) % tracks.length);
    play();
  };

  // A stored id for a track that no longer exists falls back to all tracks.
  const select = (id: string) => {
    const selectedIndex = tracks.findIndex(track => track.id === id);
    const nextId = selectedIndex === -1 ? MUSIC_TRACK_ALL : id;
    if (nextId === trackId) return;
    trackId = nextId;
    audio.loop = nextId !== MUSIC_TRACK_ALL;
    if (selectedIndex !== -1) load(selectedIndex);
  };

  audio.addEventListener('ended', playNext);

  return {
    sync: ({ shouldPlay, volumePercent, trackId: nextTrackId }) => {
      audio.volume = Math.min(volumePercent, MAX_VOLUME_PERCENT) / 100;
      select(nextTrackId);
      wantsPlay = shouldPlay;
      if (shouldPlay) play();
      else audio.pause();
    },
    dispose: () => {
      wantsPlay = false;
      clearGestureRetry();
      audio.removeEventListener('ended', playNext);
      audio.pause();
      audio.removeAttribute('src');
    },
  };
};
