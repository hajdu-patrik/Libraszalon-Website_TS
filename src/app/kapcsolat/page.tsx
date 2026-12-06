import type { Metadata } from 'next';
import { Bus, ExternalLink, SquareParking } from 'lucide-react';
import { ContactDetails } from '@/components/contact/ContactDetails';
import { MapEmbed } from '@/components/contact/MapEmbed';
import { AppLink } from '@/components/ui/AppLink';
import { BookingActions } from '@/components/ui/BookingActions';
import { IconChip } from '@/components/ui/IconChip';
import { InfoCard } from '@/components/ui/InfoCard';
import { JsonLd } from '@/components/ui/JsonLd';
import { PageHeader } from '@/components/ui/PageHeader';
import { Reveal } from '@/components/ui/Reveal';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SmartLink } from '@/components/ui/SmartLink';
import { contact } from '@/content/pages/contact';
import { pageSeo } from '@/content/seo';
import { site } from '@/content/site';
import { booking } from '@/content/ui';
import { buildPageJsonLd } from '@/lib/jsonld';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata('contact');

/** The content layer names the icon; only the page knows about lucide-react. */
const DIRECTION_ICONS = { parking: SquareParking, transit: Bus } as const;

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow={contact.eyebrow} title={contact.title} background="service-aromatherapy" />

      <Section>
        <div className="split-gap grid items-start lg:grid-cols-[1fr_minmax(0,26rem)]">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow={contact.booking.eyebrow}
              title={contact.booking.heading}
            />

            <p className="prose-measure mt-6 text-subtle">
              {contact.booking.lead}
              <AppLink href={pageSeo.houseRules.path} className="link-inline">
                {contact.booking.rulesLabel}
              </AppLink>
              {contact.booking.body}
            </p>
            <p className="prose-measure mt-5 text-subtle">{booking.callBody}</p>

            <BookingActions className="mt-8 sm:mt-9" />
          </Reveal>

          <Reveal variant="right" index={1} className="lg:sticky lg:top-(--sticky-offset)">
            <ContactDetails />
          </Reveal>
        </div>
      </Section>

      <Section tone="dark" spacing="tight">
        <Reveal>
          <SectionHeading title={contact.promise.heading} lead={contact.promise.body} />
        </Reveal>
      </Section>

      <Section tone="cream" background="bg-prices-alt">
        <Reveal>
          <SectionHeading eyebrow={contact.directions.eyebrow} title={contact.directions.heading} />
        </Reveal>

        <div className="section-body grid grid-cols-[minmax(0,1fr)] gap-grid lg:grid-cols-2 lg:gap-16">
          <Reveal variant="left" className="flex h-full min-w-0 flex-col gap-3">
            <MapEmbed />
            <SmartLink
              href={site.social.googleMaps}
              className="link-arrow inline-flex min-h-11 items-center gap-2 self-start text-meta"
            >
              {contact.map.openLabel}
              <ExternalLink aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.8} />
            </SmartLink>
          </Reveal>

          <div className="grid grid-cols-1 gap-grid">
            {contact.directions.items.map((item, index) => {
              const Icon = DIRECTION_ICONS[item.icon];
              return (
                <InfoCard
                  key={item.title}
                  as="article"
                  variant="right"
                  index={index + 1}
                  marker={
                    <IconChip>
                      <Icon className="size-5" strokeWidth={1.8} />
                    </IconChip>
                  }
                  title={item.title}
                  body={item.body}
                />
              );
            })}
          </div>
        </div>
      </Section>

      <JsonLd data={buildPageJsonLd('contact')} />
    </>
  );
}
