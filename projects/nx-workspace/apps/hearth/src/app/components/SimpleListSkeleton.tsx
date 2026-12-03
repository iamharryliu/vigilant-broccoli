import { Skeleton } from '@vigilant-broccoli/react-lib';

// Placeholder until a list gets a skeleton shaped like its rows.
export const SimpleListSkeleton = () => (
  <div aria-busy="true">
    <Skeleton className="h-32 w-full" />
  </div>
);
