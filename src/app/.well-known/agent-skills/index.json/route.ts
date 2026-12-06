import { skillsIndex } from '@/lib/agent-discovery';
import { textResponse } from '@/lib/llms';

export const dynamic = 'force-static';

export function GET(): Response {
  return textResponse(`${JSON.stringify(skillsIndex(), null, 2)}\n`, 'application/json; charset=utf-8');
}
