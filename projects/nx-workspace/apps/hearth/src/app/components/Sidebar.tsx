'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { MessageSquareWarning, User } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import {
  SEARCH_PATH_SEPARATOR,
  Sidebar as SharedSidebar,
  SidebarCTA,
} from '@vigilant-broccoli/sidebar';
import { useOpenFeedback } from '@vigilant-broccoli/react-lib';
import { ADMIN_LINK, IS_DEV, NAV_LINKS, NavLink } from '../app.consts';
import { useIsAppAdmin } from '../hooks/use-is-app-admin';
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
import { USER_SETTINGS_SECTION } from '../../lib/user-settings-sections';
import { WHERE_IS_TABS } from '../../lib/where-is-tabs';
import { useWhereIsSearchEntries } from '../hooks/use-where-is-search-entries';
import { DESKTOP_HOME_TABS, MOBILE_HOME_TABS } from '../../lib/home-tabs';

type Translate = ReturnType<typeof useTranslation>['t'];

// Labels not listed here (the dev-only links) stay in English.
const NAV_LABEL_KEYS: Record<string, Parameters<Translate>[0]> = {
  Home: 'NAV.HOME',
  'Storage Manager': 'NAV.WHERE_IS',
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

const translateNavLabel = (label: string, t: Translate): string =>
  NAV_LABEL_KEYS[label] ? t(NAV_LABEL_KEYS[label]) : label;

type NavIcon = NonNullable<NavLink['icon']>;

// Children without an icon inherit their parent's; the deepest match wins.
const findActiveIcon = (
  links: NavLink[],
  pathname: string,
  inherited?: NavIcon,
): NavIcon | undefined => {
  for (const link of links) {
    const icon = link.icon ?? inherited;
    const match = findActiveIcon(link.children ?? [], pathname, icon);
    if (match) return match;
    if (link.href && matchesHref(link.href, pathname)) return icon;
  }
};

export const getActivePageIcon = (pathname: string): NavIcon | undefined =>
  pathname.startsWith(ROUTES.USER_SETTINGS)
    ? User
    : findActiveIcon([...NAV_LINKS, ADMIN_LINK], pathname);

const toSidebarCTA = (
  link: NavLink,
  pathname: string,
  t: Translate,
): SidebarCTA => ({
  label: translateNavLabel(link.label, t),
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
  const whereIsEntries = useWhereIsSearchEntries();

  const isAppAdmin = useIsAppAdmin();
  const openFeedback = useOpenFeedback();

  // An onClick row closes the mobile drawer before the dialog opens.
  const items: SidebarCTA[] = [
    ...(isAppAdmin ? [...NAV_LINKS, ADMIN_LINK] : NAV_LINKS).map(link =>
      toSidebarCTA(link, pathname, t),
    ),
    ...(openFeedback
      ? [
          {
            label: t('NAV.SEND_FEEDBACK'),
            icon: MessageSquareWarning,
            onClick: openFeedback,
          },
        ]
      : []),
  ];

  // Mobile folds the whiteboard in as a Home tab, so the set differs by device.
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
      ...(IS_DEV && isMobile ? MOBILE_ACTIVITY_PLANNER_TABS : []).map(id => ({
        label: t(TAB_LABEL_KEYS[id]),
        href: ROUTES.ACTIVITY_PLANNER_TAB(id),
        description: t('NAV.ACTIVITY_PLANNER'),
      })),
      ...WHERE_IS_TABS.map(id => ({
        label: t(TAB_LABEL_KEYS[id]),
        href: ROUTES.WHERE_IS_TAB(id),
        description: t('NAV.WHERE_IS'),
      })),
      ...whereIsEntries.map(({ label, href, kind }) => ({
        label,
        href,
        description: [
          t('NAV.WHERE_IS'),
          t(kind === 'room' ? 'TABS.ROOMS' : 'TABS.STORAGE_AREAS'),
        ].join(SEARCH_PATH_SEPARATOR),
      })),
      {
        label: t('SETTINGS.PAGE_TITLE'),
        href: ROUTES.USER_SETTINGS,
      },
      ...[
        {
          id: USER_SETTINGS_SECTION.LANGUAGE,
          label: t('SETTINGS.LANGUAGE.TITLE'),
        },
        {
          id: USER_SETTINGS_SECTION.APPEARANCE,
          label: t('SETTINGS.APPEARANCE.TITLE'),
        },
      ].map(({ id, label }) => ({
        label,
        href: ROUTES.USER_SETTINGS_SECTION(id),
        description: t('SETTINGS.PAGE_TITLE'),
      })),
      ...HOME_SETTINGS_TABS.map(({ id }) => ({
        label: t(TAB_LABEL_KEYS[id]),
        href: ROUTES.HOME_SETTINGS_TAB(id),
        description: t('NAV.HOME_SETTINGS'),
      })),
    ],
    [isMobile, isKitchenPlannerCompact, whereIsEntries, t],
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
