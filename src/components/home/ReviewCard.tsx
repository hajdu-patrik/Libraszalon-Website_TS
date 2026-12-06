'use client';

import { useId, useRef, useState } from 'react';
import { StarRating } from '@/components/home/StarRating';
import { Picture } from '@/components/ui/Picture';
import type { Review } from '@/content/reviews';
import { useIsOverflowing } from '@/lib/hooks/useIsOverflowing';
import { ui } from '@/content/ui';

type ReviewCardProps = {
  review: Review;
  onExpandedChange?: (expanded: boolean) => void;
};

const CARD_CLASS = 'card card-interactive flex h-full w-full flex-col';
const TEXT_CLASS = 'mt-4 text-ui leading-relaxed whitespace-pre-line text-subtle';

function ReviewAuthor({ review }: { review: Review }) {
  return (
    <footer className="mt-auto flex items-center gap-3 border-t border-line pt-4">
      <Picture
        slug={review.avatar === 'male' ? 'avatar-male' : 'avatar-female'}
        alt=""
        sizes="40px"
        className="size-10 shrink-0 opacity-70"
      />
      <p className="min-w-0 truncate font-heading text-2xl text-ink">{review.author}</p>
    </footer>
  );
}

/** The carousel's look-alike copies (inert and hidden from assistive technology) skip the
 *  hooks and observers so only live cards pay the ResizeObserver cost at hydration. */
export function ReviewCardCopy({ review }: { review: Review }) {
  return (
    <article className={CARD_CLASS}>
      <StarRating rating={review.rating} />
      <p className={`${TEXT_CLASS} line-clamp-8`}>{review.text}</p>
      <ReviewAuthor review={review} />
    </article>
  );
}

export function ReviewCard({ review, onExpandedChange }: ReviewCardProps) {
  const textId = useId();
  const textRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const clamped = useIsOverflowing(textRef, expanded);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    onExpandedChange?.(next);
  };

  return (
    <article className={CARD_CLASS}>
      <StarRating rating={review.rating} />

      <p
        ref={textRef}
        id={textId}
        className={`${TEXT_CLASS} ${expanded ? '' : 'line-clamp-8'}`}
      >
        {review.text}
      </p>

      {(clamped || expanded) && (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls={textId}
          className="mt-2 inline-flex min-h-11 min-w-11 items-center self-start link-arrow text-meta"
        >
          {expanded ? ui.reviews.collapse : ui.reviews.expand}
        </button>
      )}

      <ReviewAuthor review={review} />
    </article>
  );
}
