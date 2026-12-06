'use client';

import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { ReviewCard, ReviewCardCopy } from '@/components/home/ReviewCard';
import { IconButton } from '@/components/ui/IconButton';
import type { Review } from '@/content/reviews';
import { ui } from '@/content/ui';
import { LOOP_COPIES, useInfiniteTrack } from '@/lib/hooks/useInfiniteTrack';
import { usePrefersReducedMotion } from '@/lib/hooks/useReducedMotion';

type ReviewsCarouselProps = {
  reviews: Review[];
};

type Announcement = { id: number; text: string };

const AUTO_ADVANCE_MS = 4000;

/** On phones one full-width card fills the container cleanly; at `md` two whole cards
 *  and from `lg` three whole cards sit side by side with nothing sliced at the edges. */
const TRACK_CLASS =
  'no-scrollbar -mx-(--container-pad) flex snap-x snap-mandatory gap-(--rev-gap) overflow-x-auto overscroll-x-contain px-[calc((100%+2*var(--container-pad)-var(--rev-card))/2)] py-2 [--rev-card:calc(100vw-2*var(--container-pad))] [--rev-gap:1rem] sm:[--rev-card:min(84vw,28rem)] sm:[--rev-gap:1.25rem] md:mx-0 md:px-0';

const SLIDE_CLASS =
  'flex w-(--rev-card) shrink-0 snap-center data-active:*:border-gold data-active:*:shadow-lift md:w-[calc((100%-var(--rev-gap))/2)] md:snap-start lg:w-[calc((100%-2*var(--rev-gap))/3)] lg:snap-center';

const CONTROL_CLASS =
  'border border-cream-text/45 bg-ink-deep text-cream-text transition-[border-color,color,transform] hover:border-gold hover:text-gold active:scale-95 active:border-gold active:text-gold';

function isKeyboardFocus(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

export function ReviewsCarousel({ reviews }: Readonly<ReviewsCarouselProps>) {
  const count = reviews.length;

  const regionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const reduced = usePrefersReducedMotion();

  const [userPaused, setUserPaused] = useState(false);
  const [pointerOver, setPointerOver] = useState(false);
  const [touching, setTouching] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const [expandedCount, setExpandedCount] = useState(0);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);

  const handleStep = useCallback(
    (position: number) => {
      const text = `${position + 1} / ${count}: ${reviews[position].author}`;
      setAnnouncement((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
    },
    [count, reviews],
  );

  const handleAutoAdvance = useCallback(() => {
    setAnnouncement(null);
  }, []);

  const handleExpandedChange = useCallback((expanded: boolean) => {
    setExpandedCount((value) => Math.max(0, value + (expanded ? 1 : -1)));
  }, []);

  const { active, looped, offset, canLoop, enableLoop, goBy } = useInfiniteTrack({
    count,
    regionRef,
    trackRef,
    reduced,
    canAutoAdvance: !userPaused && !pointerOver && !touching && !focusInside && expandedCount === 0,
    autoAdvanceMs: AUTO_ADVANCE_MS,
    onStep: handleStep,
    onAutoAdvance: handleAutoAdvance,
  });

  if (count === 0) return null;

  const loop = looped ? Array.from({ length: LOOP_COPIES }, () => reviews).flat() : reviews;

  return (
    <div
      ref={regionRef}
      role="region"
      aria-label={ui.reviews.region}
      onPointerEnter={(event) => event.pointerType !== 'touch' && setPointerOver(true)}
      onPointerLeave={(event) => event.pointerType !== 'touch' && setPointerOver(false)}
      onTouchStart={() => setTouching(true)}
      onTouchEnd={() => setTouching(false)}
      onTouchCancel={() => setTouching(false)}
      onFocus={(event) => {
        enableLoop();
        setFocusInside(isKeyboardFocus(event.target));
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusInside(false);
      }}
    >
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
              {duplicate ? (
                <ReviewCardCopy review={review} />
              ) : (
                <ReviewCard review={review} onExpandedChange={handleExpandedChange} />
              )}
            </li>
          );
        })}
      </ul>

      {canLoop && (
        <div className="mt-7 flex items-center justify-center gap-3">
          <IconButton onClick={() => goBy(-1)} aria-label={ui.reviews.previous} className={CONTROL_CLASS}>
            <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </IconButton>

          <IconButton
            onClick={() => setUserPaused((value) => !value)}
            aria-label={userPaused ? ui.reviews.play : ui.reviews.pause}
            className={`${CONTROL_CLASS} motion-reduce:hidden`}
          >
            {/* Never the pointer target: swapping the icon under a still pointer keeps Safari
                tracking the removed node so pointerleave never fires. */}
            {userPaused ? (
              <Play aria-hidden="true" className="pointer-events-none size-5" strokeWidth={1.8} />
            ) : (
              <Pause aria-hidden="true" className="pointer-events-none size-5" strokeWidth={1.8} />
            )}
          </IconButton>

          <IconButton onClick={() => goBy(1)} aria-label={ui.reviews.next} className={CONTROL_CLASS}>
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </IconButton>
        </div>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement && <span key={announcement.id}>{announcement.text}</span>}
      </p>
    </div>
  );
}
