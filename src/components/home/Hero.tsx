import { Phone } from 'lucide-react';
import { StarRating } from '@/components/home/StarRating';
import { Button } from '@/components/ui/Button';
import { Picture } from '@/components/ui/Picture';
import { home } from '@/content/pages/home';
import { reviewStats } from '@/content/reviews';
import { pageSeo } from '@/content/seo';
import { site } from '@/content/site';
import { ui } from '@/content/ui';

export function Hero() {
  return (
    <section className="tone-dark relative isolate flex min-h-[min(82svh,52rem)] items-center overflow-hidden sm:min-h-[min(88svh,54rem)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="h-full w-full animate-hero">
          <Picture slug="hero" alt="" priority sizes="100vw" className="h-full w-full object-cover" />
        </div>
        {/* On phones the copy spans the full width, including the bright right half of
            the photo, so the scrim stays dark across instead of fading out. */}
        <div className="absolute inset-0 bg-gradient-to-r from-ink-deep/92 via-ink-deep/85 to-ink-deep/78 sm:via-ink-deep/65 sm:to-ink-deep/25" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink-deep/75 to-transparent" />
      </div>

      <div className="container-page py-12 sm:py-24 lg:py-28">
        <div className="max-w-3xl">
          <p className="eyebrow">
            {site.legalName} · {home.hero.location}
          </p>

          <h1 className="mt-5 text-hero leading-[1.08] hyphens-none sm:mt-6">
            {home.heroQuote.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>

          <p className="mt-5 text-lead text-subtle sm:mt-6">
            {site.owner} · {site.ownerTitle}
          </p>

          <div className="mt-8 flex flex-col items-stretch gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Button
              href={`tel:${site.phoneHref}`}
              icon={<Phone strokeWidth={1.8} />}
              className="w-full sm:w-auto"
            >
              {ui.bookingCta}
            </Button>
            <Button href={pageSeo.prices.path} variant="outline" className="w-full sm:w-auto">
              {home.hero.secondaryCta}
            </Button>
          </div>

          {reviewStats.count > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:mt-10">
              <StarRating rating={reviewStats.average} />
              <p className="text-meta text-subtle">
                <span className="font-semibold text-cream-text">
                  {reviewStats.average.toLocaleString('hu-HU')} / 5
                </span>{' '}
                · {home.hero.ratingSuffix}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
