import { timingSafeEqual } from 'node:crypto';
import { DRIVE_PRODUCT_FOLDER_ID, driveLoginReady, isHongKongMonday } from '@/lib/ai/drive-monday';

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
  if (!isHongKongMonday(new Date())) {
    return Response.json({ ok: true, skipped: 'not_monday', folder: DRIVE_PRODUCT_FOLDER_ID });
  }
  if (!driveLoginReady()) {
    return Response.json(
      { error: 'Google Drive is not connected to the app, so the Monday product-manual check cannot read the folder' },
      { status: 503 },
    );
  }
  return Response.json(
    { error: 'The Monday product-manual update is connected, but reading changed files is not finished' },
    { status: 503 },
  );
}
