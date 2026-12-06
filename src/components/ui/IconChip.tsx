import type { ReactNode } from 'react';

const SIZES = {
  sm: 'size-10',
  md: 'size-11',
} as const;

type IconChipProps = {
  children: ReactNode;
  size?: keyof typeof SIZES;
  className?: string;
};

export function IconChip({ children, size = 'md', className = '' }: IconChipProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${SIZES[size]} shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-ink ${className}`}
    >
      {children}
    </span>
  );
}
