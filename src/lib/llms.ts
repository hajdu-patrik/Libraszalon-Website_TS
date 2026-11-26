import { about } from '@/content/pages/about';
import { contact } from '@/content/pages/contact';
import { firstMassage } from '@/content/pages/first-massage';
import { houseRules } from '@/content/pages/house-rules';
import { notice } from '@/content/notice';
import { prices } from '@/content/prices';
import { allPageSeo, pageSeo } from '@/content/seo';
import { services } from '@/content/services';
import { site } from '@/content/site';
import { booking } from '@/content/ui';
import { absoluteUrl } from '@/lib/seo';

/**
 * /llms.txt (a short guide) and /llms-full.txt (the same facts plus the long-form copy),
 * in the llmstxt.org format, for AI answer engines. Both are generated from the content
 * layer at build time, so prices, hours and contact details here can never drift from
 * the pages. Hungarian, like the site.
 */

const NAME = site.legalName;

const SUMMARY =
  `${NAME} Budapest II. kerületében, a ${site.address.postalCode} ${site.address.city}, ` +
  `${site.address.street}. szám alatt. ${site.owner}, ${site.ownerTitle} klasszikus ` +
  'svédmasszázst, köpölyös fascia mobilizációt, nyirokdrenázst és reflexzónákon alapuló ' +
  'talpmasszázst kínál. Időpontfoglalás telefonon.';

/** The salon's own notice, so an assistant does not send anyone to book without knowing it. */
function noticeSection(): string[] {
  return ['## Aktuális közlemény', '', ...notice.body.flatMap((paragraph) => [paragraph, ''])];
}

function factsSection(): string[] {
  const parking = contact.directions.items[0];
  const transit = contact.directions.items[1];

  return [
    '## Alapadatok',
    '',
    `- Név: ${NAME} (${site.name})`,
    `- Szakember: ${site.owner}, ${site.ownerTitle}`,
    `- Cím: ${site.address.postalCode} ${site.address.city}, ${site.address.street}. (${contact.directions.eyebrow})`,
    `- Telefon: ${site.phone}`,
    `- E-mail: ${site.email}`,
    `- Nyitvatartás: ${site.openingHoursDisplay}`,
    `- Időpontfoglalás: telefonon. ${booking.callBody}`,
    `- Parkolás: ${parking.title}, ${parking.body}`,
    `- Tömegközlekedés: ${transit.body}`,
    '- Fizetés: készpénz, OTP SZÉP Kártya (bérlet nem vásárolható vele), azonnali átutalás',
    "- Nyelv: magyar",
    `- Facebook: ${site.social.facebook}`,
    `- Térkép: ${site.social.googleMaps}`,
    '',
  ];
}

function priceSection(): string[] {
  return [
    '## Szolgáltatások és árak',
    '',
    ...prices.map((item) => {
      const note = item.note ? ` ${item.note.replace(/\n/g, ' ')}` : '';
      return `- ${item.title} (${item.duration}): ${item.price}.${note}`;
    }),
    '',
  ];
}

function pagesSection(): string[] {
  return [
    '## Oldalak',
    '',
    ...allPageSeo.map((page) => `- [${page.title}](${absoluteUrl(page.path)}): ${page.description}`),
    '',
  ];
}

export function buildLlmsTxt(): string {
  return [
    `# ${NAME}`,
    '',
    `> ${SUMMARY}`,
    '',
    ...noticeSection(),
    ...factsSection(),
    ...priceSection(),
    ...pagesSection(),
    '## Optional',
    '',
    `- [Teljes szöveg egy fájlban](${absoluteUrl('/llms-full.txt')}): az oldalak tartalma, a házirend és a szolgáltatások leírása`,
    `- [Webhelytérkép](${absoluteUrl('/sitemap.xml')}): az összes oldal listája`,
    '',
  ].join('\n');
}

export function buildLlmsFullTxt(): string {
  const serviceDetails = [
    '## A szolgáltatások leírása',
    '',
    ...services.flatMap((service) => [`### ${service.title}`, '', service.body, '']),
  ];

  const aboutSection = [
    `## ${about.title}: ${about.name}, ${site.ownerTitle}`,
    '',
    about.intro,
    '',
    about.balance,
    '',
  ];

  const firstVisit = [
    `## ${firstMassage.title}`,
    '',
    `### ${firstMassage.assessment.heading}`,
    '',
    firstMassage.assessment.body,
    '',
    `### ${firstMassage.sensitiveSkin.heading}`,
    '',
    firstMassage.sensitiveSkin.body,
    '',
    `### ${firstMassage.tips.heading}`,
    '',
    ...firstMassage.tips.items.map((tip) => `- ${tip}`),
    '',
  ];

  const rules = [
    `## ${pageSeo.houseRules.title}`,
    '',
    houseRules.intro,
    '',
    `### ${houseRules.scope.heading}`,
    '',
    houseRules.scope.body,
    '',
    `### ${houseRules.rulesHeading}`,
    '',
    ...houseRules.rules.flatMap((rule) => [`#### ${rule.question}`, '', rule.text, '']),
  ];

  return [
    `# ${NAME}`,
    '',
    `> ${SUMMARY}`,
    '',
    ...noticeSection(),
    ...factsSection(),
    ...priceSection(),
    ...serviceDetails,
    ...aboutSection,
    ...firstVisit,
    ...rules,
    ...pagesSection(),
  ].join('\n');
}
