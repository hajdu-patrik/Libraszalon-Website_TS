import type { ComponentPropsWithRef, ReactNode } from 'react';
import { SmartLink } from '@/components/ui/SmartLink';

const BASE =
  'group/btn inline-flex items-center justify-center rounded-full font-body font-semibold tracking-wide transition-[background-color,color,border-color,box-shadow,transform] duration-(--dur-base) ease-smooth hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]';

/** `icon` sets the size of the SVG inside, so callers pass a bare icon. */
const SIZES = {
  md: 'min-h-12 gap-2.5 px-6 py-3 text-ui sm:px-7 [&_svg]:size-[1.125rem]',
  sm: 'min-h-11 gap-2 px-5 text-meta [&_svg]:size-4',
} as const;

/** `outline` uses currentColor at 55% opacity so it meets WCAG 1.4.11 (>= 3:1) on both
 *  light and dark surfaces. */
const VARIANTS = {
  gold: 'bg-gold text-ink-deep shadow-card hover:bg-gold-ink hover:text-surface hover:shadow-lift active:bg-gold-ink active:text-surface',
  ink: 'bg-ink text-cream-text shadow-card hover:bg-gold-ink hover:text-surface hover:shadow-lift active:bg-gold-ink active:text-surface',
  outline:
    'border border-current/55 hover:border-accent hover:text-accent active:border-accent active:bg-accent/10 active:text-accent',
} as const;

type SharedProps = {
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  icon?: ReactNode;
  className?: string;
};

type LinkButtonProps = SharedProps & {
  href: string;
};

type NativeButtonProps = SharedProps &
  Omit<ComponentPropsWithRef<'button'>, 'children' | 'className'> & {
    href?: undefined;
  };

export type ButtonProps = LinkButtonProps | NativeButtonProps;

export function Button(props: ButtonProps) {
  const {
    children,
    variant = 'gold',
    size = 'md',
    icon,
    className = '',
  } = props;

  const classes = `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`;
  const inner = (
    <>
      {icon && (
        <span
          aria-hidden="true"
          className="transition-transform duration-(--dur-quick) ease-smooth group-hover/btn:translate-x-0.5"
        >
          {icon}
        </span>
      )}
      {children}
    </>
  );

  if (props.href !== undefined) {
    return (
      <SmartLink href={props.href} className={classes}>
        {inner}
      </SmartLink>
    );
  }

  const {
    href: _href,
    variant: _variant,
    size: _size,
    icon: _icon,
    className: _className,
    children: _children,
    type = 'button',
    ...buttonProps
  } = props;
  void _href;
  void _variant;
  void _size;
  void _icon;
  void _className;
  void _children;

  return (
    <button type={type} className={classes} {...buttonProps}>
      {inner}
    </button>
  );
}
