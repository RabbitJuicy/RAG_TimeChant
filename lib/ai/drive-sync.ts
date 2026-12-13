import 'server-only';
import { listDriveFolder, readDriveText } from '@/lib/ai/drive-google';
import { KnowledgeError, addKnowledgeSource, deleteKnowledgeSource } from '@/lib/ai/knowledge';
import { driveLoginReady, isHongKongMonday, manualName, matchSourceId, planDriveUpdate, type DriveMark } from '@/lib/ai/drive-monday';
import { loadDriveMarks, saveDriveMarks } from '@/lib/ai/drive-state';
import { createAdminClient } from '@/lib/supabase/admin';

async function adminId() {
  const admin = createAdminClient();
  const { data } = await admin.from('profiles').select('id').eq('role', 'admin').eq('is_active', true).limit(1).maybeSingle();
  const id = data?.id as string | undefined;
  if (!id) throw new Error('No admin profile');
  return id;
}

async function openings() {
  const admin = createAdminClient();
  const { data, error } = await admin.from('knowledge_chunks').select('source_id, content').eq('chunk_index', 0);
  if (error) throw new Error('Could not load knowledge sources');
  return (data ?? []).map((row) => ({ sourceId: row.source_id as string, opening: row.content as string }));
}

async function removeSource(sourceId: string | null, name: string) {
  const admin = createAdminClient();
  if (sourceId) {
    try {
      await deleteKnowledgeSource(sourceId);
      return;
    } catch (error) {
      if (!(error instanceof KnowledgeError) || error.code !== 'not_found') throw error;
    }
  }
  const { data } = await admin.from('knowledge_sources').select('id').eq('name', name);
  for (const row of data ?? []) await deleteKnowledgeSource(row.id as string);
}

export async function syncDriveKnowledge(now = new Date()) {
  if (!driveLoginReady()) return { ok: false as const, error: 'Google Drive is not connected to the app' };
  const saved = await loadDriveMarks();
  if (saved.length > 0 && !isHongKongMonday(now)) return { ok: true as const, skipped: 'not_monday' as const };
  const files = await listDriveFolder();
  const plan = planDriveUpdate(files, saved);
  if (plan.baseline) {
    const known = await openings();
    const marks: DriveMark[] = [];
    for (const file of plan.unchanged) {
      const text = await readDriveText(file);
      marks.push({ id: file.id, name: file.name, modifiedTime: file.modifiedTime, sourceId: matchSourceId(text, known) });
    }
    await saveDriveMarks(marks);
    return { ok: true as const, baseline: true as const, recorded: marks.length, embedded: [] as string[] };
  }

  const createdBy = await adminId();
  const marks = new Map(saved.map((mark) => [mark.id, mark]));
  const embedded: string[] = [];
  const failed: string[] = [];
  for (const file of plan.changed) {
    const name = manualName(file.name);
    try {
      const text = await readDriveText(file);
      await removeSource(marks.get(file.id)?.sourceId ?? null, name);
      const created = await addKnowledgeSource({ name, text, createdBy });
      marks.set(file.id, { id: file.id, name: file.name, modifiedTime: file.modifiedTime, sourceId: created.id });
      embedded.push(name);
    } catch {
      failed.push(name);
    }
  }
  for (const file of plan.unchanged) {
    const previous = marks.get(file.id);
    marks.set(file.id, { id: file.id, name: file.name, modifiedTime: file.modifiedTime, sourceId: previous?.sourceId ?? null });
  }
  const currentIds = new Set([...plan.changed, ...plan.unchanged].map((file) => file.id));
  await saveDriveMarks([...marks.values()].filter((mark) => currentIds.has(mark.id) || failed.includes(manualName(mark.name))));
  if (failed.length > 0) return { ok: false as const, error: 'Some product manuals could not be embedded again', embedded, failed };
  return { ok: true as const, embedded, unchanged: plan.unchanged.length };
}
