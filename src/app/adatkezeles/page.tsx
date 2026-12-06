import type { Metadata } from 'next';
import { InfoCard } from '@/components/ui/InfoCard';
import { JsonLd } from '@/components/ui/JsonLd';
import { Numeral } from '@/components/ui/Numeral';
import { PageHeader } from '@/components/ui/PageHeader';
import { Reveal } from '@/components/ui/Reveal';
import { Section } from '@/components/ui/Section';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { privacy } from '@/content/pages/privacy';
import { buildPageJsonLd } from '@/lib/jsonld';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata('privacy');

const SECTIONS_HEADING_ID = 'adatkezeles-pontok';

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow={privacy.eyebrow} title={privacy.title} background="bg-prices-alt" />

      <Section>
        <div className="split-gap grid items-start lg:grid-cols-2">
          <Reveal className="lg:pt-6">
            <p className="prose-measure text-subtle">{privacy.lead}</p>
            <p className="mt-4 text-meta text-subtle">{privacy.updatedLabel}</p>
          </Reveal>

          <Reveal variant="right" index={1}>
            <div className="rounded-r-2xl border-l-[3px] border-gold bg-cream p-card">
              <h2 className="eyebrow">{privacy.controllerHeading}</h2>
              <ul className="mt-4 space-y-2 text-ui text-subtle">
                {privacy.controller.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section tone="cream">
        <Reveal>
          <SectionHeading align="left" id={SECTIONS_HEADING_ID} title={privacy.sectionsHeading} />
        </Reveal>

        <ol
          role="list"
          aria-labelledby={SECTIONS_HEADING_ID}
          className="section-body grid grid-cols-1 gap-grid md:grid-cols-2"
        >
          {privacy.sections.map((section, index) => (
            <InfoCard
              key={section.title}
              index={index % 2}
              marker={<Numeral value={index + 1} />}
              title={section.title}
              body={section.body}
            />
          ))}
        </ol>
      </Section>

      <JsonLd data={buildPageJsonLd('privacy')} />
    </>
  );
}
