'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  Calendar,
  ChefHat,
  ClipboardList,
  MessageCircle,
  X,
} from 'lucide-react';
import {
  Button,
  cn,
  IconTabList,
  Tabs,
  TabsContent,
  Text,
} from '@vigilant-broccoli/react-lib';
import type { IconTab } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { InSeasonCard } from '../components/InSeasonCard';
import { KitchenNotes } from '../kitchen-notes/KitchenNotes';
import { KitchenListsCard, useStoredKitchenList } from './KitchenListsCard';
import { KitchenEvents } from './KitchenEvents';
import { KitchenEventCalendar } from './KitchenEventCalendar';
import { FoodChatPanel } from './FoodChatPanel';
import { RecipeList } from './RecipeList';
import { useMobileReady } from '../../lib/use-mobile-view';
import { KitchenPlannerMobileView } from './KitchenPlannerMobileView';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import {
  PAGE_BODY_HEIGHT_CLASS,
  PAGE_PADDING_CLASS,
} from '../../lib/page-layout';
import {
  CALENDAR_TAB,
  DESKTOP_KITCHEN_PLANNER_TABS,
  GROCERY_LIST,
  KITCHEN_LISTS,
  KITCHEN_PLANNER_COMPACT_QUERY,
  KITCHEN_PLANNER_TAB_PARAM,
  PLANNER_TAB,
  RECIPES_TAB,
} from '../../lib/kitchen-planner-tabs';

// Fills the remaining page height so each tab scrolls inside its own body.
const CONTENT_CLASS = 'mt-3 min-h-0 flex-1 flex-col data-[state=active]:flex';
const TABS = DESKTOP_KITCHEN_PLANNER_TABS;
const TAB_STORAGE_KEY = 'kitchen-planner:active-tab';
const LIST_STORAGE_KEY = 'kitchen-planner:active-list';
const FOOD_CHAT_PARAM = 'foodChat';
const FOOD_CHAT_OPEN_VALUE = '1';

function KitchenPlannerContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get(KITCHEN_PLANNER_TAB_PARAM);
  const [activeTab, setActiveTab] = useState(() =>
    tabParam && TABS.includes(tabParam) ? tabParam : PLANNER_TAB,
  );
  const [groceryRefresh, setGroceryRefresh] = useState(0);
  const [calendarRefresh, setCalendarRefresh] = useState(0);
  const [activeList, selectList] = useStoredKitchenList(
    LIST_STORAGE_KEY,
    KITCHEN_LISTS,
  );

  const chatOpen = searchParams.get(FOOD_CHAT_PARAM) === FOOD_CHAT_OPEN_VALUE;

  const bumpGrocery = () => setGroceryRefresh(n => n + 1);
  const bumpCalendar = () => setCalendarRefresh(n => n + 1);

  const openChat = () => {
    const params = new URLSearchParams(searchParams);
    params.set(FOOD_CHAT_PARAM, FOOD_CHAT_OPEN_VALUE);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const closeChat = () => {
    const params = new URLSearchParams(searchParams);
    params.delete(FOOD_CHAT_PARAM);
    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  };

  const toggleChat = () => (chatOpen ? closeChat() : openChat());

  // A `?tab=` link (sidebar search) wins over the remembered tab, including
  // when the search navigates while this page is already mounted.
  useEffect(() => {
    if (tabParam && TABS.includes(tabParam)) {
      setActiveTab(tabParam);
      return;
    }
    const stored = localStorage.getItem(TAB_STORAGE_KEY);
    if (stored && TABS.includes(stored)) setActiveTab(stored);
  }, [tabParam]);

  // Drop the link's param so searching for the same tab again is a URL
  // change and re-applies it.
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    localStorage.setItem(TAB_STORAGE_KEY, value);
    if (tabParam) router.replace(pathname);
  };

  const tabs: IconTab[] = [
    {
      value: PLANNER_TAB,
      Icon: ClipboardList,
      label: t('KITCHEN_PLANNER.TABS.PLANNER'),
    },
    {
      value: RECIPES_TAB,
      Icon: ChefHat,
      label: t('KITCHEN_PLANNER.TABS.RECIPES'),
    },
    {
      value: CALENDAR_TAB,
      Icon: Calendar,
      label: t('KITCHEN_PLANNER.TABS.CALENDAR'),
    },
  ];

  return (
    <div
      className={cn(
        'w-full transition-[padding] duration-300',
        PAGE_PADDING_CLASS,
        chatOpen && 'md:pr-[29rem]',
      )}
    >
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className={cn('flex min-h-0 w-full flex-col', PAGE_BODY_HEIGHT_CLASS)}
      >
        <IconTabList tabs={tabs} />

        <TabsContent value={PLANNER_TAB} className={CONTENT_CLASS}>
          <div className="grid h-full min-h-0 grid-cols-3 items-stretch gap-6">
            <div className="flex min-h-0 flex-col gap-6">
              <div className="flex min-h-0 flex-1 flex-col">
                <KitchenListsCard
                  lists={KITCHEN_LISTS}
                  activeList={activeList}
                  onListChange={selectList}
                  refreshSignal={groceryRefresh}
                  onCalendarEventAdded={bumpCalendar}
                  fill
                />
              </div>
              {activeList === GROCERY_LIST && (
                <div className="max-h-[40%] shrink-0 overflow-y-auto">
                  <InSeasonCard onGroceryAdded={bumpGrocery} />
                </div>
              )}
            </div>

            <div className="flex h-full min-h-0 flex-col">
              <KitchenNotes />
            </div>

            <div className="flex min-h-0 flex-col gap-3">
              <div className="flex shrink-0 items-center justify-between">
                <Text size="5" weight="bold">
                  {t('KITCHEN_PLANNER.TABS.CALENDAR')}
                </Text>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t('KITCHEN_PLANNER.COLUMNS.FOOD_CHAT')}
                  onClick={toggleChat}
                >
                  {chatOpen ? <X size={18} /> : <MessageCircle size={18} />}
                </Button>
              </div>

              <KitchenEvents
                refreshSignal={calendarRefresh}
                className="min-h-0 flex-1 overflow-y-auto"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value={RECIPES_TAB} className={CONTENT_CLASS}>
          <div className="min-h-0 flex-1">
            <RecipeList
              onGroceryAdded={bumpGrocery}
              onCalendarEventAdded={bumpCalendar}
            />
          </div>
        </TabsContent>

        <TabsContent
          value={CALENDAR_TAB}
          className={cn(CONTENT_CLASS, 'overflow-y-auto')}
        >
          <KitchenEventCalendar
            refreshSignal={calendarRefresh}
            onChanged={bumpCalendar}
          />
        </TabsContent>
      </Tabs>

      <FoodChatPanel
        open={chatOpen}
        onClose={closeChat}
        onAdded={() => {
          bumpGrocery();
          bumpCalendar();
        }}
      />
    </div>
  );
}

export default function KitchenPlannerPage() {
  usePageTitle(PAGE_TITLES.KITCHEN_PLANNER);
  const { ready, isMobile } = useMobileReady(KITCHEN_PLANNER_COMPACT_QUERY);
  if (!ready) return null;
  if (isMobile) {
    return (
      <Suspense fallback={null}>
        <KitchenPlannerMobileView />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={null}>
      <KitchenPlannerContent />
    </Suspense>
  );
}
