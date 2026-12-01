'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CardContainer,
  Text,
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
  Dialog,
  DialogContent,
  DialogTitle,
  IconTabList,
  SortSelect,
  Tabs,
  TabsContent,
  cn,
} from '@vigilant-broccoli/react-lib';
import { useAuth } from './providers/auth-provider';
import { useTranslation } from './i18n';
import { TAB_LABEL_KEYS } from './i18n/tab-labels';
import { useHome } from './providers/home-provider';
import { CalendarEvent } from '../lib/types';
import { CalendarView } from './calendar/components/CalendarView';
import {
  CalendarEventForm,
  CalendarEventFormData,
} from './calendar/components/CalendarEventForm';
import { WhiteboardEditor } from './whiteboard/components/WhiteboardEditor';
import {
  Calendar as CalendarIcon,
  ListTodo,
  LucideIcon,
  PenLine,
  ShoppingCart,
} from 'lucide-react';
import { TaskList } from './components/TaskList';
import { GroceryList, GROCERY_STORAGE_KEY_PREFIX } from './grocery/GroceryList';
import {
  GROCERY_SORT_MODE_LABELS,
  GROCERY_SORT_MODE_OPTIONS,
} from './grocery/grocery-sections.consts';
import { useGrocerySortMode } from './grocery/use-grocery-sort-mode';
import { PAGE_TITLES, usePageTitle } from '../lib/page-title';
import { PAGE_BODY_HEIGHT_CLASS, PAGE_PADDING_CLASS } from '../lib/page-layout';
import { useMobileReady } from '../lib/use-mobile-view';
import { ROUTES } from '../lib/routes';
import {
  CALENDAR_TAB,
  DESKTOP_HOME_TABS,
  GROCERY_TAB,
  HOME_TAB_PARAM,
  MOBILE_HOME_TABS,
  TASKS_TAB,
  WHITEBOARD_TAB,
} from '../lib/home-tabs';
import { useAuthHeader, useJsonAuthHeaders } from './hooks/use-auth-headers';

type ModalState =
  | { type: 'create'; start: string; end: string; allDay: boolean }
  | { type: 'edit'; event: CalendarEvent }
  | null;

const EVENTS_ENDPOINT = '/api/calendar/events';

const TAB_ICONS: Record<string, LucideIcon> = {
  [WHITEBOARD_TAB]: PenLine,
  [TASKS_TAB]: ListTodo,
  [GROCERY_TAB]: ShoppingCart,
  [CALENDAR_TAB]: CalendarIcon,
};
// Separate keys so a mobile-only Calendar choice never lands on desktop.
const TAB_STORAGE_KEY = 'home:active-tab';
const MOBILE_TAB_STORAGE_KEY = 'home:mobile-active-tab';

