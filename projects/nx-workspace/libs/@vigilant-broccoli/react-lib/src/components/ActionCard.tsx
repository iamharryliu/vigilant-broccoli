import { ReactNode } from 'react';
import { Button } from './Button';
import { Text } from './Text';
import { cn } from '../utils/cn';

export interface ActionCardProps {
  title: ReactNode;
  description?: ReactNode;
  actionLabel: ReactNode;
  actionIcon?: ReactNode;
  onAction: () => void;
  actionDisabled?: boolean;
  className?: string;
  children?: ReactNode;
}

// The neutral counterpart of DangerCard: the heading and helper text on the
// left and an outline button on the right, for actions that destroy nothing.
export const ActionCard = ({
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  actionDisabled,
  className,
  children,
}: ActionCardProps) => (
  <div
    className={cn(
      'flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3 dark:border-gray-800',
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
      variant="outline"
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
