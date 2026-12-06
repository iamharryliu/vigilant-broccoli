import { ACTION_CARD_TONE, ActionCard, ActionCardProps } from './ActionCard';

export type DangerCardProps = Omit<ActionCardProps, 'tone'>;

// A destructive-action row: an ActionCard in the danger tone. The action is
// expected to open a confirmation, not to destroy anything on its own.
export const DangerCard = (props: DangerCardProps) => (
  <ActionCard {...props} tone={ACTION_CARD_TONE.DANGER} />
);
