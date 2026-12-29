'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, LayoutGrid, Settings } from 'lucide-react';
import { APP_ROUTE, PAGE_TITLE } from '../app.const';

const ICON_SIZE = 22;

const TABS = [
  { href: APP_ROUTE.HOME, label: PAGE_TITLE.HOME, icon: House },
  { href: APP_ROUTE.APPS, label: PAGE_TITLE.APPS, icon: LayoutGrid },
  { href: APP_ROUTE.SETTINGS, label: PAGE_TITLE.SETTINGS, icon: Settings },
];

export const BottomBar = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="md:hidden fixed bottom-0 left-0 right-0 z-20 flex h-[var(--bottombar-h)] border-t border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {TABS.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-1 pt-1 text-xs transition-colors ${isActive ? 'text-blue-500' : 'text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white'}`}
          >
            <Icon size={ICON_SIZE} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
};
