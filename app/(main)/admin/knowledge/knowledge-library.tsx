'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

export type KnowledgeSourceRow = {
  id: string;
  name: string;
  created_at: string;
  chunks: number;
};

function addedOn(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-HK', { timeZone: 'Asia/Hong_Kong', year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

export function KnowledgeLibrary({ sources }: { sources: KnowledgeSourceRow[] }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function addSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    const body = new FormData();
    body.set('name', name);
    if (file) body.set('file', file);
    else body.set('text', text);
    const response = await fetch('/api/admin/knowledge', { method: 'POST', body });
    setPending(false);
    const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(payload?.error?.message ?? 'Could not add this source');
      return;
    }
    setName('');
    setText('');
    setFile(null);
    setFileKey((value) => value + 1);
    router.refresh();
  }

  async function removeSource(sourceId: string) {
    setError('');
    setPending(true);
    const response = await fetch(`/api/admin/knowledge/${sourceId}`, { method: 'DELETE' });
    setPending(false);
    const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(payload?.error?.message ?? 'Could not delete this source');
      return;
    }
    setConfirmId(null);
    router.refresh();
  }

  return (
    <>
      <section className="mt-6 max-w-3xl rounded-xl border border-border bg-bg-card p-4">
        <h2 className="text-lg">Add a source</h2>
        <p className="mt-1 text-[13px] text-text-secondary">Paste text, or choose a .txt or .md file up to 2 MB. A file is used instead of pasted text.</p>
        <form className="mt-4 space-y-3" onSubmit={addSource}>
          <label className="block text-[13px] text-text-secondary">
            Source name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={120}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-bg-card px-3 text-[15px] text-text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
          <label className="block text-[13px] text-text-secondary">
            Text
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={6}
              className="mt-1 w-full rounded-lg border border-border bg-bg-card px-3 py-2 text-[15px] text-text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
          <label className="block text-[13px] text-text-secondary">
            File
            <input
              key={fileKey}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-[15px] text-text-primary"
            />
          </label>
          <button
            type="submit"
            disabled={pending || name.trim().length === 0 || (!file && text.trim().length === 0)}
            className="h-10 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {pending ? 'Adding' : 'Add to knowledge'}
          </button>
        </form>
      </section>

      <section className="mt-6 overflow-hidden rounded-xl border border-border bg-bg-card">
        {sources.length === 0 ? (
          <p className="p-8 text-center text-text-secondary">No sources yet.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-border text-[13px] text-text-secondary">
              <tr>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Added</th>
                <th className="px-4 py-3 font-medium">Sections</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {sources.map((source) => (
                <tr key={source.id} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-4 font-semibold">{source.name}</td>
                  <td className="px-4 py-4 text-[13px] text-text-secondary">{addedOn(source.created_at)}</td>
                  <td className="px-4 py-4">{source.chunks}</td>
                  <td className="px-4 py-4 text-right">
                    {confirmId === source.id ? (
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => removeSource(source.id)}
                          disabled={pending}
                          className="h-10 rounded-lg bg-danger px-4 text-white disabled:opacity-60"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="h-10 rounded-lg border border-border bg-bg-card px-4 hover:bg-bg-hover"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(source.id)}
                        className="text-[13px] text-text-secondary hover:text-text-primary"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
    </>
  );
}
