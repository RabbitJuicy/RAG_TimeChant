import { timingSafeEqual } from 'node:crypto';
import { syncDriveKnowledge } from '@/lib/ai/drive-sync';

export const runtime = 'nodejs';

function authorized(header: string, secret: string) {
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export async function POST(request: Request) {
  const secret = process.env.JOBS_SECRET?.trim();
  if (!secret) return Response.json({ error: 'Jobs are not configured' }, { status: 503 });
  if (!authorized(request.headers.get('authorization') ?? '', secret)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const result = await syncDriveKnowledge();
  if (!result.ok) return Response.json({ error: result.error }, { status: 503 });
  return Response.json(result);
}
