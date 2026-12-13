'use client';

import { useCallback, useEffect, useState } from 'react';
import { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Calendar, ListChecks, LucideIcon, PenLine } from 'lucide-react';
import {
  Button,
  CardContainer,
  Tabs,
  TabsContent,
  Text,
  cn,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import { CalendarEvent, LeisureActivity } from '../../lib/types';
import { LeisureList } from '../leisure/components/LeisureList';
import { LeisureActivityFormData } from '../leisure/components/LeisureActivityForm';
import { CalendarEventFormData } from '../calendar/components/CalendarEventForm';
import { MobileTab, MobileTabList } from '../components/MobileTabList';
import {
  ACTIVITIES_TAB,
  ACTIVITY_PLANNER_TAB_PARAM,
  EVENTS_TAB,
  MOBILE_ACTIVITY_PLANNER_TABS,
  WHITEBOARD_TAB,
} from '../../lib/activity-planner-tabs';
import { useMobileReady } from '../../lib/use-mobile-view';
import { ActivityNotes } from './ActivityNotes';
import { ActivityEvents } from './ActivityEvents';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import {
  PAGE_BODY_HEIGHT_CLASS,
  PAGE_PADDING_CLASS,
} from '../../lib/page-layout';
import { useAuthHeader, useJsonAuthHeaders } from '../hooks/use-auth-headers';

const LEISURE_ENDPOINT = '/api/leisure';
const CALENDAR_EVENTS_ENDPOINT = '/api/calendar/events';

const TAB_ICONS: Record<string, LucideIcon> = {
  [ACTIVITIES_TAB]: ListChecks,
  [WHITEBOARD_TAB]: PenLine,
  [EVENTS_TAB]: Calendar,
};
const TABS: MobileTab[] = MOBILE_ACTIVITY_PLANNER_TABS.map(id => ({
  value: id,
  Icon: TAB_ICONS[id],
}));
const TAB_STORAGE_KEY = 'activity-planner:mobile-active-tab';
// Fills the remaining page height so each tab scrolls inside its own body.
const CONTENT_CLASS =
  'mt-3 min-h-0 flex-1 flex-col overflow-y-auto data-[state=active]:flex';

function ActivityPlannerContent({ isMobile }: { isMobile: boolean }) {
  const { t } = useTranslation();
  const session = useAuth();
  const { selectedHomeId: homeId } = useHome();
  const [activities, setActivities] = useState<LeisureActivity[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [addSignal, setAddSignal] = useState(0);
  const [eventsRefresh, setEventsRefresh] = useState(0);
  const [activeTab, setActiveTab] = useState(ACTIVITIES_TAB);

  const token = session?.access_token ?? '';
  const authHeader = useAuthHeader();
  const jsonHeaders = useJsonAuthHeaders();

  const fetchActivities = useCallback(async () => {
    if (!homeId || !token) return;
    const res = await fetch(`${LEISURE_ENDPOINT}?homeId=${homeId}`, {
      headers: await authHeader(),
    });
    const data = await res.json();
    setActivities(Array.isArray(data) ? data : []);
  }, [homeId, token, authHeader]);

  const fetchCalendarEvents = useCallback(async () => {
    if (!homeId || !token) return;
    const res = await fetch(`${CALENDAR_EVENTS_ENDPOINT}?homeId=${homeId}`, {
      headers: await authHeader(),
    });
    const data = await res.json();
    setCalendarEvents(Array.isArray(data) ? data : []);
  }, [homeId, token, authHeader]);

  useEffect(() => {
    fetchActivities();
    fetchCalendarEvents();
  }, [fetchActivities, fetchCalendarEvents]);

  const router = useRouter();
  const pathname = usePathname();
  const tabParam = useSearchParams().get(ACTIVITY_PLANNER_TAB_PARAM);

  // A `?tab=` link (sidebar search) wins over the remembered tab, including
  // when the search navigates while this page is already mounted.
  useEffect(() => {
    const isTab = (id: string | null) => TABS.some(tab => tab.value === id);
    if (isTab(tabParam)) {
      setActiveTab(tabParam as string);
      return;
    }
    const stored = localStorage.getItem(TAB_STORAGE_KEY);
    if (isTab(stored)) setActiveTab(stored as string);
  }, [tabParam]);

  // Drop the link's param so searching for the same tab again is a URL
  // change and re-applies it.
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    localStorage.setItem(TAB_STORAGE_KEY, value);
    if (tabParam) router.replace(pathname);
  };

  const handleAdd = async (data: LeisureActivityFormData) => {
    await fetch(LEISURE_ENDPOINT, {
      method: 'POST',
      headers: await jsonHeaders(),
      body: JSON.stringify({ ...data, homeId }),
    });
    fetchActivities();
  };

  const handleEdit = async (id: string, data: LeisureActivityFormData) => {
    await fetch(LEISURE_ENDPOINT, {
      method: 'PATCH',
      headers: await jsonHeaders(),
      body: JSON.stringify({ id, ...data }),
    });
    fetchActivities();
  };

  const handleDelete = async (id: string) => {
    await fetch(LEISURE_ENDPOINT, {
      method: 'DELETE',
      headers: await jsonHeaders(),
      body: JSON.stringify({ id }),
    });
    fetchActivities();
  };

  const handleReorder = async (orderedActivities: LeisureActivity[]) => {
    setActivities(orderedActivities);
    await fetch(LEISURE_ENDPOINT, {
      method: 'PATCH',
      headers: await jsonHeaders(),
      body: JSON.stringify({
        order: orderedActivities.map((activity, position) => ({
          id: activity.id,
          position,
        })),
      }),
    });
  };

  const handleAddToCalendar = async (
    activityId: string,
    data: CalendarEventFormData,
  ) => {
    await fetch(CALENDAR_EVENTS_ENDPOINT, {
      method: 'POST',
      headers: await jsonHeaders(),
      body: JSON.stringify({ ...data, homeId, leisureActivityId: activityId }),
    });
    fetchCalendarEvents();
    setEventsRefresh(n => n + 1);
  };

  const activityList = (
    <CardContainer
      title={t('ACTIVITY_PLANNER.COLUMNS.ACTIVITY_LIST')}
      headerAction={
        <Button
          onClick={() => setAddSignal(n => n + 1)}
          className="cursor-pointer"
        >
          {t('ACTIVITY_PLANNER.ADD')}
        </Button>
      }
    >
      <LeisureList
        hideTitle
        hideDragHint
        addSignal={addSignal}
        activities={activities}
        calendarEvents={calendarEvents}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onReorder={handleReorder}
        onAddToCalendar={handleAddToCalendar}
      />
    </CardContainer>
  );

  if (isMobile) {
    return (
      <div className={cn('mx-auto w-full max-w-2xl', PAGE_PADDING_CLASS)}>
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className={cn('flex min-h-0 flex-col', PAGE_BODY_HEIGHT_CLASS)}
        >
          <MobileTabList tabs={TABS} />

          <TabsContent value={ACTIVITIES_TAB} className={CONTENT_CLASS}>
            {activityList}
          </TabsContent>

          <TabsContent value={WHITEBOARD_TAB} className={CONTENT_CLASS}>
            <ActivityNotes />
          </TabsContent>

          <TabsContent value={EVENTS_TAB} className={CONTENT_CLASS}>
            <ActivityEvents refreshSignal={eventsRefresh} />
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex w-full flex-col lg:h-[var(--page-h)]',
        PAGE_PADDING_CLASS,
      )}
    >
      <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
        <div className="flex min-h-0 flex-col lg:overflow-y-auto">
          {activityList}
        </div>

        <div
          className={cn(
            'flex min-h-0 flex-col lg:h-full',
            PAGE_BODY_HEIGHT_CLASS,
          )}
        >
          <ActivityNotes />
        </div>

        <div className="flex min-h-0 flex-col gap-3">
          <Text size="5" weight="bold">
            {t('ACTIVITY_PLANNER.COLUMNS.ACTIVITY_EVENTS')}
          </Text>
          <ActivityEvents
            refreshSignal={eventsRefresh}
            className="min-h-0 flex-1 overflow-y-auto"
          />
        </div>
      </div>
    </div>
  );
}

export default function ActivityPlannerPage() {
  usePageTitle(PAGE_TITLES.ACTIVITY_PLANNER);
  const { ready, isMobile } = useMobileReady();
  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <ActivityPlannerContent isMobile={isMobile} />
    </Suspense>
  );
}
