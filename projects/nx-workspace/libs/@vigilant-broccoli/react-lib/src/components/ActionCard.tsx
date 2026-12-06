import { ReactNode } from 'react';
import { Button } from './Button';
import { Text } from './Text';
import { cn } from '../utils/cn';

export const ACTION_CARD_TONE = {
  NEUTRAL: 'neutral',
  DANGER: 'danger',
} as const;

export type ActionCardTone =
  (typeof ACTION_CARD_TONE)[keyof typeof ACTION_CARD_TONE];

const TONE_STYLES = {
  [ACTION_CARD_TONE.NEUTRAL]: {
    card: 'border-gray-200 dark:border-gray-800',
    button: 'outline',
  },
  [ACTION_CARD_TONE.DANGER]: {
    card: 'border-red-300 dark:border-red-900',
    button: 'destructive',
  },
} as const;

export interface ActionCardProps {
  title: ReactNode;
  description?: ReactNode;
  actionLabel: ReactNode;
  actionIcon?: ReactNode;
  onAction: () => void;
  actionDisabled?: boolean;
  /** `danger` is for destructive actions; the action should open a confirmation. */
  tone?: ActionCardTone;
  className?: string;
  // Rendered inside the card, e.g. the confirmation dialog the action opens.
  children?: ReactNode;
}

// The heading and helper text on the left and an action button on the right.
export const ActionCard = ({
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  actionDisabled,
  tone = ACTION_CARD_TONE.NEUTRAL,
  className,
  children,
}: ActionCardProps) => (
  <div
    className={cn(
      'flex items-center justify-between gap-4 rounded-lg border px-4 py-3',
      TONE_STYLES[tone].card,
      className,
    )}
  >
    <div className="min-w-0">
      <Text size="2" weight="medium" as="p">
        {title}
      </Text>
      {description && (
        <Text size="1" color="gray">
          {description}
        </Text>
      )}
    </div>
    <Button
      variant={TONE_STYLES[tone].button}
      className="shrink-0"
      disabled={actionDisabled}
      onClick={onAction}
    >
      {actionIcon}
      {actionLabel}
    </Button>
    {children}
  </div>
);
