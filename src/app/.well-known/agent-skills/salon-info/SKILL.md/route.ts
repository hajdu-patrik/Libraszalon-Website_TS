import { SALON_INFO_SKILL } from '@/lib/agent-discovery';
import { textResponse } from '@/lib/llms';

export const dynamic = 'force-static';

export function GET(): Response {
  return textResponse(SALON_INFO_SKILL, 'text/markdown; charset=utf-8');
}
