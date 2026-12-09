'use client';

import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Input,
  Select,
  SettingsGroup,
  SettingsRow,
  Switch,
  Text,
} from '@vigilant-broccoli/react-lib';
import {
  BellOff,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SkipForward,
  Volume2,
  VolumeOff,
} from 'lucide-react';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { playBeep } from '@vigilant-broccoli/react-utility';
import {
  createPomodoroMusic,
  MUSIC_TRACK_ALL,
  type PomodoroMusicTrack,
} from '../pomodoro-music';

const NOTIFICATION_FREQUENCY = 880;
const NOTIFICATION_DURATION = 0.15;
const NOTIFICATION_BEEP_COUNT = 3;
const NOTIFICATION_BEEP_GAP = 0.2;
const BREAK_BEEP_INTERVAL_MS = 1500;
const TICK_INTERVAL_MS = 250;
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MAX_MINUTES = 180;

const CIRCLE_SIZE = 200;
const CIRCLE_CENTER = CIRCLE_SIZE / 2;
const CIRCLE_RADIUS = 90;
const CIRCLE_STROKE_WIDTH = 8;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;
const ICON_SIZE = 16;

const POMODORO_STATE_EVENT = 'vb-pomodoro-state';
const POMODORO_COMMAND_EVENT = 'vb-pomodoro-command';
const SETTINGS_STORAGE_KEY = 'vb-pomodoro-settings';
const TIMER_STORAGE_KEY = 'vb-pomodoro-timer';
const CMD_TOGGLE = 'toggle';
const CMD_RESET = 'reset';
const CMD_SKIP = 'skip';
const CMD_DISMISS = 'dismiss';
const CMD_UPDATE_SETTINGS = 'updateSettings';
const CMD_REQUEST_STATE = 'requestState';

export const POMODORO_MODE = {
  WORK: 'work',
  SHORT_BREAK: 'shortBreak',
} as const;

export type PomodoroMode = (typeof POMODORO_MODE)[keyof typeof POMODORO_MODE];

type MinutesKey = PomodoroMode;

// Which finished sessions roll straight into the next one without waiting
// for the alert to be dismissed.
const AUTO_START = {
  NONE: 'none',
  BREAKS: 'breaks',
  FOCUS: 'focus',
  BOTH: 'both',
} as const;

type AutoStart = (typeof AUTO_START)[keyof typeof AUTO_START];

const AUTO_START_OPTIONS: AutoStart[] = Object.values(AUTO_START);

const AUTO_START_LABELS: Record<AutoStart, string> = {
  [AUTO_START.NONE]: 'Off',
  [AUTO_START.BREAKS]: 'Breaks',
  [AUTO_START.FOCUS]: 'Focus sessions',
  [AUTO_START.BOTH]: 'Breaks and focus',
};

const MODES = Object.values(POMODORO_MODE);

const MODE_LABELS: Record<PomodoroMode, string> = {
  [POMODORO_MODE.WORK]: 'Focus Time',
  [POMODORO_MODE.SHORT_BREAK]: 'Break',
};

const MODE_BADGE_COLOR: Record<PomodoroMode, 'blue' | 'green'> = {
  [POMODORO_MODE.WORK]: 'blue',
  [POMODORO_MODE.SHORT_BREAK]: 'green',
};

const MODE_STROKE: Record<PomodoroMode, string> = {
  [POMODORO_MODE.WORK]: 'var(--blue-9)',
  [POMODORO_MODE.SHORT_BREAK]: 'var(--green-9)',
};

const MODE_NOTIFICATION: Record<PomodoroMode, string> = {
  [POMODORO_MODE.WORK]: 'Break over. Time to focus.',
  [POMODORO_MODE.SHORT_BREAK]: 'Time for a break.',
};

const MINUTE_FIELDS: { key: MinutesKey; label: string }[] = [
  { key: POMODORO_MODE.WORK, label: 'Focus (min)' },
  { key: POMODORO_MODE.SHORT_BREAK, label: 'Break (min)' },
];

