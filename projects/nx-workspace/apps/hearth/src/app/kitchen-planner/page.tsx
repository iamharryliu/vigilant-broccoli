'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Leaf, ListTodo, LucideIcon } from 'lucide-react';
import {
  cn,
  IconTabList,
  Tabs,
  TabsContent,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';
import { InSeasonCard } from '../components/InSeasonCard';
import { KitchenNotes } from '../kitchen-notes/KitchenNotes';
import {
  KitchenListSelector,
  KitchenListsCard,
  useKitchenLists,
} from './KitchenListsCard';
import { useMobileReady } from '../../lib/use-mobile-view';
import { KitchenPlannerMobileView } from './KitchenPlannerMobileView';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import {
  PAGE_BODY_HEIGHT_CLASS,
  PAGE_PADDING_CLASS,
} from '../../lib/page-layout';
import {
  DESKTOP_KITCHEN_PLANNER_TABS,
  GROCERY_LIST,
  KITCHEN_PLANNER_COMPACT_QUERY,
  KITCHEN_PLANNER_TAB_PARAM,
  MOBILE_IN_SEASON_TAB,
  MOBILE_TASKS_TAB,
  TASK_LISTS,
} from '../../lib/kitchen-planner-tabs';

const TABS = DESKTOP_KITCHEN_PLANNER_TABS;
const TAB_ICONS: Record<string, LucideIcon> = {
  [MOBILE_TASKS_TAB]: ListTodo,
  [MOBILE_IN_SEASON_TAB]: Leaf,
};
// Fills the remaining height so each tab scrolls inside its own body.
const CONTENT_CLASS = 'mt-3 min-h-0 flex-1 flex-col data-[state=active]:flex';
const TAB_STORAGE_KEY = 'kitchen-planner:active-tab';
const LIST_STORAGE_KEY = 'kitchen-planner:active-list';

function KitchenPlannerContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const tabParam = useSearchParams().get(KITCHEN_PLANNER_TAB_PARAM);
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const kitchenLists = useKitchenLists(
    LIST_STORAGE_KEY,
    TASK_LISTS,
    GROCERY_LIST,
  );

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

  return (
    <div className={cn('w-full', PAGE_PADDING_CLASS)}>
      <div className={cn('w-full', PAGE_BODY_HEIGHT_CLASS)}>
        <div className="grid h-full min-h-0 grid-cols-2 items-stretch gap-6">
          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
            className="flex min-h-0 flex-col"
          >
            <div className="flex items-center gap-2">
              <IconTabList
                wrapperClassName="w-auto flex-1"
                tabs={TABS.map(tab => ({
                  value: tab,
                  Icon: TAB_ICONS[tab],
                  label: t(TAB_LABEL_KEYS[tab]),
                }))}
              />
              {activeTab === MOBILE_TASKS_TAB && (
                <KitchenListSelector
                  state={kitchenLists}
                  className="w-56 shrink-0"
                />
              )}
            </div>

            <TabsContent value={MOBILE_TASKS_TAB} className={CONTENT_CLASS}>
              <KitchenListsCard state={kitchenLists} hideSelector fill />
            </TabsContent>

            <TabsContent
              value={MOBILE_IN_SEASON_TAB}
              className={cn(CONTENT_CLASS, 'overflow-y-auto')}
            >
              <InSeasonCard />
            </TabsContent>
          </Tabs>

          <div className="flex h-full min-h-0 flex-col">
            <KitchenNotes />
          </div>
        </div>
      </div>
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
