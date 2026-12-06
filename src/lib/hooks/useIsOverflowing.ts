'use client';

import { useEffect, useState, type RefObject } from 'react';

/** Whether an element's content is taller than its box: a line-clamped paragraph or a
 *  height-capped scroll area. `frozen` preserves the previous reading so a "show less"
 *  control stays visible when the clamp is lifted. */
export function useIsOverflowing(ref: RefObject<HTMLElement | null>, frozen = false): boolean {
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || frozen) return;

    const measure = () => setOverflowing(element.scrollHeight > element.clientHeight + 1);
    measure();

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    document.fonts?.addEventListener('loadingdone', measure);

    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [ref, frozen]);

  return overflowing;
}
