import { useState, useEffect, ReactNode } from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';

export interface CollapsibleListItemConfig {
  id: string;
  title?: string;
  titleContent?: ReactNode;
  headerAction?: ReactNode;
  content: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  /** Spacing under the content; defaults to `pb-4`. */
  contentClassName?: string;
}

interface CollapsibleListProps {
  items: CollapsibleListItemConfig[];
  storageKeyPrefix?: string;
  chevronPosition?: 'left' | 'right';
  triggerClassName?: string;
  /** Fires only for user toggles, not the saved state restored after mount. */
  onOpenChange?: (id: string, open: boolean) => void;
}

export const CollapsibleList = ({
  items,
  storageKeyPrefix,
  chevronPosition = 'right',
  triggerClassName = 'py-3',
  onOpenChange,
}: CollapsibleListProps) => {
  // Render the defaults immediately and apply saved state after mount: reading
  // localStorage during render would break SSR hydration, and rendering nothing
  // until mount made every section pop in and shift the layout.
  const [openItems, setOpenItems] = useState<string[]>(() =>
    items.filter(item => item.defaultOpen).map(item => item.id),
  );

  const storageKey = (id: string) => `${storageKeyPrefix}-${id}`;

  useEffect(() => {
    if (!storageKeyPrefix) return;
    setOpenItems(
      items
        .filter(item => {
          const saved = localStorage.getItem(storageKey(item.id));
          return saved !== null
            ? saved === 'true'
            : (item.defaultOpen ?? false);
        })
        .map(item => item.id),
    );
    // Restore once after mount: callers often pass `items` inline, so depending
    // on it would re-run this setState every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleValueChange = (values: string[]) => {
    items.forEach(item => {
      const open = values.includes(item.id);
      if (open !== openItems.includes(item.id)) onOpenChange?.(item.id, open);
    });
    setOpenItems(values);
    if (storageKeyPrefix) {
      items.forEach(item => {
        localStorage.setItem(
          storageKey(item.id),
          String(values.includes(item.id)),
        );
      });
    }
  };

  return (
    <AccordionPrimitive.Root
      type="multiple"
      value={openItems}
      onValueChange={handleValueChange}
    >
      {items.map(item => (
        <AccordionPrimitive.Item
          key={item.id}
          value={item.id}
          className={item.className ?? 'border-t border-border'}
        >
          <AccordionPrimitive.Header className="flex items-center">
            <AccordionPrimitive.Trigger
              className={`flex flex-1 items-center ${triggerClassName} text-sm cursor-pointer transition-all [&[data-state=open]>svg]:rotate-180`}
            >
              {chevronPosition === 'left' && (
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 mr-2" />
              )}
              <div className="flex items-center flex-1">
                {item.titleContent ?? (
                  <span className="text-sm font-bold">{item.title}</span>
                )}
              </div>
              {chevronPosition === 'right' && (
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
              )}
            </AccordionPrimitive.Trigger>
            {item.headerAction && (
              <div className="ml-2 flex items-center">{item.headerAction}</div>
            )}
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
            <div
              className={`flex flex-col gap-3 ${item.contentClassName ?? 'pb-4'}`}
            >
              {item.content}
            </div>
          </AccordionPrimitive.Content>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  );
};
