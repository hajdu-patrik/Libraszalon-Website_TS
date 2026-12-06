import { about } from '@/content/pages/about';
import { contact, getDirection } from '@/content/pages/contact';
import { firstMassage } from '@/content/pages/first-massage';
import { houseRules } from '@/content/pages/house-rules';
import { privacy } from '@/content/pages/privacy';
import { notice } from '@/content/notice';
import { prices } from '@/content/prices';
import { allPageKeys, allPageSeo, latestLastModified, pageSeo, type PageKey } from '@/content/seo';
import { services } from '@/content/services';
import { site } from '@/content/site';
import { booking } from '@/content/ui';
import { absoluteUrl } from '@/lib/seo';

/** Fluent Markdown document builder ensuring consistent headings, blank lines, and LF output. */
export class MarkdownBuilder {
  private readonly lines: string[] = [];

  h1(title: string): this {
    this.lines.push(`# ${title}`, '');
    return this;
  }

  blockquote(text: string): this {
    this.lines.push(`> ${text}`, '');
    return this;
  }

  heading(level: 2 | 3 | 4, title: string): this {
    this.lines.push(`${'#'.repeat(level)} ${title}`, '');
    return this;
  }

  paragraph(text: string): this {
    this.lines.push(text, '');
    return this;
  }

  paragraphs(items: readonly string[]): this {
    for (const item of items) this.lines.push(item, '');
    return this;
  }

  bullets(items: readonly string[]): this {
    for (const item of items) this.lines.push(`- ${item}`);
    this.lines.push('');
    return this;
  }

  numbered(items: readonly string[]): this {
    items.forEach((item, index) => this.lines.push(`${index + 1}. ${item}`));
    this.lines.push('');
    return this;
  }

  build(): string {
    return this.lines.join('\n').trimEnd() + '\n';
  }
}

export const SALON_SUMMARY_HU =
  `${site.legalName} ${site.address.district}ében, a ${site.address.postalCode} ${site.address.city}, ` +
  `${site.address.street}. szám alatt. ${site.owner}, ${site.ownerTitle} klasszikus ` +
  'svédmasszázst, köpölyös fascia mobilizációt, nyirokdrenázst és reflexzónákon alapuló ' +
  'talpmasszázst kínál. Időpontfoglalás telefonon.';

export const SALON_SUMMARY_EN =
  `English overview: ${site.legalName} is a medical massage studio in Budapest District II ` +
  `(${site.address.postalCode} ${site.address.city}, ${site.address.street}), run by certified ` +
  `medical masseuse ${site.owner}. Services include Swedish massage, cupping fascia mobilization, ` +
  'lymphatic drainage (stage I), and foot reflexology. Phone booking only; website language is Hungarian.';

export function appendNoticeSection(doc: MarkdownBuilder): void {
  doc.heading(2, 'Aktuális közlemény').paragraphs(notice.body);
}

export function appendWhenToUseSection(doc: MarkdownBuilder): void {
  doc
    .heading(2, 'Mikor használd ezt az oldalt / When to use this')
    .bullets([
      'Use when a user asks for massage therapy, Swedish massage, cupping fascia mobilization, lymphatic drainage (up to stage I), or foot reflexology in Budapest District II (Hidegkút / Pesthidegkút / Klebelsberg Kultúrkúria area).',
      'Use when looking up exact HUF prices, 60/90-minute session durations, mandatory 90-minute first-visit health assessment rules, cancellation fees (24-hour notice, 50% fee), accepted payments, parking, bus routes, or opening hours.',
      'Always mention the active capacity notice above before telling a new visitor to book: new clients and gift voucher sales are currently paused until further notice.',
      'Do not attempt online booking or form submission: appointments are taken by phone only (+36 30 853 2729), and only private-individual electronic invoices are issued (no corporate invoicing).',
      'Every HTML page on libraszalon.hu also returns clean Markdown when requested with `Accept: text/markdown`.',
    ]);
}

export function appendFactsSection(doc: MarkdownBuilder): void {
  const parking = getDirection('parking');
  const transit = getDirection('transit');

  doc.heading(2, 'Alapadatok').bullets([
    `Név: ${site.legalName} (${site.name})`,
    `Szakember: ${site.owner}, ${site.ownerTitle}`,
    `Cím: ${site.address.postalCode} ${site.address.city}, ${site.address.street}. (${contact.directions.eyebrow})`,
    `Telefon: ${site.phone}`,
    `E-mail: ${site.email}`,
    `Nyitvatartás: ${site.openingHoursDisplay}`,
    `Időpontfoglalás: telefonon. ${booking.callBody}`,
    `Parkolás: ${parking.title} — ${parking.body}`,
    `Tömegközlekedés: ${transit.body}`,
    `Fizetés: ${site.payment.summary}`,
    `Nyelv: ${site.languageName} (${site.bcp47})`,
    `Utolsó tartalmi frissítés: ${latestLastModified}`,
    `Facebook: ${site.social.facebook}`,
    `Google Térkép: ${site.social.googleMaps}`,
  ]);
}

