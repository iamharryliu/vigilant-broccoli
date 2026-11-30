'use client';

import { Menu } from 'lucide-react';
import { SIDEBAR_TOGGLE_ATTRIBUTE } from '@vigilant-broccoli/sidebar';

type TopbarProps = {
  onMenuClick: () => void;
};

export const Topbar = ({ onMenuClick }: TopbarProps) => {
  return (
    <header
      className="md:hidden fixed top-0 left-0 right-0 z-20 flex h-[var(--topbar-h)] items-center gap-3 border-b border-gray-100 bg-white pl-4 pr-4 dark:border-gray-800 dark:bg-gray-900"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <button
        type="button"
        aria-label="Open menu"
        onClick={onMenuClick}
        {...{ [SIDEBAR_TOGGLE_ATTRIBUTE]: '' }}
        className="shrink-0 cursor-pointer rounded-md p-1.5 text-gray-500 hover:bg-gray-50 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
      >
        <Menu size={20} />
      </button>
    </header>
  );
};
