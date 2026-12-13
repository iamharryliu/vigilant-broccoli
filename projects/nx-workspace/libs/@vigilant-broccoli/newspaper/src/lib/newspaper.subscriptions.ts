import { NewspaperItem, ScreenedItem } from './newspaper.screen';
import { Section } from './newspaper.sources';

// What the reader follows: matching items lead the paper (the first column),
// the rest fall to "everything else".
export type NewspaperSubscription = {
  id: string;
  label: string;
  // Omit to cover every section.
  sections?: Section[];
  // Omit to take every item in those sections.
  filter?: (item: ScreenedItem) => boolean;
};

export const SUBSCRIPTION_ID = {
  OUR_STACK: 'our-stack',
} as const;

export const DEFAULT_SUBSCRIPTIONS: NewspaperSubscription[] = [
  {
    id: SUBSCRIPTION_ID.OUR_STACK,
    label: 'Our stack',
    filter: item => Boolean(item.stackMatch),
  },
];

export const applySubscriptions = (
  items: ScreenedItem[],
  subscriptions: NewspaperSubscription[],
): NewspaperItem[] =>
  items.map(item => ({
    ...item,
    subscriptions: subscriptions
      .filter(
        ({ sections, filter }) =>
          (!sections || sections.includes(item.section)) &&
          (filter?.(item) ?? true),
      )
      .map(({ id }) => id),
  }));