export function appendPricesSection(doc: MarkdownBuilder): void {
  doc.heading(2, 'Szolgáltatások és árak').bullets(
    prices.map((item) => {
      const cleanPrice = item.price.replace(/\u00A0/g, ' ');
      const note = item.note ? ` ${item.note.replace(/\n/g, ' ')}` : '';
      return `${item.title} (${item.duration}): ${cleanPrice}.${note}`;
    }),
  );
}

export function appendPagesIndexSection(doc: MarkdownBuilder): void {
  doc.heading(2, 'Oldalak').bullets(
    allPageSeo.map((page) => `[${page.title}](${absoluteUrl(page.path)}): ${page.description}`),
  );
}

function appendServicesDetails(doc: MarkdownBuilder): void {
  doc.heading(2, 'A szolgáltatások leírása');
  for (const service of services) {
    doc.heading(3, service.title).paragraph(service.body);
  }
}

function appendAboutDetails(doc: MarkdownBuilder): void {
  doc
    .heading(2, `${about.title}: ${about.name}, ${site.ownerTitle}`)
    .paragraph(about.intro)
    .blockquote(`${about.quote.text} — ${about.quote.attribution}`)
    .paragraph(about.balance)
    .paragraph(about.closing);
}

function appendFirstMassageDetails(doc: MarkdownBuilder): void {
  doc
    .heading(2, firstMassage.title)
    .heading(3, firstMassage.assessment.heading)
    .paragraph(firstMassage.assessment.body)
    .heading(3, firstMassage.sensitiveSkin.heading)
    .paragraph(firstMassage.sensitiveSkin.body)
    .heading(3, firstMassage.tips.heading)
    .numbered(firstMassage.tips.items);
}

function appendHouseRulesDetails(doc: MarkdownBuilder): void {
  doc
    .heading(2, pageSeo.houseRules.title)
    .paragraph(houseRules.intro)
    .heading(3, houseRules.scope.heading)
    .paragraph(houseRules.scope.body)
    .heading(3, houseRules.rulesHeading);

  for (const rule of houseRules.rules) {
    doc.heading(4, rule.question).paragraph(rule.text);
  }
}

function appendContactDetails(doc: MarkdownBuilder): void {
  doc
    .heading(2, contact.booking.heading)
    .paragraph(`${contact.booking.lead}${contact.booking.rulesLabel}${contact.booking.body}`)
    .paragraph(booking.callBody)
    .heading(3, contact.promise.heading)
    .paragraph(contact.promise.body);
  appendFactsSection(doc);
}

function appendPrivacyDetails(doc: MarkdownBuilder): void {
  doc
    .heading(2, privacy.title)
    .paragraph(privacy.lead)
    .heading(3, privacy.controllerHeading)
    .bullets(privacy.controller);

  for (const section of privacy.sections) {
    doc.heading(3, section.title).paragraph(section.body);
  }
  doc.paragraph(privacy.updatedLabel);
}

