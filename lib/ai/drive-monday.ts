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

export function driveLoginReady() {
  return Boolean(process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim() && process.env.GOOGLE_DRIVE_CLIENT_ID?.trim());
}
