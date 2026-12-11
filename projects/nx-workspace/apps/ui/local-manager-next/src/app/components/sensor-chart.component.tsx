import { MAX_SAMPLES } from '../hooks/useArduinoSerial';

// Matches the sketch's `delay(100)` between readings.
const SAMPLE_INTERVAL_MS = 100;
const WINDOW_SECONDS = (MAX_SAMPLES * SAMPLE_INTERVAL_MS) / 1000;
const GRID_DIVISIONS = 4;
const GRID_STEPS = Array.from({ length: GRID_DIVISIONS + 1 }, (_, i) => i);
const GRID_INTERIOR_PERCENTS = GRID_STEPS.slice(1, -1).map(
  step => (step / GRID_DIVISIONS) * 100,
);
// -20s … -5s; the right edge is labelled "now".
const TIME_TICK_SECONDS = GRID_STEPS.slice(0, -1).map(
  step => -WINDOW_SECONDS * (1 - step / GRID_DIVISIONS),
);

export const SensorChart = ({
  samples,
  min,
  max,
  yLabel,
  lineClassName,
  formatTick = String,
}: {
  samples: number[];
  min: number;
  max: number;
  yLabel: string;
  /** Tailwind text colour for the line, e.g. `text-yellow-500`. */
  lineClassName: string;
  formatTick?: (value: number) => string;
}) => {
  const points = samples
    .map((value, i) => {
      // Right-aligned so the newest sample sits at "now" while the window is still filling.
      const x = ((MAX_SAMPLES - samples.length + i) / (MAX_SAMPLES - 1)) * 100;
      const clamped = Math.min(max, Math.max(min, value));
      const y = 100 - ((clamped - min) / (max - min)) * 100;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <div className="flex gap-2">
      <div className="flex items-center">
        <span className="-rotate-180 text-xs text-muted-foreground [writing-mode:vertical-rl]">
          {yLabel}
        </span>
      </div>
      <div className="flex flex-col justify-between py-0.5 text-right text-xs tabular-nums text-muted-foreground">
        {[...GRID_STEPS].reverse().map(step => (
          // The empty bottom tick keeps the other labels aligned with the gridlines.
          <span key={step}>
            {step > 0 &&
              formatTick(min + ((max - min) * step) / GRID_DIVISIONS)}
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-40 w-full rounded border"
        >
          {GRID_INTERIOR_PERCENTS.map(percent => (
            <g key={percent} className="text-muted-foreground opacity-40">
              <line
                x1={0}
                x2={100}
                y1={percent}
                y2={percent}
                stroke="currentColor"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={percent}
                x2={percent}
                y1={0}
                y2={100}
                stroke="currentColor"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
          <polyline
            points={points}
            className={lineClassName}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
          {TIME_TICK_SECONDS.map(seconds => (
            <span key={seconds}>{seconds}s</span>
          ))}
          <span>now</span>
        </div>
        <div className="text-center text-xs text-muted-foreground">Time</div>
      </div>
    </div>
  );
};
