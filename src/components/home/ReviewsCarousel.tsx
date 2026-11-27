'use client';

import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ReviewCard, ReviewCardCopy } from '@/components/home/ReviewCard';
import { IconButton } from '@/components/ui/IconButton';
import type { Review } from '@/content/reviews';
import { usePrefersReducedMotion } from '@/lib/hooks/useReducedMotion';
import { ui } from '@/content/ui';

type ReviewsCarouselProps = {
  reviews: Review[];
};

type Announcement = { id: number; text: string };

const AUTO_ADVANCE_MS = 4000;

/** Three copies of the list: the middle one is real, the outer two let the track scroll
 *  past either end and are swapped back for the middle one once scrolling settles. */
const COPIES = 3;

/** The outer copies are rendered only once the carousel is about this close to the
 *  viewport: they are two thirds of the cards, and leaving them out of the server HTML keeps
 *  the page lighter to download, parse and hydrate. Until then the real cards show alone,
 *  with the first one centred, exactly as the looped track starts out. */
const LOOP_ROOT_MARGIN = '100% 0px';

/** Scroll-end fallback for browsers without the `scrollend` event. */
const SETTLE_MS = 200;
const MAX_SETTLE_WAITS = 5;

/** Below `lg` one card sits centred with its neighbours peeking in; from `lg` the track
 *  is exactly the container wide and holds three whole cards, so nothing is cut off. */
const TRACK_CLASS =
  'no-scrollbar -mx-(--container-pad) flex snap-x snap-mandatory gap-(--rev-gap) overflow-x-auto overscroll-x-contain px-[calc((100%+2*var(--container-pad)-var(--rev-card))/2)] py-2 [--rev-card:min(86vw,20rem)] [--rev-gap:1rem] sm:[--rev-gap:1.25rem] md:[--rev-card:20rem] lg:mx-0 lg:px-0';

const SLIDE_CLASS =
  'flex w-(--rev-card) shrink-0 snap-center data-active:*:border-gold data-active:*:shadow-lift lg:w-[calc((100%-2*var(--rev-gap))/3)]';

const CONTROL_CLASS =
  'border border-cream-text/25 bg-ink-deep text-cream-text transition-colors hover:border-gold hover:text-gold';

