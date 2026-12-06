'use client';

import type { ReactNode } from 'react';
import { useScrolledPast } from '@/lib/hooks/useScrolledPast';

/** Flags `data-scrolled` so the server-rendered bar compacts itself with `in-data-scrolled:`
 *  utilities. From `md` up the contact strip (h-11) scrolls away, but drops back into view
 *  on keyboard focus so links inside it are never obscured (WCAG 2.4.11). */
export function StickyHeader({ children }: { children: ReactNode }) {
  const scrolled = useScrolledPast(24);

  return (
    <header
      data-scrolled={scrolled || undefined}
      className="sticky top-0 z-40 md:-top-11 md:focus-within:top-0"
    >
      {children}
    </header>
  );
}
