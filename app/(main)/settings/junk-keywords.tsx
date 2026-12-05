'use client';

import { useState } from 'react';

export function JunkKeywords({ initialKeywords }: { initialKeywords: string[] }) {
  const [keywords, setKeywords] = useState(initialKeywords);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function change(action: 'add' | 'remove', keyword: string) {
    setError('');
    setPending(true);
    const response = await fetch('/api/admin/junk-keywords', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, keyword }),
    });
    setPending(false);
    const payload = (await response.json().catch(() => null)) as { keywords?: string[]; error?: { message?: string } } | null;
    if (!response.ok || !payload?.keywords) {
      setError(payload?.error?.message ?? 'Could not save the keyword');
      return;
    }
    setKeywords(payload.keywords);
    if (action === 'add') setDraft('');
  }

  return (
    <section className="mt-6 rounded-xl border border-border bg-bg-card p-4">
      <h2 className="text-lg">Junk keywords</h2>
      <p className="mt-1 text-[13px] text-text-secondary">
        If a new email contains any of these words, it will not enter the inbox.
      </p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void change('add', draft);
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add a keyword"
          className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-bg-card px-3 text-[15px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        <button
          type="submit"
          disabled={pending || draft.trim().length === 0}
          className="h-10 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover disabled:opacity-60"
        >
          Add
        </button>
      </form>
      {keywords.length === 0 ? <p className="mt-3 text-[13px] text-text-secondary">No keywords yet.</p> : null}
      <ul className="mt-3 space-y-2">
        {keywords.map((keyword) => (
          <li key={keyword} className="flex items-center justify-between gap-3 text-[15px]">
            <span>{keyword}</span>
            <button
              type="button"
              onClick={() => change('remove', keyword)}
              disabled={pending}
              className="text-[13px] text-text-secondary hover:text-text-primary disabled:opacity-60"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
    </section>
  );
}
