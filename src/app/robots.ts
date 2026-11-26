import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';

export const dynamic = 'force-static';

/** Search and AI crawlers named one by one. The "*" group alone already allows them all;
 *  listing them says so explicitly (some crawlers and audit tools look for their own
 *  group) and keeps the intent visible if the "*" rules are ever tightened. Training
 *  crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot) are allowed
 *  as well: the goal is for the salon to be found and quoted correctly in AI answers. */
const AI_CRAWLERS = [
  // OpenAI: training, search index, user-initiated fetches
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  // Anthropic
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  // Perplexity
  'PerplexityBot',
  'Perplexity-User',
  // Google's AI training/grounding control token, Apple's, Bing's, DuckDuckGo's, Amazon's
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
  'Bingbot',
  'DuckAssistBot',
  'Amazonbot',
  // Meta and Common Crawl, whose corpora feed many models
  'Meta-ExternalAgent',
  'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      { userAgent: AI_CRAWLERS, allow: '/' },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
