import { cn } from '../utils/cn';

export const COLOR_DOT_SIZE = { SM: 'sm', MD: 'md', LG: 'lg' } as const;

export type ColorDotSize = (typeof COLOR_DOT_SIZE)[keyof typeof COLOR_DOT_SIZE];

const COLOR_DOT_SIZE_CLASS: Record<ColorDotSize, string> = {
  sm: 'h-2 w-2',
  md: 'h-2.5 w-2.5',
  lg: 'h-3 w-3',
};

// Inline hex values, not Tailwind classes: consumers outside this package
// don't scan it for class names, and a dot must look the same in every app.
export const COLOR_DOT_COLOR = {
  green: '#22c55e',
  yellow: '#eab308',
  orange: '#f97316',
  red: '#ef4444',
  blue: '#3b82f6',
  gray: '#9ca3af',
} as const;

export type ColorDotNamedColor = keyof typeof COLOR_DOT_COLOR;

type ColorDotProps = {
  /** A named colour, or any CSS colour such as `#a855f7` or `currentColor`. */
  color: ColorDotNamedColor | (string & {});
  size?: ColorDotSize;
  /** Hover text; a dot with a title is exposed to screen readers as an image. */
  title?: string;
  className?: string;
};

export const ColorDot = ({
  color,
  size = COLOR_DOT_SIZE.MD,
  title,
  className,
}: ColorDotProps) => (
  <span
    title={title}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    className={cn(
      'inline-block shrink-0 rounded-full',
      COLOR_DOT_SIZE_CLASS[size],
      className,
    )}
    style={{
      backgroundColor:
        color in COLOR_DOT_COLOR
          ? COLOR_DOT_COLOR[color as ColorDotNamedColor]
          : color,
    }}
  />
);
