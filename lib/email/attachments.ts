import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

const BLOCKED = new Set(['exe', 'bat', 'cmd', 'com', 'scr', 'msi', 'vbs', 'ps1', 'js', 'jar', 'dll', 'sh', 'hta']);

export function maxAttachmentBytes() {
  return Number(process.env.ATTACHMENT_MAX_BYTES || 15_728_640);
}

export function attachmentProblem(file: { name: string; size: number }) {
  if (file.size <= 0) return 'Choose a file to upload';
  if (file.size > maxAttachmentBytes()) return `${file.name} is larger than 15 MB`;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (BLOCKED.has(extension)) return `${file.name} cannot be uploaded`;
  return null;
}

export function safeFilename(name: string) {
  const base = name.split(/[/\\]/).pop() ?? 'file';
  const clean = base.replace(/[^\w.-]+/g, '-').replace(/^\.+/, '');
  return clean.slice(0, 120) || 'file';
}

export function filesFromForm(form: FormData) {
  return form.getAll('files').filter((item): item is File => item instanceof File && item.size > 0);
}

async function ensureBucket(admin: SupabaseClient) {
  const { data } = await admin.storage.listBuckets();
  if (data?.some((bucket) => bucket.name === 'attachments')) return;
  const { error } = await admin.storage.createBucket('attachments', { public: false, fileSizeLimit: maxAttachmentBytes() });
  if (error && !/already exists/i.test(error.message)) throw new Error(error.message);
}

export async function saveAttachments(admin: SupabaseClient, conversationId: string, messageId: string, files: File[]) {
  const problem = files.map(attachmentProblem).find(Boolean);
  if (problem) throw new Error(problem);
  if (files.length === 0) return [];
  await ensureBucket(admin);
  const stored: { filename: string; content: Buffer }[] = [];
  for (const file of files) {
    const filename = safeFilename(file.name);
    const path = `${conversationId}/${messageId}/${crypto.randomUUID()}-${filename}`;
    const content = Buffer.from(await file.arrayBuffer());
    const uploaded = await admin.storage.from('attachments').upload(path, content, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });
    if (uploaded.error) throw new Error(uploaded.error.message);
    const row = await admin.from('attachments').insert({
      message_id: messageId,
      filename,
      content_type: file.type || 'application/octet-stream',
      size_bytes: file.size,
      storage_path: path,
      status: 'stored',
    });
    if (row.error) throw new Error(row.error.message);
    stored.push({ filename, content });
  }
  return stored;
}
