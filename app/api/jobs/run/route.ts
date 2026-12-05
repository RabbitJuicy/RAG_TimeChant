import { timingSafeEqual } from 'node:crypto';
import { runJobs } from '@/lib/jobs/run';

export const runtime = 'nodejs';
export const maxDuration = 60;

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
  try {
    const processed = await runJobs();
    return Response.json({ ok: true, processed });
  } catch {
    return Response.json({ error: 'Could not run jobs' }, { status: 500 });
  }
}
