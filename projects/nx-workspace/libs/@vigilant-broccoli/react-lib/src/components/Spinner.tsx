import { Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';

export const SPINNER_SIZE = { SM: 16, MD: 24, LG: 40, XL: 48 } as const;

export type SpinnerSize = (typeof SPINNER_SIZE)[keyof typeof SPINNER_SIZE];

type SpinnerProps = {
  size?: SpinnerSize;
  /** Accessible name announced to screen readers. */
  label?: string;
  /** Fills its container and centers the spinner, for a whole page or panel. */
  centered?: boolean;
  /**
   * Fills the remaining height of a flex-column parent and places the spinner
   * a third of the way down, leaving space above it.
   */
  fill?: boolean;
  className?: string;
};

export const Spinner = ({
  size = SPINNER_SIZE.MD,
  label = 'Loading',
  centered = false,
  fill = false,
  className,
}: SpinnerProps) => {
  const icon = (
    <Loader2 size={size} className="animate-spin" aria-hidden="true" />
  );

  if (fill) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'relative min-h-0 flex-1 text-muted-foreground',
          className,
        )}
      >
        {/* animate-spin overwrites `transform`, so centering lives on this wrapper. */}
        <div className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2">
          {icon}
        </div>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex items-center justify-center text-muted-foreground',
        centered && 'flex min-h-[50vh] w-full',
        className,
      )}
    >
      {icon}
      <span className="sr-only">{label}</span>
    </div>
  );
};
