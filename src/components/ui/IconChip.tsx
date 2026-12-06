import type { ReactNode } from 'react';

const SIZES = {
  sm: 'size-10',
  md: 'size-11',
} as const;

type IconChipProps = {
  children: ReactNode;
  size?: keyof typeof SIZES;
  /** Hide the decorative chip on narrow phones so body text keeps the full modal width. */
  hideOnMobile?: boolean;
  className?: string;
};

export function IconChip({
  children,
  size = 'md',
  hideOnMobile = false,
  className = '',
}: IconChipProps) {
  const display = hideOnMobile ? 'hidden sm:inline-flex' : 'inline-flex';

  return (
    <span
      aria-hidden="true"
      className={`${display} ${SIZES[size]} shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-ink ${className}`}
    >
      {children}
    </span>
  );
}
