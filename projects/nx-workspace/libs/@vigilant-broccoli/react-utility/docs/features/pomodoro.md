# Pomodoro

- `PomodoroEngine` owns the timer and must be mounted once; `PomodoroUtilityContent` renders it and talks to it through window events, so the content can mount anywhere (dialogs, pages, the component sandbox).
- Consumed by `pomodoro-react` (pomodoro.vigilant-broccoli.app) and the `react-sandbox` utility group.

## Modes

- Focus and break alternate, each with configurable minutes (1-180).
- Duration edits are disabled while running and apply immediately to a session that has not been started or paused part-way.
- A session ending beeps until dismissed, then dismissing starts the next session. Skip and Reset are silent.
- The Timer settings group's Auto-start (Off, Breaks, Focus sessions, Breaks and focus) makes the chosen kind of next session start on its own with a single beep instead of the repeating alert; a stage that is not selected keeps the dismiss-to-start flow. Persisted in `vb-pomodoro-settings`.
- While running, the browser tab title shows the countdown and stage (e.g. "24:13 · Focus Time"); pausing, resetting or unmounting restores the host page's title.

## Mute

- The speaker button beside the timer controls mutes every sound: the end-of-session beeps (including the auto-start beep) and the background music. The alert still shows and needs dismissing. Persisted as `muted` in `vb-pomodoro-settings`; unmuting resumes music if a focus session is running.

## Countdown display

- Under the countdown a caption shows the stage's full length (e.g. "left of 25:00"). Clicking the circle (or Enter/Space when focused) flips the large number to the time passed ("passed of 25:00") and back. The choice persists as `showElapsed` in `vb-pomodoro-settings`.

## Stage sequence

- The badge row shows the other stage faded on either side of the current stage (e.g. break, focus, break).

## Settings dialog

- The gear Settings button opens a single-page dialog of settings groups (see [Background music](#background-music) for the Music group); the main view shows the timer, stage sequence and controls.

## Persistence

- Settings (minutes) persist under `vb-pomodoro-settings`; leftover long-break fields are ignored on load.
- Timer state (mode, remaining time, running or paused, completed count) persists under `vb-pomodoro-timer` with an absolute end timestamp while running, so a reload resumes with the correct remaining time. A stored long-break mode falls back to focus. A session that ended while the page was closed is finished silently on load: the counter advances and the next session waits paused.

## Notifications

- The first Start click requests browser notification permission when it is still undecided; a notification is sent at stage end when granted. Nothing happens when denied or unsupported.

## Background music

- `PomodoroEngine` takes an optional `musicTracks` list of `{ id, label, src }` (pass a stable array); without it no music controls render.
- Music plays only while a focus session is running. Pause, break, skip, reset and the end-of-session alert pause it, keeping the position.
- The settings dialog groups its fields under Timer (focus and break minutes) and, when tracks are supplied, Music (a Focus music switch, a Music track select and a volume slider, default 30); all persist in `vb-pomodoro-settings`.
- The track select defaults to All tracks, which play in order from a random start and wrap; a single track repeats. A stored track id that is no longer supplied falls back to All tracks.
- A timer resumed by a reload cannot start audio until a user gesture, so playback begins on the next click or keypress.
