'use client';

import { useEffect, useRef, useState } from 'react';
import { contact } from '@/content/pages/contact';
import { mapsEmbedSrc, site } from '@/content/site';

/** How far below the screen the map starts to load. `loading="lazy"` alone is not enough:
 *  Chromium's distance threshold is 1250-2500px, which on a phone is most of this page, so
 *  the Google Maps scripts (several hundred KB) competed with the first paint. */
const LOAD_MARGIN = '200px';

export function MapEmbed() {
  const frameRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = frameRef.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setNear(true), 0);
      return () => window.clearTimeout(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    /* Ratio-sized with a readable minimum height on 320px phones; stretched on desktop. */
    <div
      ref={frameRef}
      className="panel relative h-72 w-full overflow-hidden sm:h-auto sm:aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-96"
    >
      {near && (
        <iframe
          src={mapsEmbedSrc}
          title={contact.map.frameTitle}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="absolute inset-0 size-full border-0"
        />
      )}
      <noscript>
        <div className="flex h-full items-center justify-center p-6 text-center">
          <a
            href={site.social.googleMaps}
            target="_blank"
            rel="noopener noreferrer"
            className="link-inline inline-flex min-h-11 items-center"
          >
            {contact.map.openLabel}
          </a>
        </div>
      </noscript>
    </div>
  );
}