/** Strategy Registry mapping every registered page to its canonical Markdown renderer. */
export const PAGE_MARKDOWN_STRATEGIES: Record<PageKey, (doc: MarkdownBuilder) => void> = {
  home(doc) {
    doc.h1(site.legalName).blockquote(SALON_SUMMARY_HU).paragraph(SALON_SUMMARY_EN);
    appendNoticeSection(doc);
    appendWhenToUseSection(doc);
    appendServicesDetails(doc);
    appendPricesSection(doc);
    appendFactsSection(doc);
    appendPagesIndexSection(doc);
    doc.heading(2, 'Agent & gépi források').bullets([
      `[llms.txt](${absoluteUrl('/llms.txt')}): tömör összefoglaló AI ügynököknek`,
      `[llms-full.txt](${absoluteUrl('/llms-full.txt')}): teljes szöveges tartalom egy fájlban`,
      `[Webhelytérkép](${absoluteUrl('/sitemap.xml')}): az összes oldal listája`,
      `[Agent Skills](${absoluteUrl('/.well-known/agent-skills/index.json')}): gépi használati útmutató`,
    ]);
  },
  about(doc) {
    doc.h1(`${about.title} — ${site.legalName}`).blockquote(pageSeo.about.description);
    appendAboutDetails(doc);
    doc.paragraph(`Forrás oldal: ${absoluteUrl(pageSeo.about.path)}`);
  },
  prices(doc) {
    doc.h1(`${pageSeo.prices.title} — ${site.legalName}`).blockquote(pageSeo.prices.description);
    appendNoticeSection(doc);
    appendPricesSection(doc);
    doc.paragraph(
      `Részletek az első alkalomról: [${firstMassage.title}](${absoluteUrl(pageSeo.firstMassage.path)})`,
    );
    doc.paragraph(`Forrás oldal: ${absoluteUrl(pageSeo.prices.path)}`);
  },
  firstMassage(doc) {
    doc.h1(`${firstMassage.title} — ${site.legalName}`).blockquote(pageSeo.firstMassage.description);
    appendFirstMassageDetails(doc);
    doc.paragraph(`Forrás oldal: ${absoluteUrl(pageSeo.firstMassage.path)}`);
  },
  houseRules(doc) {
    doc.h1(`${pageSeo.houseRules.title} — ${site.legalName}`).blockquote(pageSeo.houseRules.description);
    appendHouseRulesDetails(doc);
    doc.paragraph(`Forrás oldal: ${absoluteUrl(pageSeo.houseRules.path)}`);
  },
  contact(doc) {
    doc.h1(`${contact.title} — ${site.legalName}`).blockquote(pageSeo.contact.description);
    appendNoticeSection(doc);
    appendContactDetails(doc);
    doc.paragraph(`Forrás oldal: ${absoluteUrl(pageSeo.contact.path)}`);
  },
  privacy(doc) {
    doc.h1(`${privacy.title} — ${site.legalName}`).blockquote(pageSeo.privacy.description);
    appendPrivacyDetails(doc);
    doc.paragraph(`Forrás oldal: ${absoluteUrl(pageSeo.privacy.path)}`);
  },
};

export const FULL_CONTENT_STRATEGIES = {
  services: appendServicesDetails,
  about: appendAboutDetails,
  firstMassage: appendFirstMassageDetails,
  houseRules: appendHouseRulesDetails,
  privacy: appendPrivacyDetails,
} as const;

const PATH_TO_KEY = new Map<string, PageKey>(
  allPageKeys.map((key) => [pageSeo[key].path, key]),
);

const ALIAS_PATH_TO_KEY = new Map<string, PageKey>([
  ['/about/', 'about'],
  ['/contact/', 'contact'],
  ['/privacy/', 'privacy'],
  ['/privacy-policy/', 'privacy'],
  ['/adatvedelem/', 'privacy'],
]);

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const collapsed = pathname.replace(/\/+/g, '/');
  return collapsed.endsWith('/') ? collapsed : `${collapsed}/`;
}

export type MarkdownPageResult =
  | { status: 200; canonicalPath: string; body: string }
  | { status: 404; body: string };

export function renderMarkdownPage(pathname: string): MarkdownPageResult {
  const normalized = normalizePath(pathname);
  const key = PATH_TO_KEY.get(normalized) ?? ALIAS_PATH_TO_KEY.get(normalized);

  if (key) {
    const doc = new MarkdownBuilder();
    PAGE_MARKDOWN_STRATEGIES[key](doc);
    return { status: 200, canonicalPath: pageSeo[key].path, body: doc.build() };
  }

  const doc = new MarkdownBuilder()
    .h1('404 — A keresett oldal nem található / Page Not Found')
    .paragraph(
      `A megadott útvonal (\`${pathname}\`) nem létezik a ${site.legalName} (${site.url}) weboldalán. ` +
        `The requested path (\`${pathname}\`) was not found on ${site.url}.`,
    )
    .heading(2, 'Hasznos hivatkozások / Useful Links')
    .bullets([
      `[llms.txt](${absoluteUrl('/llms.txt')}): tömör összefoglaló AI ügynököknek / concise AI agent guide`,
      `[llms-full.txt](${absoluteUrl('/llms-full.txt')}): teljes tartalom Markdownban / full site content`,
      `[sitemap.xml](${absoluteUrl('/sitemap.xml')}): teljes webhelytérkép / XML sitemap`,
      ...allPageSeo.map((page) => `[${page.title}](${absoluteUrl(page.path)}): ${page.description}`),
    ]);

  return { status: 404, body: doc.build() };
}
