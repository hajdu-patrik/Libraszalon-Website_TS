import {
  FULL_CONTENT_STRATEGIES,
  MarkdownBuilder,
  SALON_SUMMARY_EN,
  SALON_SUMMARY_HU,
  appendFactsSection,
  appendNoticeSection,
  appendPagesIndexSection,
  appendPricesSection,
  appendWhenToUseSection,
} from '@/lib/markdown';
import { site } from '@/content/site';
import { absoluteUrl } from '@/lib/seo';

/**
 * /llms.txt (short guide) and /llms-full.txt (complete copy), in the llmstxt.org format.
 * Built from the same MarkdownBuilder & content modules as the pages so facts can never drift.
 */

export function buildLlmsTxt(): string {
  const doc = new MarkdownBuilder()
    .h1(site.legalName)
    .blockquote(SALON_SUMMARY_HU)
    .paragraph(SALON_SUMMARY_EN);

  appendNoticeSection(doc);
  appendWhenToUseSection(doc);
  appendFactsSection(doc);
  appendPricesSection(doc);
  appendPagesIndexSection(doc);

  doc.heading(2, 'Optional').bullets([
    `[Teljes szöveg egy fájlban](${absoluteUrl('/llms-full.txt')}): az oldalak tartalma, a házirend, az adatkezelés és a szolgáltatások leírása`,
    `[Agent Skills index](${absoluteUrl('/.well-known/agent-skills/index.json')}): gépi felfedezési index AI ügynököknek`,
    `[Salon Info Skill](${absoluteUrl('/.well-known/agent-skills/salon-info/SKILL.md')}): részletes használati útmutató AI asszisztenseknek`,
    `[Webhelytérkép](${absoluteUrl('/sitemap.xml')}): az összes oldal listája`,
  ]);

  return doc.build();
}

export function buildLlmsFullTxt(): string {
  const doc = new MarkdownBuilder()
    .h1(site.legalName)
    .blockquote(SALON_SUMMARY_HU)
    .paragraph(SALON_SUMMARY_EN);

  appendNoticeSection(doc);
  appendWhenToUseSection(doc);
  appendFactsSection(doc);
  appendPricesSection(doc);
  FULL_CONTENT_STRATEGIES.services(doc);
  FULL_CONTENT_STRATEGIES.about(doc);
  FULL_CONTENT_STRATEGIES.firstMassage(doc);
  FULL_CONTENT_STRATEGIES.houseRules(doc);
  FULL_CONTENT_STRATEGIES.privacy(doc);
  appendPagesIndexSection(doc);

  return doc.build();
}

export function textResponse(body: string, contentType = 'text/plain; charset=utf-8'): Response {
  return new Response(body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Robots-Tag': 'noindex',
    },
  });
}
