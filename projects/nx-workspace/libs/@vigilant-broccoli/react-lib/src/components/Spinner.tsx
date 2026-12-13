import { Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';

export const SPINNER_SIZE = { SM: 16, MD: 24, LG: 40 } as const;

export type SpinnerSize = (typeof SPINNER_SIZE)[keyof typeof SPINNER_SIZE];

type SpinnerProps = {
  size?: SpinnerSize;
  /** Accessible name announced to screen readers. */
  label?: string;
  /** Fills its container and centers the spinner, for a whole page or panel. */
  centered?: boolean;
  className?: string;
};

export const Spinner = ({
  size = SPINNER_SIZE.MD,
  label = 'Loading',
  centered = false,
  className,
}: SpinnerProps) => (
  <div
    role="status"
    aria-live="polite"
    className={cn(
      'inline-flex items-center justify-center text-muted-foreground',
      centered && 'flex min-h-[50vh] w-full',
      className,
    )}
  >
    <Loader2 size={size} className="animate-spin" aria-hidden="true" />
    <span className="sr-only">{label}</span>
  </div>
);
