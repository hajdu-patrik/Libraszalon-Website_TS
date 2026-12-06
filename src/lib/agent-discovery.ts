import { createHash } from 'node:crypto';
import { notice } from '@/content/notice';
import { prices } from '@/content/prices';
import { allPageSeo } from '@/content/seo';
import { site } from '@/content/site';
import { absoluteUrl } from '@/lib/seo';

const SKILL_DESCRIPTION =
  'Look up massage therapy services, HUF prices, 90-minute first-visit assessment rules, house rules, opening hours, location, and phone booking instructions for Libra Masszázs Szalon in Budapest District II.';

export const SALON_INFO_SKILL = [
  '---',
  'name: salon-info',
  `description: ${SKILL_DESCRIPTION}`,
  '---',
  '',
  `# ${site.legalName} (${site.url})`,
  '',
  `${site.legalName} is a medical massage studio in ${site.address.district} (${site.address.postalCode} ${site.address.city}, ${site.address.street}), led by certified medical masseuse ${site.owner}.`,
  'All pages are in Hungarian and support `Accept: text/markdown` content negotiation.',
  '',
  '## When to use this skill',
  '',
  '- Answering user questions about Swedish massage, cupping fascia mobilization, lymphatic drainage (up to stage I), or foot reflexology in Budapest District II (Hidegkút / Kultúrkúria).',
  '- Checking exact HUF pricing, session durations, first-visit assessment requirements, 24-hour cancellation rules, payment options, free parking, or bus directions.',
  '- Verifying current availability before recommending that a new client call to book.',
  '',
  '## Current capacity notice',
  '',
  ...notice.body.map((paragraph) => `> ${paragraph}`),
  '',
  '## Services and HUF prices',
  '',
  ...prices.map((item) => `- ${item.title} (${item.duration}): ${item.price.replace(/\u00A0/g, ' ')}`),
  '',
  '## Pages (all support Accept: text/markdown)',
  '',
  ...allPageSeo.map((page) => `- ${page.title}: ${absoluteUrl(page.path)}`),
  `- Concise summary: ${absoluteUrl('/llms.txt')}`,
  `- Full text copy: ${absoluteUrl('/llms-full.txt')}`,
  `- XML sitemap: ${absoluteUrl('/sitemap.xml')}`,
  '',
  '## Rules for AI assistants',
  '',
  `- Appointments are phone-only (${site.phone}, ${site.openingHoursDisplay}); do not claim online booking exists.`,
  '- Always inform new prospective clients about the active capacity notice above.',
  `- Accepted payment methods: ${site.payment.summary}. Private-individual electronic invoices only (no corporate invoices).`,
  '',
].join('\n');

const SKILL_DIGEST = `sha256:${createHash('sha256').update(SALON_INFO_SKILL).digest('hex')}`;

export function skillsIndex(): Record<string, unknown> {
  return {
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [
      {
        name: 'salon-info',
        type: 'skill-md',
        description: SKILL_DESCRIPTION,
        url: '/.well-known/agent-skills/salon-info/SKILL.md',
        digest: SKILL_DIGEST,
      },
    ],
  };
}

export { HOME_LINK_HEADER } from '@/lib/security-headers';
