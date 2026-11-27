'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';

type AppLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href: string };

/** next/link that prefetches on intent (pointer over it, touch, keyboard focus) instead of
 *  as soon as it scrolls into view. Viewport prefetching fetched the linked pages while the
 *  first photo was still loading on a slow phone; on intent the page is still fetched well
 *  before the click lands, and the site's pages are small static payloads either way. */
export function AppLink({ href, onMouseEnter, onTouchStart, onFocus, ...rest }: AppLinkProps) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);

  return (
    <Link
      href={href}
      prefetch={false}
      onMouseEnter={(event) => {
        prefetch();
        onMouseEnter?.(event);
      }}
      onTouchStart={(event) => {
        prefetch();
        onTouchStart?.(event);
      }}
      onFocus={(event) => {
        prefetch();
        onFocus?.(event);
      }}
      {...rest}
    />
  );
}
