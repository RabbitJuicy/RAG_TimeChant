'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

function AiDraftIcon() {
  return (
    <img src="/ai-draft-icon.png" alt="" width={28} height={29} className="h-7 w-auto shrink-0" />
  );
}

export function ReplyComposer({
  conversationId,
  initialDraft,
  ragReady,
}: {
  conversationId: string;
  initialDraft: string;
  ragReady: boolean;
}) {
  const router = useRouter();
  const [body, setBody] = useState(initialDraft);
  const [note, setNote] = useState(ragReady ? '' : 'RAG is not connected yet. Write the reply yourself, then press Send.');
  const [error, setError] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [instruction, setInstruction] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [insertMode, setInsertMode] = useState<'append' | 'replace'>('append');
  const [writing, setWriting] = useState(false);

  useEffect(() => {
    if (!ragReady || initialDraft) return;
    let cancelled = false;
    setDrafting(true);
    fetch(`/api/conversations/${conversationId}/draft`, { method: 'POST' })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as { draft?: string; error?: { message?: string } } | null;
        if (cancelled) return;
        if (!response.ok || !payload?.draft) {
          setNote(payload?.error?.message ?? 'RAG could not write a draft. Write the reply yourself.');
          return;
        }
        setBody(payload.draft);
        setNote('RAG draft is ready. Read it, edit it if needed, then press Send. Nothing is sent until you do.');
        router.refresh();
      })
      .finally(() => {
        if (!cancelled) setDrafting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId, initialDraft, ragReady, router]);

  async function writeSuggestion() {
    setError('');
    setWriting(true);
    const response = await fetch(`/api/conversations/${conversationId}/drafts/write`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ instruction, draft: body }),
    });
    setWriting(false);
    const payload = (await response.json().catch(() => null)) as
      | { text?: string; mode?: 'append' | 'replace'; error?: { message?: string } }
      | null;
    if (!response.ok || !payload?.text) {
      setError(payload?.error?.message ?? 'RAG could not rewrite the draft');
      return;
    }
    setSuggestion(payload.text);
    setInsertMode(payload.mode === 'replace' ? 'replace' : 'append');
  }

  function insertSuggestion() {
    if (!suggestion) return;
    setBody((current) => {
      if (insertMode === 'replace') return suggestion;
      const gap = current.trim() ? '\n\n' : '';
      return `${current.trimEnd()}${gap}${suggestion}`;
    });
    setSuggestion('');
    setInstruction('');
  }

  async function send() {
    setError('');
    setSending(true);
    const form = new FormData();
    form.set('body', body);
    for (const file of files) form.append('files', file);
    const response = await fetch(`/api/conversations/${conversationId}/reply`, {
      method: 'POST',
      body: form,
    });
    setSending(false);
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? 'Could not send the reply');
      return;
    }
    router.refresh();
  }

  return (
    <div className="m-6 rounded-xl border border-border bg-bg-card p-4">
      <p className="flex items-center gap-1.5 text-[13px] text-accent">
        <AiDraftIcon />
        RAG draft
      </p>
      <p className="mt-1 text-[13px] text-text-secondary">
        {drafting ? 'RAG is writing a draft for you to check.' : note || 'Read the draft. Edit it if needed, then press Send.'}
      </p>
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Write the reply"
        className="mt-3 h-56 w-full rounded-lg border border-border px-3 py-2 text-[15px] leading-7 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
      <label className="mt-3 block text-[13px] text-text-secondary">
        How would you like to improve this draft?
        <textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          placeholder="Add a closing, or describe the change"
          className="mt-1 h-20 w-full rounded-lg border border-border bg-bg-card px-3 py-2 text-[15px] leading-6 text-text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      <button
        type="button"
        onClick={writeSuggestion}
        disabled={writing || instruction.trim().length === 0}
        className="mt-2 h-10 rounded-lg border border-border bg-bg-card px-4 text-text-primary hover:bg-bg-hover disabled:opacity-60"
      >
        {writing ? 'Writing' : 'Write'}
      </button>
      {suggestion ? (
        <div className="mt-3 rounded-lg border border-border bg-bg-primary p-3">
          <p className="whitespace-pre-wrap text-[15px] leading-6 text-text-primary">{suggestion}</p>
          <button
            type="button"
            onClick={insertSuggestion}
            className="mt-3 h-10 rounded-lg border border-border bg-bg-card px-4 text-text-primary hover:bg-bg-hover"
          >
            Insert
          </button>
        </div>
      ) : null}
      <label className="mt-3 block text-[13px] text-text-secondary">
        Attachments
        <input
          type="file"
          multiple
          className="mt-1 block w-full text-[15px]"
          onChange={(event) => setFiles([...(event.target.files ?? [])])}
        />
        <span className="mt-1 block">Add files directly. Each file must be 15 MB or smaller. Executable files are blocked.</span>
      </label>
      {files.length > 0 ? <p className="mt-2 text-[13px]">{files.map((file) => file.name).join(', ')}</p> : null}
      {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
      <button
        type="button"
        onClick={send}
        disabled={sending || body.trim().length === 0}
        className="mt-3 h-10 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover disabled:opacity-60"
      >
        {sending ? 'Sending' : 'Send'}
      </button>
    </div>
  );
}
