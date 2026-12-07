'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { ReviewCard, ReviewCardCopy } from '@/components/home/ReviewCard';
import type { Review } from '@/content/reviews';
import { ui } from '@/content/ui';
import { LOOP_COPIES, useInfiniteTrack } from '@/lib/hooks/useInfiniteTrack';
import { usePrefersReducedMotion } from '@/lib/hooks/useReducedMotion';

type ReviewsCarouselProps = {
  reviews: Review[];
};

type Announcement = { id: number; text: string };

/** The cards always fill the container edge to edge: one per view on phones, two from
 *  `md` and three from `lg`, with nothing sliced at the sides. */
const TRACK_CLASS =
  'no-scrollbar flex snap-x snap-mandatory gap-(--rev-gap) overflow-x-auto overscroll-x-contain py-2 [--rev-gap:1rem] sm:[--rev-gap:1.25rem]';

const SLIDE_CLASS =
  'flex w-full shrink-0 snap-center data-active:*:border-gold data-active:*:shadow-lift md:w-[calc((100%-var(--rev-gap))/2)] md:snap-start lg:w-[calc((100%-2*var(--rev-gap))/3)] lg:snap-center';

/** Each arrow hangs over the outer edge of the cards on its own side. The button keeps a
 *  44px target; on phones the visible disc is smaller so it stays clear of the text. */
const ARROW_CLASS =
  'group absolute top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center rounded-full';

const ARROW_DISC_CLASS =
  'inline-flex size-9 items-center justify-center rounded-full border border-cream-text/45 bg-ink-deep text-cream-text shadow-card transition-[border-color,color,scale] group-hover:border-gold group-hover:text-gold group-active:scale-95 group-active:border-gold group-active:text-gold sm:size-11';

export function ReviewsCarousel({ reviews }: Readonly<ReviewsCarouselProps>) {
  const count = reviews.length;

  const regionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const reduced = usePrefersReducedMotion();

  const [announcement, setAnnouncement] = useState<Announcement | null>(null);

  const handleStep = useCallback(
    (position: number) => {
      const text = `${position + 1} / ${count}: ${reviews[position].author}`;
      setAnnouncement((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
    },
    [count, reviews],
  );

  const { active, looped, offset, canLoop, enableLoop, goBy } = useInfiniteTrack({
    count,
    regionRef,
    trackRef,
    reduced,
    onStep: handleStep,
  });

  if (count === 0) return null;

  const loop = looped ? Array.from({ length: LOOP_COPIES }, () => reviews).flat() : reviews;

  return (
    <div ref={regionRef} role="region" aria-label={ui.reviews.region} onFocus={enableLoop} className="relative">
      <ul ref={trackRef} role="list" tabIndex={-1} className={TRACK_CLASS}>
        {loop.map((review, position) => {
          const index = position + offset;
          const duplicate = index < count || index >= count * 2;
          return (
            <li
              key={`${review.id}-${index}`}
              aria-hidden={duplicate || undefined}
              inert={duplicate || undefined}
              data-active={index === active || undefined}
              className={SLIDE_CLASS}
            >
              {duplicate ? <ReviewCardCopy review={review} /> : <ReviewCard review={review} />}
            </li>
          );
        })}
      </ul>

      {canLoop && (
        <>
          <button
            type="button"
            onClick={() => goBy(-1)}
            aria-label={ui.reviews.previous}
            className={`${ARROW_CLASS} -left-4 justify-start pl-0.5 sm:-left-5.5 sm:pl-0`}
          >
            <span className={ARROW_DISC_CLASS}>
              <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => goBy(1)}
            aria-label={ui.reviews.next}
            className={`${ARROW_CLASS} -right-4 justify-end pr-0.5 sm:-right-5.5 sm:pr-0`}
          >
            <span className={ARROW_DISC_CLASS}>
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </span>
          </button>
        </>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement && <span key={announcement.id}>{announcement.text}</span>}
      </p>
    </div>
  );
}
