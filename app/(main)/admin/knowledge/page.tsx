import { redirect } from 'next/navigation';
import { KnowledgeLibrary, type KnowledgeSourceRow } from '@/app/(main)/admin/knowledge/knowledge-library';
import { driveLoginReady } from '@/lib/ai/drive-monday';
import { listKnowledgeSources } from '@/lib/ai/knowledge';
import { requirePageUser } from '@/lib/auth';

export default async function KnowledgePage() {
  const profile = await requirePageUser();
  if (profile.role !== 'admin') redirect('/dashboard');
  const sources = (await listKnowledgeSources()) as KnowledgeSourceRow[];

  return (
    <div className="overflow-y-auto px-6 py-6">
      <h1 className="text-2xl">Knowledge</h1>
      <p className="mt-2 max-w-3xl text-[13px] text-text-secondary">
        Product manuals the reply draft can search. Project documents named 01, 02, 03, or PROGRESS stay out of this list.{' '}
        {driveLoginReady()
          ? 'Monday Drive check is connected. A manual is embedded again only after it changes.'
          : 'Monday Drive check is not connected yet.'}
      </p>
      <KnowledgeLibrary sources={sources} />
    </div>
  );
}
