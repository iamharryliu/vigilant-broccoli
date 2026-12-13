'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const PRINT_ROOT_ATTRIBUTE = 'data-print-root';

type Props = {
  children: ReactNode;
  onAfterPrint: () => void;
};

// Mounts its children beside the app, opens the print dialog and unmounts on
// afterprint. `global.css` hides every other body child while a print root
// exists, so the page prints only these children.
export function PrintPortal({ children, onAfterPrint }: Props) {
  const [mounted, setMounted] = useState(false);
  const onAfterPrintRef = useRef(onAfterPrint);
  onAfterPrintRef.current = onAfterPrint;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    const handleAfterPrint = () => onAfterPrintRef.current();
    window.addEventListener('afterprint', handleAfterPrint, { once: true });
    // Two frames so the portal and its images are laid out before printing.
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => window.print()),
    );
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
    <div
      {...{ [PRINT_ROOT_ATTRIBUTE]: '' }}
      className="hidden"
      style={{ color: '#000', background: '#fff' }}
    >
      {children}
    </div>,
    document.body,
  );
}
