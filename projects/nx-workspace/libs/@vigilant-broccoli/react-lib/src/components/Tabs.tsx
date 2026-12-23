'use client';

import * as TabsPrimitive from '@radix-ui/react-tabs';
import {
  ComponentPropsWithoutRef,
  ElementRef,
  createContext,
  forwardRef,
  useContext,
} from 'react';
import { useActiveIndicator } from '../hooks/useActiveIndicator';
import { cn } from '../utils/cn';
import {
  TOGGLE_ITEM_CLASS,
  TOGGLE_TRACK_CLASS,
  ToggleIndicator,
} from './ToggleGroup';

export const TABS_VARIANT = {
  // Segmented pill with a sliding indicator.
  TOGGLE: 'toggle',
  // Full-width row with an underline under the active tab.
  UNDERLINE: 'underline',
} as const;

export type TabsVariant = (typeof TABS_VARIANT)[keyof typeof TABS_VARIANT];

const TabsVariantContext = createContext<TabsVariant>(TABS_VARIANT.TOGGLE);

const UNDERLINE_LIST_CLASS = 'flex gap-2 border-b border-border';
const UNDERLINE_TRIGGER_CLASS =
  'inline-flex cursor-pointer items-center border-0 border-b-2 border-solid border-b-transparent bg-transparent px-3 py-2 text-sm text-muted-foreground data-[state=active]:border-b-blue-500 data-[state=active]:font-medium data-[state=active]:text-blue-600';

type TabsProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & {
  variant?: TabsVariant;
};

const Tabs = forwardRef<ElementRef<typeof TabsPrimitive.Root>, TabsProps>(
  ({ variant = TABS_VARIANT.TOGGLE, ...props }, ref) => (
    <TabsVariantContext.Provider value={variant}>
      <TabsPrimitive.Root ref={ref} {...props} />
    </TabsVariantContext.Provider>
  ),
);
Tabs.displayName = TabsPrimitive.Root.displayName;

const TabsList = forwardRef<
  ElementRef<typeof TabsPrimitive.List>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, forwardedRef) => {
  const variant = useContext(TabsVariantContext);
  const { ref, indicatorStyle, isAnimated } = useActiveIndicator(forwardedRef);

  if (variant === TABS_VARIANT.UNDERLINE) {
    return (
      <TabsPrimitive.List
        ref={ref}
        className={cn(UNDERLINE_LIST_CLASS, className)}
        {...props}
      >
        {children}
      </TabsPrimitive.List>
    );
  }

  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        'inline-flex h-8 w-fit items-center justify-center',
        TOGGLE_TRACK_CLASS,
        className,
      )}
      {...props}
    >
      {/* The trigger is 1px shorter than the track's content box. */}
      <ToggleIndicator
        style={indicatorStyle}
        isAnimated={isAnimated}
        className="h-[calc(100%-7px)]"
      />
      {children}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = forwardRef<
  ElementRef<typeof TabsPrimitive.Trigger>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => {
  const variant = useContext(TabsVariantContext);
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        variant === TABS_VARIANT.UNDERLINE
          ? UNDERLINE_TRIGGER_CLASS
          : [TOGGLE_ITEM_CLASS, 'h-[calc(100%-1px)] flex-1 px-1.5 py-0.5'],
        className,
      )}
      {...props}
    />
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = forwardRef<
  ElementRef<typeof TabsPrimitive.Content>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-4 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
