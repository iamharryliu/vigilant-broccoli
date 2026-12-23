'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ButtonList,
  Card,
  CardContainer,
  Text,
} from '@vigilant-broccoli/react-lib';
import { useGeolocation } from '@vigilant-broccoli/react-utility';
import { useTranslation } from '../i18n';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import { useAuthHeader, useJsonAuthHeaders } from '../hooks/use-auth-headers';
import { TASK_LIST } from '../../lib/task-lists';
import {
  RecurringTask,
  TASKS_API,
  isOpenTask,
  toOneOffTaskBody,
  withList,
} from './tasks.utils';
import {
  detectHemisphere,
  getInSeasonItems,
  getProduceEmoji,
  getSeasonStatus,
  SEASON_STATUS,
  SEASON_STATUS_EMOJI,
  SEASON_STATUS_LABEL_KEY,
  SEASONAL_PRODUCE,
  shiftMonth,
} from '../../lib/in-season';

const MONTH_STEP = { PREVIOUS: -1, NEXT: 1 } as const;

const formatMonthName = (month: number) =>
  new Intl.DateTimeFormat(undefined, { month: 'long' }).format(
    new Date(2000, month - 1, 1),
  );

type Now = { month: number; timeZone: string };

type Props = {
  onGroceryAdded?: () => void;
  // Below md, drop the card chrome and title so only the contents show.
  plainOnMobile?: boolean;
};

export function InSeasonCard({ onGroceryAdded, plainOnMobile }: Props) {
  const { t } = useTranslation();
  const { lat } = useGeolocation();
  // Read after mount: the server's clock and zone would mismatch hydration.
  const session = useAuth();
  const { selectedHomeId: homeId } = useHome();
  const token = session?.access_token ?? '';
  const authHeader = useAuthHeader();
  const jsonHeaders = useJsonAuthHeaders();
  const [groceryNames, setGroceryNames] = useState<Set<string>>(new Set());
  const [browsedMonth, setBrowsedMonth] = useState<number | null>(null);
  const [now, setNow] = useState<Now | null>(null);

  const fetchGroceryNames = useCallback(async () => {
    if (!homeId || !token) return;
    const headers = await authHeader();
    const [tasks, completions] = await Promise.all(
      [TASKS_API.RECURRING, TASKS_API.COMPLETIONS].map(async url => {
        const data = await (
          await fetch(withList(url, homeId, TASK_LIST.GROCERY), { headers })
        ).json();
        return Array.isArray(data) ? data : [];
      }),
    );
    const completedTaskIds = new Set<string>(
      completions.map(({ taskId }) => taskId),
    );
    setGroceryNames(
      new Set(
        (tasks as RecurringTask[])
          .filter(task => isOpenTask(task, completedTaskIds))
          .map(({ title }) => title.toLowerCase()),
      ),
    );
  }, [homeId, token, authHeader]);

  useEffect(() => {
    fetchGroceryNames();
  }, [fetchGroceryNames]);

  useEffect(() => {
    setNow({
      month: new Date().getMonth() + 1,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  }, []);

  const onList = (name: string) => groceryNames.has(name.toLowerCase());

  const addToGrocery = async (name: string) => {
    if (!homeId || onList(name)) return;
    setGroceryNames(prev => new Set(prev).add(name.toLowerCase()));
    const res = await fetch(TASKS_API.RECURRING, {
      method: 'POST',
      headers: await jsonHeaders(),
      body: JSON.stringify(toOneOffTaskBody(homeId, TASK_LIST.GROCERY, name)),
    });
    const created = await res.json();
    if (!created?.id) {
      setGroceryNames(prev => {
        const next = new Set(prev);
        next.delete(name.toLowerCase());
        return next;
      });
      return;
    }
    onGroceryAdded?.();
  };

  if (!now) return null;

  const month = browsedMonth ?? now.month;
  const isBrowsing = month !== now.month;
  const stepMonth = (step: number) => setBrowsedMonth(shiftMonth(month, step));

  const hemisphere = detectHemisphere({
    latitude: lat,
    timeZone: now.timeZone,
  });
  const groups = [
    {
      label: t('IN_SEASON.FRUITS'),
      items: getInSeasonItems(SEASONAL_PRODUCE.fruits, hemisphere, month),
    },
    {
      label: t('IN_SEASON.VEGETABLES'),
      items: getInSeasonItems(SEASONAL_PRODUCE.vegetables, hemisphere, month),
    },
  ];

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => stepMonth(MONTH_STEP.PREVIOUS)}
          aria-label={t('IN_SEASON.PREVIOUS_MONTH')}
          title={t('IN_SEASON.PREVIOUS_MONTH')}
          className="rounded-full text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <span aria-live="polite">
            <Text size="2" weight="bold">
              {formatMonthName(month)}
            </Text>
          </span>
          {isBrowsing && (
            <button
              type="button"
              onClick={() => setBrowsedMonth(null)}
              className="text-xs text-blue-600 hover:underline dark:text-blue-400"
            >
              {t('IN_SEASON.CURRENT_MONTH')}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => stepMonth(MONTH_STEP.NEXT)}
          aria-label={t('IN_SEASON.NEXT_MONTH')}
          title={t('IN_SEASON.NEXT_MONTH')}
          className="rounded-full text-muted-foreground hover:text-foreground"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      {groups.map(({ label, items }) => (
        <Card key={label} className="space-y-2 p-3">
          <Text size="2" weight="bold">
            {label}
          </Text>
          {items.length ? (
            <ButtonList
              buttons={items.map(item => {
                const { name } = item;
                const status = getSeasonStatus(item, hemisphere, month);
                const produceEmoji = getProduceEmoji(name);
                const statusEmoji =
                  status === SEASON_STATUS.LAST_CHANCE
                    ? SEASON_STATUS_EMOJI[status]
                    : null;
                const actionLabel = t(
                  onList(name)
                    ? 'IN_SEASON.ON_LIST_LABEL'
                    : 'IN_SEASON.ADD_LABEL',
                  { name },
                );
                const fullLabel =
                  status === SEASON_STATUS.REGULAR
                    ? actionLabel
                    : `${actionLabel} (${t(SEASON_STATUS_LABEL_KEY[status])})`;
                return {
                  label: `${onList(name) ? '✓ ' : ''}${
                    produceEmoji ? `${produceEmoji} ${name}` : name
                  }${statusEmoji ? ` ${statusEmoji}` : ''}`,
                  variant: onList(name) ? 'default' : 'secondary',
                  size: 'sm',
                  disabled: !homeId || onList(name),
                  // Not the promise: a returned one would show the button's loading spinner.
                  onClick: () => {
                    addToGrocery(name);
                  },
                  buttonProps: { 'aria-label': fullLabel, title: fullLabel },
                };
              })}
            />
          ) : (
            <Text size="1" color="gray">
              {t('IN_SEASON.NONE')}
            </Text>
          )}
        </Card>
      ))}
      <Card className="p-3">
        <Text size="1" color="gray">
          {SEASON_STATUS_EMOJI[SEASON_STATUS.LAST_CHANCE]}{' '}
          {t(SEASON_STATUS_LABEL_KEY[SEASON_STATUS.LAST_CHANCE])}
        </Text>
      </Card>
    </>
  );

  const card = (
    <CardContainer title={t('IN_SEASON.TITLE')}>{body}</CardContainer>
  );

  if (!plainOnMobile) {
    return card;
  }

  return (
    <>
      <div className="space-y-4 md:hidden">{body}</div>
      <div className="hidden md:block">{card}</div>
    </>
  );
}
