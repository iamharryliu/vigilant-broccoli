import { useState } from 'react';
import type { PreviewDeploymentsResult } from '@vigilant-broccoli/github-workspace-js';
import { VB_APP_URL } from '@vigilant-broccoli/infrastructure';
import {
  CHAT_STATUS,
  ChatPanel,
  type ChatPayload,
  NewspaperList,
  PreviewDeployments,
  WeatherEmbedCard,
} from '@vigilant-broccoli/react-lib-higher-level';
import {
  SECTION,
  SUBSCRIPTION_ID,
  type NewspaperResponse,
} from '@vigilant-broccoli/newspaper';

const HOUR_MS = 60 * 60 * 1000;

export const ChatPanelDemo = () => {
  const [messages, setMessages] = useState<ChatPayload[]>([
    { text: 'Welcome to the room.', sender: 'host', ts: Date.now() - HOUR_MS },
  ]);
  return (
    <div className="flex h-96 max-w-xl flex-col">
      <ChatPanel
        status={CHAT_STATUS.OPEN}
        messages={messages}
        sender="you"
        onSend={async payload => setMessages(prev => [...prev, payload])}
      />
    </div>
  );
};

const PREVIEW_RESULT: PreviewDeploymentsResult = {
  ok: true,
  openPullCount: 1,
  fetchedAt: new Date().toISOString(),
  pullRequests: [
    {
      number: 101,
      title: 'Add a sample feature',
      url: 'https://github.com/example/repo/pull/101',
      author: 'octocat',
      headRef: 'feat/sample-feature',
      apps: [
        {
          app: 'bookmarks-react',
          aliasUrl: 'https://example.com/preview',
          buildUrl: 'https://example.com/build',
          commit: 'abc1234',
          deployedAt: new Date().toISOString(),
        },
      ],
    },
  ],
};

export const PreviewDeploymentsDemo = () => (
  <PreviewDeployments loadPreviewDeployments={async () => PREVIEW_RESULT} />
);

const NEWSPAPER: NewspaperResponse = {
  items: [
    {
      title: 'Sample advisory for a package this repo depends on',
      source: 'Example Advisories',
      section: SECTION.SECURITY,
      reason: 'critical advisory',
      link: 'https://example.com/advisory',
      published: Date.now() - HOUR_MS,
      stackMatch: 'example-package',
      subscriptions: [SUBSCRIPTION_ID.OUR_STACK],
    },
    {
      title: 'Sample zero-day in software outside the stack',
      source: 'Example News',
      section: SECTION.SECURITY,
      reason: 'zero-day',
      link: 'https://example.com/news',
      published: Date.now() - 3 * HOUR_MS,
      subscriptions: [],
    },
  ],
  failedSources: [],
  checkedSources: 3,
  fetchedAt: Date.now(),
};

export const NewspaperListDemo = () => (
  <div className="h-80">
    <NewspaperList data={NEWSPAPER} loading={false} error={null} />
  </div>
);

export const WeatherEmbedCardDemo = () => (
  <div className="max-w-xl">
    <WeatherEmbedCard weatherUrl={VB_APP_URL.WEATHER.URL} />
  </div>
);
