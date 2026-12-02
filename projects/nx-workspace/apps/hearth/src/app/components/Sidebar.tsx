'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Sidebar as SharedSidebar,
  SidebarCTA,
} from '@vigilant-broccoli/sidebar';
import { NAV_LINKS, NavLink } from '../app.consts';
import { useTranslation } from '../i18n';
import { TAB_LABEL_KEYS } from '../i18n/tab-labels';
import { useIsMobile } from '../../lib/use-is-mobile';
import { ROUTES } from '../../lib/routes';
import { MOBILE_ACTIVITY_PLANNER_TABS } from '../../lib/activity-planner-tabs';
import {
  DESKTOP_KITCHEN_PLANNER_TABS,
  KITCHEN_PLANNER_COMPACT_QUERY,
  MOBILE_KITCHEN_PLANNER_LINKS,
} from '../../lib/kitchen-planner-tabs';
import { HOME_SETTINGS_TABS } from '../../lib/home-settings-tabs';
import { DESKTOP_HOME_TABS, MOBILE_HOME_TABS } from '../../lib/home-tabs';

type Translate = ReturnType<typeof useTranslation>['t'];

// Labels not listed here (the dev-only links) stay in English.
const NAV_LABEL_KEYS: Record<string, Parameters<Translate>[0]> = {
  Home: 'NAV.HOME',
  'Where Is': 'NAV.WHERE_IS',
  'Receipt Tracker': 'NAV.RECEIPT_TRACKER',
  'Kitchen Planner': 'NAV.KITCHEN_PLANNER',
  'Activity Planner': 'NAV.ACTIVITY_PLANNER',
  'Find Members': 'NAV.FIND_MEMBERS',
  'Home Settings': 'NAV.HOME_SETTINGS',
};

export const SIDEBAR_POSITION = 'peer fixed top-0 left-0 bottom-0 z-30';

const matchesHref = (href: string, pathname: string): boolean =>
  href === ROUTES.HOME ? pathname === ROUTES.HOME : pathname.startsWith(href);

const isLinkActive = (link: NavLink, pathname: string): boolean =>
  (link.href ? matchesHref(link.href, pathname) : false) ||
  (link.children?.some(child => isLinkActive(child, pathname)) ?? false);

const toSidebarCTA = (
  link: NavLink,
  pathname: string,
  t: Translate,
): SidebarCTA => ({
  label: NAV_LABEL_KEYS[link.label]
    ? t(NAV_LABEL_KEYS[link.label])
    : link.label,
  href: link.href,
  icon: link.icon,
  isActive: isLinkActive(link, pathname),
  children: link.children?.map(child => toSidebarCTA(child, pathname, t)),
});

type SidebarProps = {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export default function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isMobile = useIsMobile();
  const isKitchenPlannerCompact = useIsMobile(KITCHEN_PLANNER_COMPACT_QUERY);
  const { t } = useTranslation();

  const items: SidebarCTA[] = NAV_LINKS.map(link =>
    toSidebarCTA(link, pathname, t),
  );

  // Mobile folds the calendar in as a Home tab, so the set differs by device.
  const searchEntries = useMemo(
    () => [
      ...(isMobile ? MOBILE_HOME_TABS : DESKTOP_HOME_TABS).map(tab => ({
        label: t(TAB_LABEL_KEYS[tab]),
        href: ROUTES.HOME_TAB(tab),
        description: t('NAV.HOME'),
      })),
      ...(isKitchenPlannerCompact
        ? MOBILE_KITCHEN_PLANNER_LINKS
        : DESKTOP_KITCHEN_PLANNER_TABS
      ).map(id => ({
        label: t(TAB_LABEL_KEYS[id]),
        href: ROUTES.KITCHEN_PLANNER_TAB(id),
        description: t('NAV.KITCHEN_PLANNER'),
      })),
      ...(isMobile ? MOBILE_ACTIVITY_PLANNER_TABS : []).map(id => ({
        label: t(TAB_LABEL_KEYS[id]),
        href: ROUTES.ACTIVITY_PLANNER_TAB(id),
        description: t('NAV.ACTIVITY_PLANNER'),
      })),
      ...HOME_SETTINGS_TABS.map(({ id }) => ({
        label: t(TAB_LABEL_KEYS[id]),
        href: ROUTES.HOME_SETTINGS_TAB(id),
        description: t('NAV.HOME_SETTINGS'),
      })),
    ],
    [isMobile, isKitchenPlannerCompact, t],
  );

  return (
    <SharedSidebar
      items={items}
      LinkComponent={Link}
      searchable
      searchEntries={searchEntries}
      onNavigate={router.push}
      className={SIDEBAR_POSITION}
      mobileOpen={mobileOpen}
      onMobileClose={onMobileClose}
    />
  );
}
