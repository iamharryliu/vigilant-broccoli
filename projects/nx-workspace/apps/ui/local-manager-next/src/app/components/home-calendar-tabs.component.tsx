'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  CalendarDays,
  Calendars,
  GraduationCap,
  Link2,
  Newspaper,
  StickyNote,
} from 'lucide-react';
import {
  NEWSPAPER_LAYOUT,
  TabbedView,
  type TabbedViewTab,
} from '@vigilant-broccoli/react-lib-higher-level';
import { Button } from '@vigilant-broccoli/react-lib';
import { QuickLinksPanel } from '@vigilant-broccoli/react-lib-quick-links';
import { PersonalCalendarComponent } from './personal-calendar.component';
import { EventCalendarsComponent } from './event-calendars.component';
import { NotepadEditorComponent } from './notepad-editor.component';
import { NewspaperComponent } from './newspaper.component';
import { DemoUnavailable } from './demo-unavailable.component';
import { LanguageLearningComponent } from './language-learning.component';
import { IS_DEMO } from '../../../libs/demo/demo-mode';
import { CreateCalendarEventDialogTrigger } from './create-calendar-event-dialog.component';
import { toEmbedRoute } from '@vigilant-broccoli/common-js';
import { isDesktopEmbedEnvironment } from '../utils/embed.utils';
import { handleCopied, handleShellExecute } from '../utils/quick-links.utils';
import { QUICK_LINKS } from '../constants/quick-links';
import { useJournalContactLinks } from '../hooks/useJournalContactLinks';
import { useTranslation } from '../i18n';
import { SIDEBAR_ROUTE } from '../app.const';

// Keep the former calendar page's storage key and values for existing browsers.
const TAB_STORAGE_KEY = 'calendar-page-tab';
const TAB_QUERY_PARAM = 'tab';
const TAB = {
  CALENDAR_VIEW: 'personal',
  EVENT_CALENDARS: 'event-calendars',
  NOTEPAD: 'Notepad',
  QUICK_LINKS: 'Quick Links',
  NEWSPAPER: 'Newspaper',
  LANGUAGE: 'Language',
} as const;
type Tab = (typeof TAB)[keyof typeof TAB];
const isTab = (value: string | null): value is Tab =>
  Object.values(TAB).includes(value as Tab);
const TAB_ICON_SIZE = 18;
const LANGUAGE_DEMO_REASON =
  'Language calls the LLM and text-to-speech services, which the demo does not run.';

const replaceTabQueryParam = (value: Tab) => {
  const url = new URL(window.location.href);
  if (value === TAB.CALENDAR_VIEW) url.searchParams.delete(TAB_QUERY_PARAM);
  else url.searchParams.set(TAB_QUERY_PARAM, value);
  window.history.replaceState(
    null,
    '',
    `${url.pathname}${url.search}${url.hash}`,
  );
};

export const HomeCalendarTabs = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<Tab>(TAB.CALENDAR_VIEW);
  const router = useRouter();
  const phoneLinks = useJournalContactLinks(activeTab === TAB.QUICK_LINKS);

  useEffect(() => {
    const queryTab = new URLSearchParams(window.location.search).get(
      TAB_QUERY_PARAM,
    );
    if (isTab(queryTab)) {
      setActiveTab(queryTab);
      return;
    }
    const storedTab = localStorage.getItem(TAB_STORAGE_KEY);
    if (isTab(storedTab)) {
      setActiveTab(storedTab);
      replaceTabQueryParam(storedTab);
    }
  }, []);

  const handleTabChange = (value: Tab) => {
    setActiveTab(value);
    localStorage.setItem(TAB_STORAGE_KEY, value);
    replaceTabQueryParam(value);
  };

  const tabs: TabbedViewTab<Tab>[] = [
    {
      value: TAB.CALENDAR_VIEW,
      label: t('HOME.CALENDAR_VIEW'),
      icon: <CalendarDays size={TAB_ICON_SIZE} />,
      forceMount: true,
      content: (
        <div className="flex-1 min-h-0 border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
          <PersonalCalendarComponent mode="AGENDA" className="h-full" />
        </div>
      ),
    },
    {
      value: TAB.EVENT_CALENDARS,
      label: t('HOME.EVENT_CALENDARS'),
      icon: <Calendars size={TAB_ICON_SIZE} />,
      content: <EventCalendarsComponent />,
    },
    {
      value: TAB.NOTEPAD,
      label: t('HOME.NOTEPAD'),
      icon: <StickyNote size={TAB_ICON_SIZE} />,
      forceMount: true,
      content: (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <NotepadEditorComponent style={{ height: '100%', minHeight: 0 }} />
        </div>
      ),
    },
    {
      value: TAB.QUICK_LINKS,
      label: t('HOME.QUICK_LINKS'),
      icon: <Link2 size={TAB_ICON_SIZE} />,
      content: (
        <QuickLinksPanel
          links={[...QUICK_LINKS, ...phoneLinks]}
          enableFavorites
          onShellExecute={handleShellExecute}
          onEmbedOpen={link => router.push(toEmbedRoute(link))}
          onInternalOpen={router.push}
          onCopy={handleCopied}
          canEmbed={isDesktopEmbedEnvironment}
        />
      ),
    },
    {
      value: TAB.NEWSPAPER,
      label: t('HOME.NEWSPAPER'),
      icon: <Newspaper size={TAB_ICON_SIZE} />,
      content: (
        <div className="flex h-full min-h-0 flex-col gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1 self-end"
            onClick={() => router.push(SIDEBAR_ROUTE.NEWSPAPER.path)}
          >
            {t('HOME.GO_TO_NEWSPAPER')}
            <ArrowUpRight size={14} />
          </Button>
          <div className="min-h-0 flex-1">
            <NewspaperComponent layout={NEWSPAPER_LAYOUT.SUBSCRIBED} />
          </div>
        </div>
      ),
    },
    {
      value: TAB.LANGUAGE,
      label: t('HOME.LANGUAGE'),
      icon: <GraduationCap size={TAB_ICON_SIZE} />,
      content: (
        <div className="flex min-h-0 flex-1 flex-col">
          {IS_DEMO ? (
            <DemoUnavailable
              title={t('HOME.LANGUAGE')}
              reason={LANGUAGE_DEMO_REASON}
            />
          ) : (
            <LanguageLearningComponent />
          )}
        </div>
      ),
    },
  ];

  return (
    <TabbedView
      tabs={tabs}
      value={activeTab}
      onValueChange={handleTabChange}
      actions={
        <CreateCalendarEventDialogTrigger
          showButton={activeTab === TAB.CALENDAR_VIEW}
        />
      }
    />
  );
};