function HomeDashboard({ isMobile }: { isMobile: boolean }) {
  usePageTitle(PAGE_TITLES.HOME);
  const { t } = useTranslation();
  const session = useAuth();
  const { selectedHomeId: homeId } = useHome();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [modal, setModal] = useState<ModalState>(null);
  const [range, setRange] = useState<{ start: string; end: string } | null>(
    null,
  );

  const [grocerySortMode, setGrocerySortMode] = useGrocerySortMode(
    GROCERY_STORAGE_KEY_PREFIX,
  );

  const tabs = isMobile ? MOBILE_HOME_TABS : DESKTOP_HOME_TABS;
  const tabStorageKey = isMobile ? MOBILE_TAB_STORAGE_KEY : TAB_STORAGE_KEY;
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const router = useRouter();
  const tabParam = useSearchParams().get(HOME_TAB_PARAM);

  const handleTabChange = useCallback(
    (value: string) => {
      setActiveTab(value);
      localStorage.setItem(tabStorageKey, value);
    },
    [tabStorageKey],
  );

  // A `?tab=` link (sidebar search) wins over the remembered tab, and also
  // applies when the search navigates while this page is already mounted.
  useEffect(() => {
    const stored = localStorage.getItem(tabStorageKey);
    if (stored && tabs.includes(stored)) setActiveTab(stored);
    if (tabParam && tabs.includes(tabParam)) handleTabChange(tabParam);
  }, [tabs, tabStorageKey, tabParam, handleTabChange]);

  const token = session?.access_token ?? '';
  const authHeader = useAuthHeader();
  const jsonHeaders = useJsonAuthHeaders();

  const fetchEvents = useCallback(async () => {
    if (!token || !range) return;
    const params = new URLSearchParams({
      start: range.start,
      end: range.end,
    });
    const res = await fetch(`${EVENTS_ENDPOINT}?${params}`, {
      headers: await authHeader(),
    });
    const data = await res.json();
    setEvents(Array.isArray(data) ? data : []);
  }, [token, range, authHeader]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleCreate = async (data: CalendarEventFormData) => {
    await fetch(EVENTS_ENDPOINT, {
      method: 'POST',
      headers: await jsonHeaders(),
      body: JSON.stringify(data),
    });
    setModal(null);
    fetchEvents();
  };

  const handleEdit = async (data: CalendarEventFormData) => {
    if (modal?.type !== 'edit') return;
    await fetch(EVENTS_ENDPOINT, {
      method: 'PATCH',
      headers: await jsonHeaders(),
      body: JSON.stringify({ id: modal.event.id, ...data }),
    });
    setModal(null);
    fetchEvents();
  };

  const handleDelete = async () => {
    if (modal?.type !== 'edit') return;
    await fetch(EVENTS_ENDPOINT, {
      method: 'DELETE',
      headers: await jsonHeaders(),
      body: JSON.stringify({ id: modal.event.id }),
    });
    setModal(null);
    fetchEvents();
  };

  const handleEventDrop = async (
    evId: string,
    start: string,
    end: string,
    allDay: boolean,
  ) => {
    await fetch(EVENTS_ENDPOINT, {
      method: 'PATCH',
      headers: await jsonHeaders(),
      body: JSON.stringify({ id: evId, start, end, allDay }),
    });
    fetchEvents();
  };

  const calendar = (
    <CalendarView
      events={events}
      onSelectSlot={(start, end, allDay) =>
        setModal({ type: 'create', start, end, allDay })
      }
      onEventClick={event => setModal({ type: 'edit', event })}
      onEventDrop={handleEventDrop}
      onRangeChange={(start, end) => setRange({ start, end })}
    />
  );

  return (
    <div className={PAGE_PADDING_CLASS}>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Tabs
          value={activeTab}
          onValueChange={value => {
            handleTabChange(value);
            // Drop the link's param so searching for the same tab again is a
            // URL change and re-applies it.
            if (tabParam) router.replace(ROUTES.HOME);
          }}
          className={cn('flex min-h-0 flex-col', PAGE_BODY_HEIGHT_CLASS)}
        >
          <IconTabList
            tabs={tabs.map(tab => ({
              value: tab,
              Icon: TAB_ICONS[tab],
              label: t(TAB_LABEL_KEYS[tab]),
            }))}
          />

          <TabsContent
            value={WHITEBOARD_TAB}
            className="mt-3 min-h-0 flex-1 flex-col data-[state=active]:flex"
          >
            {homeId && session?.user.id && (
              <WhiteboardEditor
                homeId={homeId}
                token={token}
                userId={session.user.id}
                username={session.user.email ?? session.user.id}
              />
            )}
          </TabsContent>

          <TabsContent
            value={TASKS_TAB}
            className="mt-3 min-h-0 flex-1 flex-col data-[state=active]:flex"
          >
            <CardContainer fill>
              <TaskList />
            </CardContainer>
          </TabsContent>

          <TabsContent
            value={GROCERY_TAB}
            className="mt-3 min-h-0 flex-1 flex-col data-[state=active]:flex"
          >
            <CardContainer
              fill
              headerAction={
                <SortSelect
                  value={grocerySortMode}
                  onValueChange={setGrocerySortMode}
                  options={GROCERY_SORT_MODE_OPTIONS}
                  labels={GROCERY_SORT_MODE_LABELS}
                />
              }
            >
              <GroceryList sortMode={grocerySortMode} fill />
            </CardContainer>
          </TabsContent>

          {isMobile && (
            <TabsContent
              value={CALENDAR_TAB}
              className="mt-3 min-h-0 flex-1 overflow-y-auto"
            >
              {calendar}
            </TabsContent>
          )}
        </Tabs>

        {!isMobile && <div>{calendar}</div>}
      </div>

      <Dialog
        open={modal !== null}
        onOpenChange={open => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          showCloseButton={false}
          className={cn(
            'block w-[calc(100%-2rem)] max-w-[600px] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto',
            FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
          )}
          style={{ maxWidth: 480 }}
        >
          <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
            {modal?.type === 'edit'
              ? t('CALENDAR_EVENT.EDIT_TITLE')
              : t('CALENDAR_EVENT.NEW_TITLE')}
          </DialogTitle>

          {modal?.type === 'create' && (
            <CalendarEventForm
              initialData={{
                start: modal.start,
                end: modal.end,
                allDay: modal.allDay,
              }}
              onSubmit={handleCreate}
              onCancel={() => setModal(null)}
            />
          )}

          {modal?.type === 'edit' && (
            <>
              {modal.event.createdByEmail && (
                <Text size="1" color="gray">
                  {t('CALENDAR_EVENT.CREATED_BY', {
                    email: modal.event.createdByEmail,
                  })}
                </Text>
              )}
              <CalendarEventForm
                initialData={{
                  title: modal.event.title,
                  description: modal.event.description ?? '',
                  start: modal.event.start,
                  end: modal.event.end,
                  allDay: modal.event.allDay,
                  color: modal.event.color ?? '',
                }}
                onSubmit={handleEdit}
                onDelete={handleDelete}
                onCancel={() => setModal(null)}
                isEdit
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function HomePage() {
  const { ready, isMobile } = useMobileReady();
  if (!ready) return null;
  return (
    <Suspense>
      <HomeDashboard isMobile={isMobile} />
    </Suspense>
  );
}
