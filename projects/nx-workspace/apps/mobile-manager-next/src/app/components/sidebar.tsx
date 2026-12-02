'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { House, LayoutGrid, Settings } from 'lucide-react';
import { SignOutLabel } from '@vigilant-broccoli/react-lib';
import { Sidebar, SidebarCTA } from '@vigilant-broccoli/sidebar';
import { signOut } from '../providers/auth-provider';
import {
  APP_ROUTE,
  CALENDAR_TAB,
  CALENDAR_TAB_QUERY_PARAM,
  PAGE_TITLE,
} from '../app.const';

const SIDEBAR_POSITION = 'peer fixed top-0 left-0 bottom-0 z-30';

const FOOTER_ROW =
  'text-sm rounded-md transition-colors flex items-center gap-3 px-2 py-2 m-2 w-[calc(100%-1rem)] text-left text-gray-500 hover:text-black hover:bg-gray-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-800';
const FOOTER_LABEL_BASE =
  'whitespace-nowrap overflow-hidden transition-all duration-150';
const FOOTER_LABEL_COLLAPSIBLE =
  'w-0 opacity-0 group-hover/sidebar:w-auto group-hover/sidebar:flex-1 group-hover/sidebar:opacity-100';
const FOOTER_LABEL_VISIBLE = 'flex-1 opacity-100';

const NAV_ITEMS: Omit<SidebarCTA, 'isActive'>[] = [
  { href: APP_ROUTE.HOME, label: PAGE_TITLE.HOME, icon: House },
  { href: APP_ROUTE.APPS, label: PAGE_TITLE.APPS, icon: LayoutGrid },
  { href: APP_ROUTE.SETTINGS, label: PAGE_TITLE.SETTINGS, icon: Settings },
];

const TAB_SEARCH_ENTRIES = Object.values(CALENDAR_TAB).map(tab => ({
  label: tab,
  href: `${APP_ROUTE.HOME}?${CALENDAR_TAB_QUERY_PARAM}=${encodeURIComponent(tab)}`,
  description: PAGE_TITLE.HOME,
}));

type AppSidebarProps = {
  mobileOpen: boolean;
  onMobileClose: () => void;
};

export const AppSidebar = ({ mobileOpen, onMobileClose }: AppSidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();

  const items: SidebarCTA[] = NAV_ITEMS.map(item => ({
    ...item,
    isActive: pathname === item.href,
  }));

  return (
    <>
      <Sidebar
        items={items}
        LinkComponent={Link}
        searchable
        searchEntries={TAB_SEARCH_ENTRIES}
        onNavigate={router.push}
        className={SIDEBAR_POSITION}
        mobileOpen={mobileOpen}
        onMobileClose={onMobileClose}
        footer={
          <button
            type="button"
            onClick={() => signOut()}
            className={FOOTER_ROW}
          >
            <SignOutLabel
              iconSize={18}
              labelClassName={`${FOOTER_LABEL_BASE} ${mobileOpen ? FOOTER_LABEL_VISIBLE : FOOTER_LABEL_COLLAPSIBLE}`}
            />
          </button>
        }
      />
    </>
  );
};
