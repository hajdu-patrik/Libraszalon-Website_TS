'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { useEffect, useState } from 'react';

/** Vercel Analytics and Speed Insights, mounted only once the page has loaded and the main
 *  thread is idle, so their scripts never compete with the first photo on a slow phone.
 *  Nothing is lost by waiting: page views are sent on mount, and Speed Insights reads the
 *  Web Vitals (LCP, FCP, CLS) from the browser's buffered performance entries. */
export function DeferredAnalytics() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idle = 0;
    let timer = 0;
    const start = () => {
      // Safari has no requestIdleCallback; a timeout after load is close enough there.
      if (typeof window.requestIdleCallback === 'function') {
        idle = window.requestIdleCallback(() => setReady(true), { timeout: 3000 });
      } else {
        timer = window.setTimeout(() => setReady(true), 200);
      }
    };

    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });

    return () => {
      window.removeEventListener('load', start);
      if (idle) window.cancelIdleCallback?.(idle);
      window.clearTimeout(timer);
    };
  }, []);

  if (!ready) return null;

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
