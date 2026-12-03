import * as React from 'react';
import { cn } from '../utils/cn';
import { Search, X } from 'lucide-react';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export const InputGroup = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={cn('relative flex items-center', className)}>{children}</div>
);

export const InputGroupInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'> & {
    hasStartAddon?: boolean;
    hasEndAddon?: boolean;
  }
>(({ className, hasStartAddon, hasEndAddon, ...props }, ref) => (
  <Input
    ref={ref}
    className={cn(
      'w-full',
      hasStartAddon && 'pl-8',
      hasEndAddon && 'pr-8',
      className,
    )}
    {...props}
  />
));
InputGroupInput.displayName = 'InputGroupInput';

export const InputGroupAddon = ({
  align = 'inline-start',
  children,
  className,
}: {
  align?: 'inline-start' | 'inline-end';
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      'pointer-events-none absolute flex items-center text-muted-foreground',
      align === 'inline-start' ? 'left-2.5' : 'right-2.5',
      className,
    )}
  >
    {children}
  </div>
);

export const InputGroupText = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => <span className={cn('text-sm', className)}>{children}</span>;

export const CLEAR_INPUT_LABEL = 'Clear search';

export const SEARCH_INPUT_SIZE = {
  COMPACT: 'compact',
  DEFAULT: 'default',
} as const;
export type SearchInputSize =
  (typeof SEARCH_INPUT_SIZE)[keyof typeof SEARCH_INPUT_SIZE];

const SEARCH_INPUT_SIZE_CLASS: Record<SearchInputSize, string> = {
  [SEARCH_INPUT_SIZE.COMPACT]: 'h-7 text-xs',
  [SEARCH_INPUT_SIZE.DEFAULT]: '',
};
const SEARCH_ICON_SIZE: Record<SearchInputSize, number> = {
  [SEARCH_INPUT_SIZE.COMPACT]: 14,
  [SEARCH_INPUT_SIZE.DEFAULT]: 16,
};

type AddonInputProps = React.ComponentProps<'input'> & {
  onClear?: () => void;
  startAddon?: React.ReactNode;
  clearLabel?: string;
  clearIconSize?: number;
  // Layout classes (width, flex) belong on the wrapper so the clear button
  // stays pinned to the input's right edge.
  containerClassName?: string;
};

const AddonInput = React.forwardRef<HTMLInputElement, AddonInputProps>(
  (
    {
      onClear,
      startAddon,
      clearLabel = CLEAR_INPUT_LABEL,
      clearIconSize = 16,
      containerClassName,
      value,
      className,
      ...props
    },
    ref,
  ) => {
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);
    const isClearable = Boolean(onClear);
    const hasValue = String(value ?? '').length > 0;

    return (
      <InputGroup className={containerClassName}>
        {startAddon && (
          <InputGroupAddon align="inline-start">{startAddon}</InputGroupAddon>
        )}
        <InputGroupInput
          ref={inputRef}
          value={value}
          hasStartAddon={Boolean(startAddon)}
          hasEndAddon={isClearable}
          // Hides the browser's own clear button on type="search" so it never
          // doubles up with ours.
          className={cn(
            isClearable && '[&::-webkit-search-cancel-button]:appearance-none',
            className,
          )}
          {...props}
        />
        {onClear && hasValue && (
          <button
            type="button"
            aria-label={clearLabel}
            title={clearLabel}
            onClick={() => {
              onClear();
              inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <X size={clearIconSize} aria-hidden="true" />
          </button>
        )}
      </InputGroup>
    );
  },
);
AddonInput.displayName = 'AddonInput';

export const ClearableInput = React.forwardRef<
  HTMLInputElement,
  Omit<AddonInputProps, 'onClear' | 'clearIconSize'> & { onClear: () => void }
>((props, ref) => <AddonInput ref={ref} {...props} />);
ClearableInput.displayName = 'ClearableInput';

// The shared search field: a leading search icon, plus a clear button when
// `onClear` is given. Compact by default for toolbars; pass
// `inputSize={SEARCH_INPUT_SIZE.DEFAULT}` for a full-height field.
export const SearchInput = React.forwardRef<
  HTMLInputElement,
  Omit<AddonInputProps, 'startAddon' | 'clearIconSize'> & {
    inputSize?: SearchInputSize;
  }
>(({ className, inputSize = SEARCH_INPUT_SIZE.COMPACT, ...props }, ref) => (
  <AddonInput
    ref={ref}
    startAddon={
      <Search size={SEARCH_ICON_SIZE[inputSize]} aria-hidden="true" />
    }
    clearIconSize={SEARCH_ICON_SIZE[inputSize]}
    className={cn(SEARCH_INPUT_SIZE_CLASS[inputSize], className)}
    {...props}
  />
));
SearchInput.displayName = 'SearchInput';
