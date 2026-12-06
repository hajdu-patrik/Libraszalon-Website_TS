'use client';

import { AppLink } from '@/components/ui/AppLink';
import { usePathname } from 'next/navigation';
import { navItems } from '@/content/nav';

export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 xl:gap-x-2">
      {navItems.map((item) => {
        const active = pathname === item.href;
        return (
          <li key={item.href}>
            <AppLink
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className="group relative inline-flex min-h-11 items-center px-3 text-[1.0625rem] font-semibold tracking-wide transition-colors hover:text-accent aria-[current=page]:text-accent"
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-3 bottom-1 h-px origin-center bg-gold transition-transform duration-(--dur-quick) ease-smooth ${
                  active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </AppLink>
          </li>
        );
      })}
    </ul>
  );
}
