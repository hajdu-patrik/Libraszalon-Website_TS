import type { ReactNode } from 'react';
import { Reveal } from '@/components/ui/Reveal';

export { IconChip } from '@/components/ui/IconChip';

type InfoCardProps = {
  /** A <Numeral /> or an icon chip, placed beside the text when the card itself is wide enough. */
  marker: ReactNode;
  title?: string;
  body: string;
  as?: 'li' | 'article';
  index?: number;
  variant?: 'up' | 'left' | 'right';
};

export function InfoCard({ marker, title, body, as = 'li', index, variant }: InfoCardProps) {
  return (
    <Reveal
      as={as}
      index={index}
      variant={variant}
      className="@container card card-interactive h-full"
    >
      <div className="grid content-start gap-x-5 gap-y-3 @[24rem]:grid-cols-[auto_minmax(0,1fr)]">
        {marker}
        <div className="min-w-0">
          {title && <h3 className="text-h4 leading-tight">{title}</h3>}
          <p className={`${title ? 'mt-3' : ''} text-ui leading-relaxed text-subtle`}>{body}</p>
        </div>
      </div>
    </Reveal>
  );
}