const LABEL_SETTINGS = 'Settings';
const LABEL_START = 'Start';
const LABEL_PAUSE = 'Pause';
const LABEL_RESET = 'Reset';
const LABEL_SKIP = 'Skip';
const LABEL_DISMISS = 'Dismiss';
const LABEL_MUTE = 'Mute all sounds';
const LABEL_UNMUTE = 'Unmute all sounds';
const LABEL_COMPLETED_SUFFIX = 'completed';
const LABEL_AUTO_START = 'Auto-start';
const LABEL_LEFT = 'left';
const LABEL_PASSED = 'passed';
const LABEL_OF = 'of';
const LABEL_SHOW_LEFT = 'Show time left';
const LABEL_SHOW_PASSED = 'Show time passed';
const LABEL_GROUP_TIMER = 'Timer';
const LABEL_GROUP_MUSIC = 'Music';
const LABEL_MUSIC = 'Focus music';
const LABEL_MUSIC_VOLUME = 'Music volume';
const LABEL_MUSIC_TRACK = 'Music track';
const LABEL_ALL_TRACKS = 'All tracks';

const DEFAULT_MUSIC_VOLUME = 30;
const MAX_MUSIC_VOLUME = 100;

const PERMISSION_GRANTED = 'granted';
const PERMISSION_DEFAULT = 'default';

const CURSOR_POINTER: CSSProperties = { cursor: 'pointer' };

const FADED_STAGE_OPACITY = 0.4;

const STAGE_SEQUENCE_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.75rem',
};

const ORIGINAL_TIME_STYLE: CSSProperties = {
  fontSize: '0.85rem',
  fontWeight: 400,
  color: 'var(--gray-10)',
};

const SETTINGS_SECTIONS_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '1.5rem',
  marginTop: '0.75rem',
};

const SETTINGS_SECTION_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.75rem',
};

const NUMBER_INPUT_STYLE: CSSProperties = { width: '5rem' };

const VOLUME_INPUT_STYLE: CSSProperties = { width: '7rem', cursor: 'pointer' };

interface PomodoroSettings {
  work: number;
  shortBreak: number;
  musicEnabled: boolean;
  musicVolume: number;
  musicTrack: string;
  autoStart: AutoStart;
  muted: boolean;
  showElapsed: boolean;
}

interface PomodoroState {
  mode: PomodoroMode;
  secondsLeft: number;
  isRunning: boolean;
  completedCount: number;
  isAlerting: boolean;
  musicTracks: readonly Pick<PomodoroMusicTrack, 'id' | 'label'>[];
  settings: PomodoroSettings;
}

interface StoredTimer {
  mode: PomodoroMode;
  completedCount: number;
  isRunning: boolean;
  secondsLeft: number;
  endsAt: number;
}

const DEFAULT_SETTINGS: PomodoroSettings = {
  work: 25,
  shortBreak: 5,
  musicEnabled: true,
  musicVolume: DEFAULT_MUSIC_VOLUME,
  musicTrack: MUSIC_TRACK_ALL,
  autoStart: AUTO_START.NONE,
  muted: false,
  showElapsed: false,
};

const formatTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const getDuration = (mode: PomodoroMode, settings: PomodoroSettings): number =>
  settings[mode] * SECONDS_PER_MINUTE;

const shouldAutoStart = (nextMode: PomodoroMode, autoStart: AutoStart) =>
  autoStart === AUTO_START.BOTH ||
  autoStart ===
    (nextMode === POMODORO_MODE.WORK ? AUTO_START.FOCUS : AUTO_START.BREAKS);

const getOtherMode = (mode: PomodoroMode): PomodoroMode =>
  mode === POMODORO_MODE.WORK ? POMODORO_MODE.SHORT_BREAK : POMODORO_MODE.WORK;

const playNotificationSound = (): void => {
  playBeep({
    frequency: NOTIFICATION_FREQUENCY,
    duration: NOTIFICATION_DURATION,
    count: NOTIFICATION_BEEP_COUNT,
    gap: NOTIFICATION_BEEP_GAP,
  });
};

const emitState = (state: PomodoroState) => {
  window.dispatchEvent(
    new CustomEvent(POMODORO_STATE_EVENT, { detail: state }),
  );
};

