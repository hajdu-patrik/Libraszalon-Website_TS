'use client';

import { ArrowUp } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { ui } from '@/content/ui';
import { prefersReducedMotion } from '@/lib/hooks/useReducedMotion';
import { useScrolledPast } from '@/lib/hooks/useScrolledPast';

export function BackToTop() {
  const visible = useScrolledPast(600);

  return (
    <IconButton
      onClick={(event) => {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
        if (event.detail === 0) {
          document.getElementById('tartalom')?.focus({ preventScroll: true });
        }
      }}
      aria-label={ui.backToTop}
      {...(!visible && { tabIndex: -1, 'aria-hidden': true })}
      className={`fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 border border-cream-text/20 bg-ink-deep/90 text-cream-text shadow-lift backdrop-blur transition-[background-color,color,translate,opacity] duration-(--dur-base) ease-smooth hover:bg-gold hover:text-ink-deep active:scale-95 focus-visible:outline-gold focus-visible:ring-2 focus-visible:ring-surface/90 sm:right-[calc(1.5rem+env(safe-area-inset-right))] sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] ${
        visible
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <ArrowUp aria-hidden="true" className="size-5" strokeWidth={1.8} />
    </IconButton>
  );
}
