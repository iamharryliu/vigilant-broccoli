'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

export const DemoBanner = () => {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="fixed right-3 bottom-[calc(var(--bottombar-h)+0.75rem)] z-30 flex max-w-xs items-start gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs text-gray-600 shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
      <p>
        Demo with fictional data. Changes live in server memory and reset on
        restart; AI and speech features return canned results.
      </p>
      <button
        type="button"
        aria-label="Dismiss demo notice"
        onClick={() => setDismissed(true)}
        className="shrink-0 rounded p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        <X size={14} />
      </button>
    </div>
  );
};
