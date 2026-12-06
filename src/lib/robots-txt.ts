import { absoluteUrl } from '@/lib/seo';

/** Search and AI crawlers named explicitly so crawlers that ignore `*` when a named
 *  group exists see the same open policy. All three content signals are allowed so
 *  the salon is found and quoted accurately in search and AI answers. */
export const AI_USER_AGENTS: readonly string[] = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
  'Bingbot',
  'DuckAssistBot',
  'Amazonbot',
  'MistralAI-User',
  'Meta-ExternalAgent',
  'Meta-ExternalFetcher',
  'CCBot',
];

export const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes';

export function buildRobotsTxt(): string {
  const groups = [['*'], AI_USER_AGENTS].map((agents) =>
    [...agents.map((ua) => `User-Agent: ${ua}`), `Content-Signal: ${CONTENT_SIGNAL}`, 'Allow: /'].join('\n'),
  );

  return [
    '# Content signals (https://contentsignals.org): search = shown in search results, ai-input = used in an AI answer, ai-train = used to train a model.',
    '',
    groups.join('\n\n'),
    '',
    `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    '',
  ].join('\n');
}