/** Focus that arrived by keyboard, as opposed to a mouse click that merely focused a button. */
function isKeyboardFocus(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

/** Distance between the left edges of two neighbouring cards. */
function cardStep(track: HTMLElement): number {
  const [first, second] = track.children;
  if (!first || !second) return 0;
  return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
}

export function ReviewsCarousel({ reviews }: Readonly<ReviewsCarouselProps>) {
  const count = reviews.length;

  const regionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const indexRef = useRef(count);
  const glidingRef = useRef(false);
  const targetRef = useRef(0);
  /** A control pressed before the copies existed: carried out once they are in. */
  const pendingRef = useRef<1 | -1 | 0>(0);
  const reduced = usePrefersReducedMotion();

  const [active, setActive] = useState(count);
  const [userPaused, setUserPaused] = useState(false);
  const [pointerOver, setPointerOver] = useState(false);
  const [touching, setTouching] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const [restarts, setRestarts] = useState(0);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [looped, setLooped] = useState(false);

  /** Index of the first rendered card: before the copies exist, the real cards start the track. */
  const offset = looped ? 0 : count;

  const autoAdvance =
    looped && !reduced && !userPaused && !pointerOver && !touching && !focusInside;

  useEffect(() => {
    const region = regionRef.current;
    // Without IntersectionObserver the first press of a control (or focus) adds them.
    if (looped || !region || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        // A transition, so the 40 extra cards render in time slices instead of one long
        // task that would hold up scrolling and the page's other observers.
        if (entries.some((entry) => entry.isIntersecting)) startTransition(() => setLooped(true));
      },
      { rootMargin: LOOP_ROOT_MARGIN },
    );
    io.observe(region);
    return () => io.disconnect();
  }, [looped]);

  const goTo = useCallback((index: number, behavior: ScrollBehavior) => {
    const track = trackRef.current;
    const card = track?.children[index];
    if (!track || !card) return;

    const trackBox = track.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    const shift = cardBox.left + cardBox.width / 2 - (trackBox.left + trackBox.width / 2);
    const left = Math.min(track.scrollWidth - track.clientWidth, Math.max(0, track.scrollLeft + shift));

    indexRef.current = index;
    glidingRef.current = behavior === 'smooth';
    targetRef.current = left;
    track.scrollTo({ left, behavior });
  }, []);

  const advance = useCallback(
    (direction: 1 | -1) => {
      const track = trackRef.current;
      if (!track) return;

      let from = indexRef.current;
      if (from < count || from >= count * 2) {
        // Quick presses can outrun the settle that swaps the copies back, and the first and
        // last cards cannot be centred. Swap now, by whole copies, so a glide in progress
        // keeps its place.
        const copies = from < count ? 1 : -1;
        track.scrollTo({ left: track.scrollLeft + copies * count * cardStep(track), behavior: 'instant' });
        from += copies * count;
      }
      goTo(from + direction, reduced ? 'instant' : 'smooth');
    },
    [count, goTo, reduced],
  );

  /** One press of Previous/Next: glide, restart the auto-advance timer, announce the card. */
  const step = useCallback(
    (direction: 1 | -1) => {
      advance(direction);
      setRestarts((value) => value + 1);

      const position = ((indexRef.current % count) + count) % count;
      const text = `${position + 1} / ${count}: ${reviews[position].author}`;
      setAnnouncement((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
    },
    [advance, count, reviews],
  );

  // Once the copies are in, keep the card that was centred (the first one, unless the
  // visitor had already swiped the plain list) by re-centring it in the middle copy.
  useLayoutEffect(() => {
    if (looped) goTo(indexRef.current, 'instant');
  }, [goTo, looped]);

  useLayoutEffect(() => {
    const direction = pendingRef.current;
    if (!looped || !direction) return;
    pendingRef.current = 0;
    step(direction);
  }, [looped, step]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let frame = 0;
    let settleTimer = 0;

    // Cards are equally wide and equally spaced, so the first one and the step fix every position.
    const measure = () => {
      const step = cardStep(track);
      if (step <= 0) return;

      const trackBox = track.getBoundingClientRect();
      const first = track.children[0].getBoundingClientRect();
      const shift = trackBox.left + trackBox.width / 2 - (first.left + first.width / 2);
      const nearest =
        offset + Math.min(track.children.length - 1, Math.max(0, Math.round(shift / step)));

      setActive(nearest);
      if (!glidingRef.current) indexRef.current = nearest;
    };

    const settle = () => {
      glidingRef.current = false;
      measure();
      if (!looped) return;
      const index = indexRef.current;
      if (index < count) goTo(index + count, 'instant');
      else if (index >= count * 2) goTo(index - count, 'instant');
    };

    // Without `scrollend`, "no scroll event for a moment" stands in for it. A smooth scroll
    // can stall that long when a new one interrupts it, so keep waiting until it has arrived.
    let waits = 0;
    const settleOnceArrived = () => {
      const underway = glidingRef.current && Math.abs(track.scrollLeft - targetRef.current) > 2;
      if (underway && waits < MAX_SETTLE_WAITS) {
        waits += 1;
        settleTimer = window.setTimeout(settleOnceArrived, SETTLE_MS);
        return;
      }
      waits = 0;
      settle();
    };

    const canScrollEnd = 'onscrollend' in track;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
      if (!canScrollEnd) {
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(settleOnceArrived, SETTLE_MS);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      if (looped) goTo(indexRef.current, 'instant');
    });

    track.addEventListener('scroll', onScroll, { passive: true });
    if (canScrollEnd) track.addEventListener('scrollend', settle);
    resizeObserver.observe(track);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('scrollend', settle);
      resizeObserver.disconnect();
    };
  }, [count, goTo, looped, offset]);

  useEffect(() => {
    if (!autoAdvance) return;

    const id = window.setInterval(() => {
      if (document.hidden) return;
      advance(1);
      setAnnouncement(null);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [advance, autoAdvance, restarts]);

  if (count === 0) return null;

  const goBy = (direction: 1 | -1) => {
    if (looped) {
      step(direction);
      return;
    }
    pendingRef.current = direction;
    setLooped(true);
  };

  const loop = looped ? Array.from({ length: COPIES }, () => reviews).flat() : reviews;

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
        setLooped(true);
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
              {duplicate ? <ReviewCardCopy review={review} /> : <ReviewCard review={review} />}
            </li>
          );
        })}
      </ul>

      <div className="mt-7 flex items-center justify-center gap-3">
        <IconButton onClick={() => goBy(-1)} aria-label={ui.reviews.previous} className={CONTROL_CLASS}>
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.8} />
        </IconButton>

        <IconButton
          onClick={() => setUserPaused((value) => !value)}
          aria-label={
            userPaused ? ui.reviews.play : ui.reviews.pause
          }
          className={`${CONTROL_CLASS} motion-reduce:hidden`}
        >
          {/* Never the pointer target: when the icon under a still pointer is swapped, Safari
              keeps tracking the removed node and the region's pointerleave never fires. */}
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

      <p role="status" aria-live="polite" className="sr-only">
        {announcement && <span key={announcement.id}>{announcement.text}</span>}
      </p>
    </div>
  );
}
