import type { ReactNode } from 'react';

// Below `md` the top bar shows the title and its own add button, so the <h1>
// stays only for screen readers and the action is hidden.
export const PageContainer = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h1 className="text-2xl font-semibold max-md:sr-only">{title}</h1>
      {action && <div className="max-md:hidden">{action}</div>}
    </div>
    {children}
  </div>
);
