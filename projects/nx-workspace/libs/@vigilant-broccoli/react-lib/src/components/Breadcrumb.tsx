import { Fragment, MouseEvent } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../utils/cn';

const PRIMARY_BUTTON = 0;

export interface BreadcrumbItem {
  label: string;
  href: string;
  // Runs on plain left clicks for client-side routing; modified clicks keep
  // the browser default so the link can still open in a new tab.
  onSelect?: () => void;
}

const handleClick =
  (onSelect: () => void) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== PRIMARY_BUTTON ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    onSelect();
  };

export function Breadcrumb({
  ancestors,
  current,
  className,
}: {
  ancestors: BreadcrumbItem[];
  current: string;
  className?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'flex flex-wrap items-center gap-1 text-sm text-muted-foreground',
        className,
      )}
    >
      {ancestors.map(({ label, href, onSelect }) => (
        <Fragment key={href}>
          <a
            href={href}
            onClick={onSelect && handleClick(onSelect)}
            className="hover:underline"
          >
            {label}
          </a>
          <ChevronRight size={14} className="shrink-0" />
        </Fragment>
      ))}
      <span aria-current="page" className="text-foreground">
        {current}
      </span>
    </nav>
  );
}
