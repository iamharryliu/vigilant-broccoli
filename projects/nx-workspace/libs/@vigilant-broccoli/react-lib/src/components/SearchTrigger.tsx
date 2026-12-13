'use client';

import { Search } from 'lucide-react';
import { cn } from '../utils/cn';

const SLASH_KEY = '/';

export function SearchTrigger({
  label,
  placeholder,
  onClick,
  className,
}: {
  // Accessible name; the visible text is the placeholder.
  label: string;
  placeholder: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-keyshortcuts={SLASH_KEY}
      className={cn(
        'flex items-center gap-3 rounded-md px-2 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
        className,
      )}
    >
      <Search size={18} className="shrink-0" />
      <span className="hidden whitespace-nowrap sm:inline">{placeholder}</span>
      <kbd className="hidden rounded border border-border px-1.5 text-xs sm:block sm:ml-auto">
        {SLASH_KEY}
      </kbd>
    </button>
  );
}
