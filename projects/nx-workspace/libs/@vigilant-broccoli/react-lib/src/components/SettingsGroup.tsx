import { ReactNode } from 'react';
import { cn } from '../utils/cn';
import { Text } from './Text';

export interface SettingsGroupProps {
  children: ReactNode;
  className?: string;
}

// A bordered list of SettingsRow items, one divider between rows.
export const SettingsGroup = ({ children, className }: SettingsGroupProps) => (
  <div
    className={cn(
      'divide-y divide-border rounded-lg border border-border',
      className,
    )}
  >
    {children}
  </div>
);

export interface SettingsRowProps {
  /** Anchor id, e.g. a section link target. */
  id?: string;
  label: ReactNode;
  /** Small text beside the label, e.g. a "Saving…" status. */
  hint?: ReactNode;
  /** Helper text under the label; the row grows to fit it. */
  description?: ReactNode;
  /** The value or control on the right. */
  children: ReactNode;
  className?: string;
}

// The minimum height keeps text-only rows the same as a row holding a taller
// input; a description makes the row taller instead of clipping.
export const SettingsRow = ({
  id,
  label,
  hint,
  description,
  children,
  className,
}: SettingsRowProps) => (
  <div
    id={id}
    className={cn(
      'flex min-h-14 items-center justify-between gap-4 px-4 py-2',
      className,
    )}
  >
    <div
      className={cn(
        'flex flex-col',
        description ? 'min-w-0 flex-1' : 'shrink-0',
      )}
    >
      <div className="flex items-center gap-2">
        <Text size="2" color="gray">
          {label}
        </Text>
        {hint && (
          <Text size="1" color="gray">
            {hint}
          </Text>
        )}
      </div>
      {description && (
        <Text size="1" color="gray">
          {description}
        </Text>
      )}
    </div>
    <div
      className={cn(
        'flex items-center gap-2',
        description ? 'shrink-0' : 'min-w-0',
      )}
    >
      {children}
    </div>
  </div>
);
