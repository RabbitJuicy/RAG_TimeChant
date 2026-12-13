import { existsSync } from 'node:fs';

export const DRIVE_PRODUCT_FOLDER_ID = '1kjSBae0f4Yl74tKmhLt4dMrYql4hZYEq';

const PROJECT_DOCS = ['01-project-overview', '02-technical-requirements', '03-design-requirements', 'progress'];

export function isHongKongMonday(now: Date) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Hong_Kong', weekday: 'short' }).format(now) === 'Mon';
}

export function isProductManual(name: string) {
  const normalized = name.trim().toLowerCase();
  if (!normalized || /juice/i.test(normalized)) return false;
  return !PROJECT_DOCS.some((doc) => normalized.includes(doc));
}

const READABLE_MANUAL = new Set(['application/vnd.google-apps.document', 'text/plain', 'text/markdown']);

export type DriveFileInfo = {
  id: string;
  name: string;
  modifiedTime: string;
  mimeType: string;
};

export type DriveMark = {
  id: string;
  name: string;
  modifiedTime: string;
  sourceId: string | null;
};

export function manualName(filename: string) {
  return filename.replace(/\.(md|txt)$/i, '').replace(/\s+/g, ' ').trim();
}

export function isReadableManual(file: { name: string; mimeType: string }) {
  return isProductManual(file.name) && READABLE_MANUAL.has(file.mimeType);
}

export function planDriveUpdate(files: DriveFileInfo[], saved: DriveMark[]) {
  const manuals = files.filter(isReadableManual);
  if (saved.length === 0) return { baseline: true as const, changed: [] as DriveFileInfo[], unchanged: manuals };
  const byId = new Map(saved.map((item) => [item.id, item]));
  const changed: DriveFileInfo[] = [];
  const unchanged: DriveFileInfo[] = [];
  for (const file of manuals) {
    const mark = byId.get(file.id);
    if (!mark || mark.modifiedTime !== file.modifiedTime) changed.push(file);
    else unchanged.push(file);
  }
  return { baseline: false as const, changed, unchanged };
}

export function matchSourceId(text: string, openings: { sourceId: string; opening: string }[]) {
  const haystack = text.replace(/\s+/g, ' ').toLowerCase();
  for (const item of openings) {
    const needle = item.opening.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 160);
    if (needle.length < 40) continue;
    if (haystack.includes(needle)) return item.sourceId;
  }
  return null;
}

export function driveLoginReady() {
  const file = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_FILE?.trim();
  if (file) return existsSync(file);
  if (process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON?.trim()) return true;
  return Boolean(
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim() &&
      process.env.GOOGLE_DRIVE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim(),
  );
}
