import {
  Badge,
  Card,
  SPINNER_SIZE,
  Spinner,
  Text,
} from '@vigilant-broccoli/react-lib';
import { NewspaperItem, NewspaperResponse } from '@vigilant-broccoli/newspaper';

const LOADING_LABEL = 'Loading newspaper';

// SPLIT: two scroll columns, the reader's subscriptions then everything else.
// SUBSCRIBED: just the subscriptions column, for compact panels.
export const NEWSPAPER_LAYOUT = {
  SPLIT: 'split',
  SUBSCRIBED: 'subscribed',
} as const;

export type NewspaperLayout =
  (typeof NEWSPAPER_LAYOUT)[keyof typeof NEWSPAPER_LAYOUT];

interface NewspaperListProps {
  data: NewspaperResponse | null;
  loading: boolean;
  error: string | null;
  layout?: NewspaperLayout;
}

const NewspaperRow = ({ item }: { item: NewspaperItem }) => (
  <div className="flex flex-col gap-1 p-3">
    <a
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium hover:underline"
    >
      {item.title}
    </a>
    <div className="flex flex-wrap items-center gap-2">
      <Badge color="red" size="1">
        {item.reason}
      </Badge>
      {item.stackMatch && (
        <Badge color="blue" size="1">
          {item.stackMatch}
        </Badge>
      )}
      <Text size="1" color="gray">
        {item.source} · {new Date(item.published).toLocaleDateString()}
      </Text>
    </div>
  </div>
);

const NewspaperColumn = ({
  items,
  emptyText,
}: {
  items: NewspaperItem[];
  emptyText: string;
}) => (
  <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
    {items.length === 0 ? (
      <Text size="2" color="gray">
        {emptyText}
      </Text>
    ) : (
      <Card className="divide-y divide-border">
        {items.map(item => (
          <NewspaperRow key={item.link} item={item} />
        ))}
      </Card>
    )}
  </div>
);

const NewspaperItems = ({
  items,
  layout,
}: {
  items: NewspaperItem[];
  layout: NewspaperLayout;
}) => {
  const subscribedColumn = (
    <NewspaperColumn
      items={items.filter(item => item.subscriptions.length > 0)}
      emptyText="Nothing new from your subscriptions."
    />
  );
  if (layout === NEWSPAPER_LAYOUT.SUBSCRIBED) return subscribedColumn;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 gap-4">
      {subscribedColumn}
      <NewspaperColumn
        items={items.filter(item => item.subscriptions.length === 0)}
        emptyText="Nothing else to report."
      />
    </div>
  );
};

export const NewspaperList = ({
  data,
  loading,
  error,
  layout = NEWSPAPER_LAYOUT.SPLIT,
}: NewspaperListProps) => (
  <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
    {loading && <Spinner fill size={SPINNER_SIZE.XL} label={LOADING_LABEL} />}
    {error && <Text color="red">{error}</Text>}
    {data && <NewspaperItems items={data.items} layout={layout} />}
    {data && data.failedSources.length > 0 && (
      <Text size="1" color="orange">
        {data.failedSources.length} of {data.checkedSources} sources failed:{' '}
        {data.failedSources.join(', ')}
      </Text>
    )}
  </div>
);
