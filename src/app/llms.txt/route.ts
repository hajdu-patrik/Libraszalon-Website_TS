import { buildLlmsTxt } from '@/lib/llms';

export const dynamic = 'force-static';

/** Exported to out/llms.txt at build time; vercel.json sets its Content-Type and cache. */
export function GET() {
  return new Response(buildLlmsTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