const sendCommand = (command: string, payload?: unknown) => {
  window.dispatchEvent(
    new CustomEvent(POMODORO_COMMAND_EVENT, { detail: { command, payload } }),
  );
};

const clampInt = (value: unknown, fallback: number, max: number): number => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, max) : fallback;
};

const clampVolume = (value: unknown): number => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n)
    ? Math.min(Math.max(n, 0), MAX_MUSIC_VOLUME)
    : DEFAULT_MUSIC_VOLUME;
};

const readJson = (key: string): Record<string, unknown> => {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : {};
};

const loadSettings = (): PomodoroSettings => {
  const stored = readJson(SETTINGS_STORAGE_KEY);
  return {
    work: clampInt(stored.work, DEFAULT_SETTINGS.work, MAX_MINUTES),
    shortBreak: clampInt(
      stored.shortBreak,
      DEFAULT_SETTINGS.shortBreak,
      MAX_MINUTES,
    ),
    muted: stored.muted === true,
    showElapsed: stored.showElapsed === true,
    musicEnabled: stored.musicEnabled !== false,
    musicVolume: clampVolume(stored.musicVolume),
    musicTrack:
      typeof stored.musicTrack === 'string'
        ? stored.musicTrack
        : MUSIC_TRACK_ALL,
    autoStart: AUTO_START_OPTIONS.includes(stored.autoStart as AutoStart)
      ? (stored.autoStart as AutoStart)
      : AUTO_START.NONE,
  };
};

const freshState = (
  settings: PomodoroSettings,
  mode: PomodoroMode,
  completedCount: number,
): PomodoroState => ({
  mode,
  secondsLeft: getDuration(mode, settings),
  isRunning: false,
  completedCount,
  isAlerting: false,
  musicTracks: [],
  settings,
});

// Resumes a running timer from its absolute end time. A session that ended
// while the page was closed finishes silently so no stale alert fires.
const loadTimer = (
  settings: PomodoroSettings,
): { state: PomodoroState; endsAt: number | null } => {
  const stored = readJson(TIMER_STORAGE_KEY) as Partial<StoredTimer>;
  const mode = stored.mode;
  if (!mode || !MODES.includes(mode)) {
    return { state: freshState(settings, POMODORO_MODE.WORK, 0), endsAt: null };
  }
  const completedCount = Math.max(
    0,
    Math.floor(Number(stored.completedCount)) || 0,
  );
  const duration = getDuration(mode, settings);
  if (stored.isRunning === true && Number.isFinite(stored.endsAt)) {
    const endsAt = stored.endsAt as number;
    if (endsAt > Date.now()) {
      return {
        state: {
          ...freshState(settings, mode, completedCount),
          isRunning: true,
          secondsLeft: Math.min(
            duration,
            Math.ceil((endsAt - Date.now()) / MS_PER_SECOND),
          ),
        },
        endsAt,
      };
    }
    const count =
      mode === POMODORO_MODE.WORK ? completedCount + 1 : completedCount;
    return {
      state: freshState(settings, getOtherMode(mode), count),
      endsAt: null,
    };
  }
  const secondsLeft = Math.floor(Number(stored.secondsLeft));
  const state = freshState(settings, mode, completedCount);
  if (secondsLeft >= 1 && secondsLeft <= duration)
    state.secondsLeft = secondsLeft;
  return { state, endsAt: null };
};

const saveTimer = (state: PomodoroState, endsAt: number | null) => {
  const timer: StoredTimer = {
    mode: state.mode,
    completedCount: state.completedCount,
    isRunning: state.isRunning,
    secondsLeft: state.secondsLeft,
    endsAt: state.isRunning && endsAt ? endsAt : 0,
  };
  localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
};

const hasNotifications = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

const showNotification = (mode: PomodoroMode) => {
  if (hasNotifications() && Notification.permission === PERMISSION_GRANTED) {
    new Notification(MODE_NOTIFICATION[mode]);
  }
};

const initialState: PomodoroState = freshState(
  DEFAULT_SETTINGS,
  POMODORO_MODE.WORK,
  0,
);

