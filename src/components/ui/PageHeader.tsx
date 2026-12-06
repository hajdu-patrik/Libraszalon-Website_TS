import { GoldRule } from '@/components/ui/GoldRule';
import { Picture } from '@/components/ui/Picture';
import type { ImageSlug } from '@/lib/images';

type PageHeaderProps = {
  title: string;
  eyebrow?: string;
  background: ImageSlug;
  /** False when another image on the page is the one to fetch first (the about page's
   *  portrait): the header photo still loads eagerly but without the high priority. */
  lcp?: boolean;
};

export function PageHeader({ title, eyebrow, background, lcp = true }: PageHeaderProps) {
  return (
    <header className="tone-dark relative isolate flex min-h-56 items-end overflow-hidden sm:min-h-88 lg:min-h-104">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <Picture
          slug={background}
          alt=""
          priority={lcp}
          loading="eager"
          sizes="100vw"
          className="h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-ink-deep/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/95 via-ink-deep/65 to-ink-deep/45" />
      </div>

      <div className="container-page pt-16 pb-9 sm:pt-32 sm:pb-14">
        <div className="animate-enter">
          {eyebrow && <p className="eyebrow mb-3 sm:mb-4">{eyebrow}</p>}
          <h1 className="max-w-3xl text-h1 hyphens-none">{title}</h1>
          <GoldRule className="mt-5 sm:mt-6" />
        </div>
      </div>
    </header>
  );
}
