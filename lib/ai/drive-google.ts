import 'server-only';
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DRIVE_PRODUCT_FOLDER_ID, type DriveFileInfo } from '@/lib/ai/drive-monday';

type ServiceAccount = { client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  const inline = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON?.trim();
  const file = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_FILE?.trim();
  const raw = inline || (file ? readFileSync(file, 'utf8') : '');
  if (!raw) return null;
  const parsed = JSON.parse(raw) as Partial<ServiceAccount>;
  if (!parsed.client_email || !parsed.private_key) return null;
  return { client_email: parsed.client_email, private_key: parsed.private_key };
}

function serviceToken(account: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/drive.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  ).toString('base64url');
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const assertion = `${header}.${claim}.${signer.sign(account.private_key).toString('base64url')}`;
  return fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
}

async function refreshToken() {
  return fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_DRIVE_CLIENT_ID ?? '',
      client_secret: process.env.GOOGLE_DRIVE_CLIENT_SECRET ?? '',
      refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN ?? '',
      grant_type: 'refresh_token',
    }),
  });
}

export async function driveAccessToken() {
  const account = serviceAccount();
  const response = account ? await serviceToken(account) : await refreshToken();
  const payload = (await response.json().catch(() => null)) as { access_token?: string } | null;
  if (!response.ok || !payload?.access_token) throw new Error('Google Drive login was refused');
  return payload.access_token;
}

export async function listDriveFolder(): Promise<DriveFileInfo[]> {
  const token = await driveAccessToken();
  const files: DriveFileInfo[] = [];
  let pageToken = '';
  do {
    const url = new URL('https://www.googleapis.com/drive/v3/files');
    url.searchParams.set('q', `'${DRIVE_PRODUCT_FOLDER_ID}' in parents and trashed = false`);
    url.searchParams.set('fields', 'nextPageToken,files(id,name,mimeType,modifiedTime)');
    url.searchParams.set('pageSize', '100');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const payload = (await response.json().catch(() => null)) as { files?: DriveFileInfo[]; nextPageToken?: string } | null;
    if (!response.ok || !payload?.files) throw new Error('Could not read the Google Drive folder');
    files.push(...payload.files);
    pageToken = payload.nextPageToken ?? '';
  } while (pageToken);
  return files;
}

export async function readDriveText(file: DriveFileInfo, token = '') {
  const access = token || (await driveAccessToken());
  const url =
    file.mimeType === 'application/vnd.google-apps.document'
      ? `https://www.googleapis.com/drive/v3/files/${file.id}/export?mimeType=text/plain`
      : `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${access}` } });
  if (!response.ok) throw new Error(`Could not read ${file.name}`);
  return response.text();
}