interface PomodoroEngineProps {
  // Played during running focus sessions; pass a stable array.
  musicTracks?: readonly PomodoroMusicTrack[];
}

export const PomodoroEngine = ({ musicTracks }: PomodoroEngineProps) => {
  const stateRef = useRef<PomodoroState>(initialState);
  const endTimeRef = useRef<number | null>(null);
  const beepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const music = musicTracks?.length ? createPomodoroMusic(musicTracks) : null;

    const syncMusic = () => {
      const s = stateRef.current;
      music?.sync({
        shouldPlay:
          !s.settings.muted &&
          s.settings.musicEnabled &&
          s.isRunning &&
          s.mode === POMODORO_MODE.WORK &&
          !s.isAlerting,
        volumePercent: s.settings.musicVolume,
        trackId: s.settings.musicTrack,
      });
    };

    // Shows the countdown in the tab title only while running, then restores
    // whatever title the host page had.
    let originalTitle: string | null = null;
    const syncTitle = () => {
      const s = stateRef.current;
      if (s.isRunning) {
        originalTitle ??= document.title;
        document.title = `${formatTime(s.secondsLeft)} · ${MODE_LABELS[s.mode]}`;
      } else if (originalTitle !== null) {
        document.title = originalTitle;
        originalTitle = null;
      }
    };

    const playAlert = () => {
      if (!stateRef.current.settings.muted) playNotificationSound();
    };

    const persist = () => {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(stateRef.current.settings),
      );
      saveTimer(stateRef.current, endTimeRef.current);
    };

    const updateState = (patch: Partial<PomodoroState>) => {
      stateRef.current = { ...stateRef.current, ...patch };
      emitState(stateRef.current);
      saveTimer(stateRef.current, endTimeRef.current);
      syncMusic();
      syncTitle();
    };

    const hydrated = loadTimer(loadSettings());
    stateRef.current = {
      ...hydrated.state,
      musicTracks: (musicTracks ?? []).map(({ id, label }) => ({ id, label })),
    };
    endTimeRef.current = hydrated.endsAt;

    const stopBeep = () => {
      if (beepIntervalRef.current) {
        clearInterval(beepIntervalRef.current);
        beepIntervalRef.current = null;
      }
      if (stateRef.current.isAlerting) updateState({ isAlerting: false });
    };

    const dismissAndResume = () => {
      const s = stateRef.current;
      stopBeep();
      if (!s.isRunning && endTimeRef.current === null) {
        endTimeRef.current = Date.now() + s.secondsLeft * MS_PER_SECOND;
        updateState({ isRunning: true });
      }
    };

    const startBeepLoop = () => {
      stopBeep();
      updateState({ isAlerting: true });
      playAlert();
      beepIntervalRef.current = setInterval(playAlert, BREAK_BEEP_INTERVAL_MS);
    };

    const advanceMode = (finished: boolean) => {
      const s = stateRef.current;
      const completedCount =
        s.mode === POMODORO_MODE.WORK ? s.completedCount + 1 : s.completedCount;
      const nextMode = getOtherMode(s.mode);
      const secondsLeft = getDuration(nextMode, s.settings);
      if (finished) {
        const autoStarts = shouldAutoStart(nextMode, s.settings.autoStart);
        if (autoStarts) playAlert();
        else if (!s.isAlerting) startBeepLoop();
        showNotification(nextMode);
        endTimeRef.current = autoStarts
          ? Date.now() + secondsLeft * MS_PER_SECOND
          : null;
        updateState({
          mode: nextMode,
          secondsLeft,
          isRunning: autoStarts,
          completedCount,
        });
      } else {
        endTimeRef.current = s.isRunning
          ? Date.now() + secondsLeft * MS_PER_SECOND
          : null;
        updateState({ mode: nextMode, secondsLeft, completedCount });
      }
    };

    // Editing a duration only reshapes a session that has not been started
    // or paused part-way, so a paused countdown keeps its remaining time.
    const applySettings = (patch: Partial<PomodoroSettings>) => {
      const s = stateRef.current;
      const settings = { ...s.settings, ...patch };
      const untouched =
        !s.isRunning && s.secondsLeft === getDuration(s.mode, s.settings);
      updateState({
        settings,
        ...(untouched ? { secondsLeft: getDuration(s.mode, settings) } : {}),
      });
      persist();
    };

    emitState(stateRef.current);
    syncMusic();
    syncTitle();

    const interval = setInterval(() => {
      const s = stateRef.current;
      if (!s.isRunning) return;
      if (!endTimeRef.current) {
        endTimeRef.current = Date.now() + s.secondsLeft * MS_PER_SECOND;
      }
      const remaining = Math.ceil(
        (endTimeRef.current - Date.now()) / MS_PER_SECOND,
      );
      if (remaining <= 0) {
        advanceMode(true);
      } else if (remaining !== s.secondsLeft) {
        updateState({ secondsLeft: remaining });
      }
    }, TICK_INTERVAL_MS);

    const handlers: Record<string, (payload: unknown) => void> = {
      [CMD_TOGGLE]: () => {
        const s = stateRef.current;
        if (s.isAlerting) {
          dismissAndResume();
          return;
        }
        if (s.isRunning) {
          endTimeRef.current = null;
          updateState({ isRunning: false });
        } else {
          endTimeRef.current = Date.now() + s.secondsLeft * MS_PER_SECOND;
          updateState({ isRunning: true });
        }
      },
      [CMD_RESET]: () => {
        const s = stateRef.current;
        stopBeep();
        endTimeRef.current = null;
        updateState({
          isRunning: false,
          secondsLeft: getDuration(s.mode, s.settings),
        });
      },
      [CMD_SKIP]: () => {
        stopBeep();
        advanceMode(false);
      },
      [CMD_DISMISS]: dismissAndResume,
      [CMD_UPDATE_SETTINGS]: payload =>
        applySettings(payload as Partial<PomodoroSettings>),
      [CMD_REQUEST_STATE]: () => emitState(stateRef.current),
    };

    const onCommand = (e: Event) => {
      const { command, payload } = (e as CustomEvent).detail;
      handlers[command]?.(payload);
    };

    window.addEventListener(POMODORO_COMMAND_EVENT, onCommand);

    return () => {
      clearInterval(interval);
      stopBeep();
      music?.dispose();
      if (originalTitle !== null) document.title = originalTitle;
      window.removeEventListener(POMODORO_COMMAND_EVENT, onCommand);
    };
  }, [musicTracks]);

  return null;
};

