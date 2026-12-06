'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Calendar,
  Hammer,
  Leaf,
  ListTodo,
  LucideIcon,
  MessageCircle,
  PenLine,
} from 'lucide-react';
import { cn, Tabs, TabsContent } from '@vigilant-broccoli/react-lib';
import { MobileTab, MobileTabList } from '../components/MobileTabList';
import { InSeasonCard } from '../components/InSeasonCard';
import { KitchenNotes } from '../kitchen-notes/KitchenNotes';
import { KitchenListSelector, KitchenListsCard } from './KitchenListsCard';
import { GROCERY_STORAGE_KEY_PREFIX } from '../grocery/grocery-sections.consts';
import { useGrocerySortMode } from '../grocery/use-grocery-sort-mode';
import { FoodChat } from './FoodChat';
import { KitchenEventCalendar } from './KitchenEventCalendar';
import { KitchenProjectsList } from '../kitchen-projects/KitchenProjectsList';
import {
  KITCHEN_PLANNER_TAB_PARAM,
  MOBILE_ASSISTANT_TAB,
  MOBILE_CALENDAR_TAB,
  GROCERY_LIST,
  MOBILE_IN_SEASON_TAB,
  TASK_LISTS,
  MOBILE_KITCHEN_PLANNER_TABS,
  MOBILE_TASKS_TAB,
  MOBILE_PROJECTS_TAB,
  MOBILE_WHITEBOARD_TAB,
} from '../../lib/kitchen-planner-tabs';
import {
  PAGE_BODY_HEIGHT_CLASS,
  PAGE_PADDING_CLASS,
} from '../../lib/page-layout';

const TAB_ICONS: Record<string, LucideIcon> = {
  [MOBILE_TASKS_TAB]: ListTodo,
  [MOBILE_IN_SEASON_TAB]: Leaf,
  [MOBILE_WHITEBOARD_TAB]: PenLine,
  [MOBILE_PROJECTS_TAB]: Hammer,
  [MOBILE_CALENDAR_TAB]: Calendar,
  [MOBILE_ASSISTANT_TAB]: MessageCircle,
};
const TAB_TRIGGERS: MobileTab[] = MOBILE_KITCHEN_PLANNER_TABS.map(id => ({
  value: id,
  Icon: TAB_ICONS[id],
}));
const TABS = MOBILE_KITCHEN_PLANNER_TABS;
// Fills the remaining page height so each tab scrolls inside its own body.
const CONTENT_CLASS = 'mt-3 min-h-0 flex-1 flex-col data-[state=active]:flex';
const TAB_STORAGE_KEY = 'kitchen-planner:mobile-active-tab';
const LIST_STORAGE_KEY = 'kitchen-planner:mobile-active-list';
const LISTS = TASK_LISTS;

export function KitchenPlannerMobileView() {
  const [activeTab, setActiveTab] = useState(MOBILE_TASKS_TAB);
  const [activeList, setActiveList] = useState(GROCERY_LIST);
  const [sortMode, setSortMode] = useGrocerySortMode(
    GROCERY_STORAGE_KEY_PREFIX,
  );
  const [calendarRefresh, setCalendarRefresh] = useState(0);
  const bumpCalendar = () => setCalendarRefresh(n => n + 1);

  const router = useRouter();
  const pathname = usePathname();
  const tabParam = useSearchParams().get(KITCHEN_PLANNER_TAB_PARAM);

  // A `?tab=` link (sidebar search) wins over the remembered tab, including
  // when the search navigates while this page is already mounted.
  useEffect(() => {
    // Search links the Tasks tab as one of its lists.
    if (tabParam && LISTS.includes(tabParam)) {
      setActiveTab(MOBILE_TASKS_TAB);
      setActiveList(tabParam);
      return;
    }
    if (tabParam && TABS.includes(tabParam)) {
      setActiveTab(tabParam);
      return;
    }
    const stored = localStorage.getItem(TAB_STORAGE_KEY);
    if (stored && TABS.includes(stored)) setActiveTab(stored);
    const storedList = localStorage.getItem(LIST_STORAGE_KEY);
    if (storedList && LISTS.includes(storedList)) setActiveList(storedList);
  }, [tabParam]);

  const handleListChange = ({ id }: { id: string }) => {
    // Store the matching constant, not the option's field, so only a known
    // list id ever reaches localStorage.
    const list = LISTS.find(known => known === id);
    if (!list) return;
    setActiveList(list);
    localStorage.setItem(LIST_STORAGE_KEY, list);
    if (tabParam) router.replace(pathname);
  };

  // Drop the link's param so searching for the same tab again is a URL
  // change and re-applies it.
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    localStorage.setItem(TAB_STORAGE_KEY, value);
    if (tabParam) router.replace(pathname);
  };

  const listsState = {
    lists: LISTS,
    activeList,
    selectList: (id: string) => handleListChange({ id }),
    sortMode,
    setSortMode,
  };

  return (
    <div className={cn('mx-auto w-full max-w-2xl', PAGE_PADDING_CLASS)}>
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className={cn('flex min-h-0 flex-col', PAGE_BODY_HEIGHT_CLASS)}
      >
        <MobileTabList
          tabs={TAB_TRIGGERS}
          trailing={
            activeTab === MOBILE_TASKS_TAB && (
              <KitchenListSelector
                state={listsState}
                className="w-40 shrink-0"
              />
            )
          }
        />

        <TabsContent value={MOBILE_TASKS_TAB} className={CONTENT_CLASS}>
          <KitchenListsCard
            hideSelector
            state={listsState}
            onCalendarEventAdded={bumpCalendar}
            fill
          />
        </TabsContent>

        <TabsContent
          value={MOBILE_IN_SEASON_TAB}
          className={cn(CONTENT_CLASS, 'overflow-y-auto')}
        >
          <InSeasonCard plainOnMobile />
        </TabsContent>

        <TabsContent value={MOBILE_WHITEBOARD_TAB} className={CONTENT_CLASS}>
          <KitchenNotes />
        </TabsContent>

        <TabsContent
          value={MOBILE_PROJECTS_TAB}
          className={cn(CONTENT_CLASS, 'overflow-y-auto')}
        >
          <KitchenProjectsList />
        </TabsContent>

        <TabsContent
          value={MOBILE_CALENDAR_TAB}
          className={cn(CONTENT_CLASS, 'overflow-y-auto')}
        >
          <KitchenEventCalendar
            refreshSignal={calendarRefresh}
            onChanged={bumpCalendar}
          />
        </TabsContent>

        <TabsContent value={MOBILE_ASSISTANT_TAB} className={CONTENT_CLASS}>
          <FoodChat onAdded={bumpCalendar} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
