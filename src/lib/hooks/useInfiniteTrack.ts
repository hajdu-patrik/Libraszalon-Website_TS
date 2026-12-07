'use client';

import {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

/** Three copies of the list: the middle one is real, the outer two let the track scroll
 *  past either end and swap back to the middle copy once scrolling settles. */
export const LOOP_COPIES = 3;

const LOOP_ROOT_MARGIN = '100% 0px';
const SETTLE_MS = 200;
const MAX_SETTLE_WAITS = 5;

function cardStep(track: HTMLElement): number {
  const [first, second] = track.children;
  if (!first || !second) return 0;
  return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
}

/** Where the active card's centre rests, measured from the left edge of the track: the
 *  middle when an odd number of cards is visible, half a step left of it when even. */
function restingCentre(track: HTMLElement): number {
  const box = track.getBoundingClientRect();
  const stepSize = cardStep(track);
  const visible = stepSize > 0 ? Math.max(1, Math.round(box.width / stepSize)) : 1;
  return box.left + box.width / 2 - (visible % 2 === 0 ? stepSize / 2 : 0);
}

type UseInfiniteTrackOptions = {
  count: number;
  regionRef: RefObject<HTMLDivElement | null>;
  trackRef: RefObject<HTMLUListElement | null>;
  reduced: boolean;
  onStep?: (position: number) => void;
};

export function useInfiniteTrack({ count, regionRef, trackRef, reduced, onStep }: UseInfiniteTrackOptions) {
  const canLoop = count > 1;
  const indexRef = useRef(count);
  const glidingRef = useRef(false);
  const targetRef = useRef(0);
  const pendingRef = useRef<1 | -1 | 0>(0);

  const [active, setActive] = useState(count);
  const [looped, setLooped] = useState(false);

  const offset = looped ? 0 : count;

  const enableLoop = useCallback(() => {
    if (canLoop) setLooped(true);
  }, [canLoop]);

  useEffect(() => {
    const region = regionRef.current;
    if (!canLoop || looped || !region || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) startTransition(() => setLooped(true));
      },
      { rootMargin: LOOP_ROOT_MARGIN },
    );
    io.observe(region);
    return () => io.disconnect();
  }, [canLoop, looped, regionRef]);

  const goTo = useCallback(
    (index: number, behavior: ScrollBehavior) => {
      const track = trackRef.current;
      const card = track?.children[index];
      if (!track || !card) return;

      const cardBox = card.getBoundingClientRect();
      const shift = cardBox.left + cardBox.width / 2 - restingCentre(track);
      const left = Math.min(track.scrollWidth - track.clientWidth, Math.max(0, track.scrollLeft + shift));

      indexRef.current = index;
      glidingRef.current = behavior === 'smooth';
      targetRef.current = left;
      track.scrollTo({ left, behavior });
    },
    [trackRef],
  );

  const step = useCallback(
    (direction: 1 | -1) => {
      const track = trackRef.current;
      if (!track || !canLoop) return;

      let from = indexRef.current;
      if (from < count || from >= count * 2) {
        const copies = from < count ? 1 : -1;
        track.scrollTo({ left: track.scrollLeft + copies * count * cardStep(track), behavior: 'instant' });
        from += copies * count;
      }
      goTo(from + direction, reduced ? 'instant' : 'smooth');
      onStep?.((((from + direction) % count) + count) % count);
    },
    [canLoop, count, goTo, onStep, reduced, trackRef],
  );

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
    if (!track || !canLoop) return;

    let frame = 0;
    let settleTimer = 0;

    const measure = () => {
      const stepSize = cardStep(track);
      if (stepSize <= 0) return;

      const first = track.children[0].getBoundingClientRect();
      const shift = restingCentre(track) - (first.left + first.width / 2);
      const nearest =
        offset + Math.min(track.children.length - 1, Math.max(0, Math.round(shift / stepSize)));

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

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (looped) goTo(indexRef.current, 'instant');
          })
        : null;

    track.addEventListener('scroll', onScroll, { passive: true });
    if (canScrollEnd) track.addEventListener('scrollend', settle);
    resizeObserver?.observe(track);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('scrollend', settle);
      resizeObserver?.disconnect();
    };

  }, [canLoop, count, goTo, looped, offset, trackRef]);

  const goBy = useCallback(
    (direction: 1 | -1) => {
      if (!canLoop) return;
      if (looped) {
        step(direction);
        return;
      }
      pendingRef.current = direction;
      setLooped(true);
    },
    [canLoop, looped, step],
  );

  return { active, looped, offset, canLoop, enableLoop, goBy };
}