interface MinutesSettingProps {
  label: string;
  value: number;
  max: number;
  disabled: boolean;
  onCommit: (value: number) => void;
}

// Keeps a draft so the field can be cleared while typing; only valid
// whole numbers reach the engine.
const MinutesSetting = ({
  label,
  value,
  max,
  disabled,
  onCommit,
}: MinutesSettingProps) => {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => setDraft(String(value)), [value]);

  return (
    <SettingsRow label={label}>
      <Input
        aria-label={label}
        type="number"
        min={1}
        max={max}
        value={draft}
        disabled={disabled}
        style={NUMBER_INPUT_STYLE}
        onChange={e => {
          setDraft(e.target.value);
          const n = Math.floor(Number(e.target.value));
          if (n >= 1 && n <= max) onCommit(n);
        }}
        onBlur={() => setDraft(String(value))}
      />
    </SettingsRow>
  );
};

export const PomodoroUtilityContent = () => {
  const [state, setState] = useState<PomodoroState>(initialState);

  useEffect(() => {
    const onState = (e: Event) =>
      setState((e as CustomEvent<PomodoroState>).detail);
    window.addEventListener(POMODORO_STATE_EVENT, onState);
    sendCommand(CMD_REQUEST_STATE);
    return () => window.removeEventListener(POMODORO_STATE_EVENT, onState);
  }, []);

  const {
    mode,
    secondsLeft,
    isRunning,
    completedCount,
    isAlerting,
    musicTracks,
    settings,
  } = state;

  const trackOptions = [MUSIC_TRACK_ALL, ...musicTracks.map(({ id }) => id)];
  const trackLabels: Record<string, string> = {
    [MUSIC_TRACK_ALL]: LABEL_ALL_TRACKS,
    ...Object.fromEntries(musicTracks.map(({ id, label }) => [id, label])),
  };
  const selectedTrack = trackOptions.includes(settings.musicTrack)
    ? settings.musicTrack
    : MUSIC_TRACK_ALL;

  const updateSettings = (patch: Partial<PomodoroSettings>) =>
    sendCommand(CMD_UPDATE_SETTINGS, patch);

  const { showElapsed } = settings;
  const toggleElapsed = () => updateSettings({ showElapsed: !showElapsed });

  // Permission prompts need a user gesture, so ask on the first Start click.
  const toggleTimer = () => {
    if (
      !isRunning &&
      hasNotifications() &&
      Notification.permission === PERMISSION_DEFAULT
    ) {
      void Notification.requestPermission();
    }
    sendCommand(CMD_TOGGLE);
  };

  const otherMode = getOtherMode(mode);
  const totalSeconds = getDuration(mode, settings);
  const progress = ((totalSeconds - secondsLeft) / totalSeconds) * 100;
  const strokeDashoffset =
    CIRCLE_CIRCUMFERENCE - (progress / 100) * CIRCLE_CIRCUMFERENCE;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.5rem',
        padding: '1rem',
      }}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={showElapsed ? LABEL_SHOW_LEFT : LABEL_SHOW_PASSED}
        onClick={toggleElapsed}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleElapsed();
          }
        }}
        style={{
          position: 'relative',
          width: `${CIRCLE_SIZE}px`,
          height: `${CIRCLE_SIZE}px`,
          cursor: 'pointer',
        }}
      >
        <svg
          width={CIRCLE_SIZE}
          height={CIRCLE_SIZE}
          style={{ transform: 'rotate(-90deg)' }}
        >
          <circle
            cx={CIRCLE_CENTER}
            cy={CIRCLE_CENTER}
            r={CIRCLE_RADIUS}
            fill="none"
            stroke="var(--gray-4)"
            strokeWidth={CIRCLE_STROKE_WIDTH}
          />
          <circle
            cx={CIRCLE_CENTER}
            cy={CIRCLE_CENTER}
            r={CIRCLE_RADIUS}
            fill="none"
            stroke={MODE_STROKE[mode]}
            strokeWidth={CIRCLE_STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <div
          role="timer"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2.5rem',
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatTime(showElapsed ? totalSeconds - secondsLeft : secondsLeft)}
          <span style={ORIGINAL_TIME_STYLE}>
            {showElapsed ? LABEL_PASSED : LABEL_LEFT} {LABEL_OF}{' '}
            {formatTime(totalSeconds)}
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.4rem',
        }}
      >
        <div style={STAGE_SEQUENCE_STYLE}>
          <div style={{ opacity: FADED_STAGE_OPACITY }}>
            <Badge color={MODE_BADGE_COLOR[otherMode]} size="1" variant="soft">
              {MODE_LABELS[otherMode]}
            </Badge>
          </div>
          <Badge color={MODE_BADGE_COLOR[mode]} size="2" variant="soft">
            {MODE_LABELS[mode]}
          </Badge>
          <div style={{ opacity: FADED_STAGE_OPACITY }}>
            <Badge color={MODE_BADGE_COLOR[otherMode]} size="1" variant="soft">
              {MODE_LABELS[otherMode]}
            </Badge>
          </div>
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--gray-10)' }}>
          {completedCount} {LABEL_COMPLETED_SUFFIX}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <Button
          variant="secondary"
          onClick={toggleTimer}
          style={CURSOR_POINTER}
        >
          {isRunning ? <Pause size={ICON_SIZE} /> : <Play size={ICON_SIZE} />}
          {isRunning ? LABEL_PAUSE : LABEL_START}
        </Button>
        <Button
          variant="secondary"
          onClick={() => sendCommand(CMD_RESET)}
          style={CURSOR_POINTER}
        >
          <RotateCcw size={ICON_SIZE} />
          {LABEL_RESET}
        </Button>
        <Button
          variant="secondary"
          onClick={() => sendCommand(CMD_SKIP)}
          style={CURSOR_POINTER}
        >
          <SkipForward size={ICON_SIZE} />
          {LABEL_SKIP}
        </Button>
        <Button
          variant="secondary"
          aria-label={settings.muted ? LABEL_UNMUTE : LABEL_MUTE}
          aria-pressed={settings.muted}
          onClick={() => updateSettings({ muted: !settings.muted })}
          style={CURSOR_POINTER}
        >
          {settings.muted ? (
            <VolumeOff size={ICON_SIZE} />
          ) : (
            <Volume2 size={ICON_SIZE} />
          )}
        </Button>
        {isAlerting && (
          <Button
            variant="destructive"
            onClick={() => sendCommand(CMD_DISMISS)}
            style={CURSOR_POINTER}
          >
            <BellOff size={ICON_SIZE} />
            {LABEL_DISMISS}
          </Button>
        )}
      </div>

      <Dialog>
        <DialogTrigger asChild>
          <Button
            variant="secondary"
            aria-label={LABEL_SETTINGS}
            style={CURSOR_POINTER}
          >
            <Settings size={ICON_SIZE} />
            {LABEL_SETTINGS}
          </Button>
        </DialogTrigger>
        <DialogContent onOpenAutoFocus={event => event.preventDefault()}>
          <DialogTitle>{LABEL_SETTINGS}</DialogTitle>
          <DialogDescription className="sr-only">
            {LABEL_SETTINGS}
          </DialogDescription>
          <div style={SETTINGS_SECTIONS_STYLE}>
            <section style={SETTINGS_SECTION_STYLE}>
              <Text size="3" weight="medium">
                {LABEL_GROUP_TIMER}
              </Text>
              <SettingsGroup>
                {MINUTE_FIELDS.map(({ key, label }) => (
                  <MinutesSetting
                    key={key}
                    label={label}
                    value={settings[key]}
                    max={MAX_MINUTES}
                    disabled={isRunning}
                    onCommit={value =>
                      updateSettings({
                        [key]: value,
                      } as Partial<PomodoroSettings>)
                    }
                  />
                ))}
                <SettingsRow label={LABEL_AUTO_START}>
                  <Select
                    aria-label={LABEL_AUTO_START}
                    value={settings.autoStart}
                    options={AUTO_START_OPTIONS}
                    displayMapper={AUTO_START_LABELS}
                    onValueChange={autoStart => updateSettings({ autoStart })}
                  />
                </SettingsRow>
              </SettingsGroup>
            </section>
            {musicTracks.length > 0 && (
              <section style={SETTINGS_SECTION_STYLE}>
                <Text size="3" weight="medium">
                  {LABEL_GROUP_MUSIC}
                </Text>
                <SettingsGroup>
                  <SettingsRow label={LABEL_MUSIC}>
                    <Switch
                      aria-label={LABEL_MUSIC}
                      checked={settings.musicEnabled}
                      onCheckedChange={musicEnabled =>
                        updateSettings({ musicEnabled })
                      }
                    />
                  </SettingsRow>
                  <SettingsRow label={LABEL_MUSIC_TRACK}>
                    <Select
                      aria-label={LABEL_MUSIC_TRACK}
                      value={selectedTrack}
                      options={trackOptions}
                      displayMapper={trackLabels}
                      disabled={!settings.musicEnabled}
                      onValueChange={musicTrack =>
                        updateSettings({ musicTrack })
                      }
                    />
                  </SettingsRow>
                  <SettingsRow label={LABEL_MUSIC_VOLUME}>
                    <input
                      aria-label={LABEL_MUSIC_VOLUME}
                      type="range"
                      min={0}
                      max={MAX_MUSIC_VOLUME}
                      value={settings.musicVolume}
                      disabled={!settings.musicEnabled}
                      style={VOLUME_INPUT_STYLE}
                      onChange={e =>
                        updateSettings({
                          musicVolume: Number(e.target.value),
                        })
                      }
                    />
                  </SettingsRow>
                </SettingsGroup>
              </section>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
