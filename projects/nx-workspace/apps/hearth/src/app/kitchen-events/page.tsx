'use client';

import { Suspense, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MessageCircle, X } from 'lucide-react';
import { Button, cn, Text } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import {
  PAGE_BODY_HEIGHT_CLASS,
  PAGE_PADDING_CLASS,
} from '../../lib/page-layout';
import { FoodChatPanel } from '../kitchen-planner/FoodChatPanel';
import { KitchenEventCalendar } from '../kitchen-planner/KitchenEventCalendar';
import { KitchenEvents } from '../kitchen-planner/KitchenEvents';

const FOOD_CHAT_PARAM = 'foodChat';
const FOOD_CHAT_OPEN_VALUE = '1';

function KitchenEventsContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [calendarRefresh, setCalendarRefresh] = useState(0);

  const chatOpen = searchParams.get(FOOD_CHAT_PARAM) === FOOD_CHAT_OPEN_VALUE;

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

  return (
    <div
      className={cn(
        'w-full transition-[padding] duration-300',
        PAGE_PADDING_CLASS,
        chatOpen && 'md:pr-[29rem]',
      )}
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <KitchenEventCalendar
            refreshSignal={calendarRefresh}
            onChanged={bumpCalendar}
          />
        </div>

        <div
          className={cn('flex min-h-0 flex-col gap-3', PAGE_BODY_HEIGHT_CLASS)}
        >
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

      <FoodChatPanel
        open={chatOpen}
        onClose={closeChat}
        onAdded={bumpCalendar}
      />
    </div>
  );
}

export default function KitchenEventsPage() {
  usePageTitle(PAGE_TITLES.KITCHEN_EVENTS);
  return (
    <Suspense fallback={null}>
      <KitchenEventsContent />
    </Suspense>
  );
}
