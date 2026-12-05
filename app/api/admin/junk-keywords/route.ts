import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { listJunkKeywords, nextKeywordList, saveJunkKeywords } from '@/lib/email/junk-store';

export const runtime = 'nodejs';

const Body = z.object({
  action: z.enum(['add', 'remove']),
  keyword: z.string(),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const input = Body.parse(await request.json());
    const current = await listJunkKeywords();
    if (input.action === 'remove') {
      const keyword = input.keyword.trim().toLowerCase();
      await saveJunkKeywords(current.filter((item) => item !== keyword));
      return Response.json({ keywords: current.filter((item) => item !== keyword) });
    }
    const next = nextKeywordList(current, input.keyword);
    if (next.error) return apiError('validation', next.error, 400);
    await saveJunkKeywords(next.keywords);
    return Response.json({ keywords: next.keywords });
  } catch (error) {
    return toErrorResponse(error);
  }
}
