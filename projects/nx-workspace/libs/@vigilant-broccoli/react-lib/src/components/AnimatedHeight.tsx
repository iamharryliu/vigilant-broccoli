'use client';

import { ReactNode, useLayoutEffect, useState } from 'react';
import { cn } from '../utils/cn';

// Lets a block whose content changes size (a filtered list, a loaded section)
// grow and shrink smoothly. CSS cannot animate from `height: auto`, so the
// measured height is applied as an explicit one; it starts unset so the first
// paint is never animated from zero. `box-content` keeps padding a caller adds
// (to show focus rings past the clip) outside the measured height, or the
// bottom of the content would be cut off by that much.
export function AnimatedHeight({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number>();

  // A callback ref, because a portaled parent mounts this a render late.
  useLayoutEffect(() => {
    if (!content) {
      setHeight(undefined);
      return;
    }
    const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
    observer.observe(content);
    setHeight(content.offsetHeight);
    return () => observer.disconnect();
  }, [content]);

  return (
    <div
      style={{ height }}
      className={cn(
        'box-content overflow-hidden transition-[height] duration-200 ease-out motion-reduce:transition-none',
        className,
      )}
    >
      <div ref={setContent}>{children}</div>
    </div>
  );
}
