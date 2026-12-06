import { GoldRule } from '@/components/ui/GoldRule';
import { Numeral } from '@/components/ui/Numeral';
import { Picture } from '@/components/ui/Picture';
import { Reveal } from '@/components/ui/Reveal';
import type { Service } from '@/content/services';

type ServiceCardProps = {
  service: Service;
  index: number;
};

/** Image and copy alternate sides on desktop, so the list reads as a zig-zag. */
export function ServiceCard({ service, index }: ServiceCardProps) {
  const flipped = index % 2 === 1;

  return (
    <article className="split-gap grid items-center lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Reveal variant={flipped ? 'right' : 'left'} className={flipped ? 'lg:order-2' : undefined}>
        <div className="card-interactive overflow-hidden rounded-3xl">
          <Picture
            slug={service.image}
            alt={service.alt}
            sizes={`(min-width: 1024px) ${flipped ? 663 : 473}px, (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)`}
            className="aspect-[3/2] w-full object-cover lg:aspect-[4/3]"
          />
        </div>
      </Reveal>

      <Reveal variant={flipped ? 'left' : 'right'} index={1}>
        <Numeral value={index + 1} className="text-[2.75rem] sm:text-[3.5rem]" />
        <h3 className="mt-3 max-w-xl text-h3 sm:mt-4">{service.title}</h3>
        <GoldRule className="mt-4 sm:mt-6" />
        <p className="prose-measure mt-4 text-subtle sm:mt-6">{service.body}</p>
      </Reveal>
    </article>
  );
}
