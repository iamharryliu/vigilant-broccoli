import { Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '../utils/cn';

export interface ZoomControlLabels {
  zoomIn: string;
  zoomOut: string;
  reset: string;
}

const BUTTON_CLASS =
  'flex h-9 w-9 items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';
const ICON_CLASS = 'h-4 w-4 shrink-0';

// Presentational +/−/reset stack; the consumer owns the zoom state. The
// default position is the bottom-right corner of a `relative` parent.
export function ZoomControls({
  labels,
  onZoomIn,
  onZoomOut,
  onReset,
  zoomInDisabled,
  zoomOutDisabled,
  className,
}: {
  labels: ZoomControlLabels;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  zoomInDisabled?: boolean;
  zoomOutDisabled?: boolean;
  className?: string;
}) {
  const buttons = [
    {
      label: labels.zoomIn,
      Icon: ZoomIn,
      onClick: onZoomIn,
      disabled: zoomInDisabled,
    },
    {
      label: labels.zoomOut,
      Icon: ZoomOut,
      onClick: onZoomOut,
      disabled: zoomOutDisabled,
    },
    { label: labels.reset, Icon: Maximize, onClick: onReset, disabled: false },
  ];
  return (
    <div
      className={cn(
        'absolute bottom-2 right-2 flex flex-col overflow-hidden rounded-md border border-border bg-card shadow-sm',
        className,
      )}
    >
      {buttons.map(({ label, Icon, onClick, disabled }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          title={label}
          disabled={disabled}
          className={BUTTON_CLASS}
          onClick={onClick}
        >
          <Icon className={ICON_CLASS} />
        </button>
      ))}
    </div>
  );
}
