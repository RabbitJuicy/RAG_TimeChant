'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function JunkBlock({ conversationId, address, blocked }: { conversationId: string; address: string; blocked: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(blocked);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function block() {
    setError('');
    setPending(true);
    const response = await fetch(`/api/conversations/${conversationId}/junk`, { method: 'POST' });
    setPending(false);
    const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!response.ok) {
      setError(payload?.error?.message ?? 'Could not block this address');
      return;
    }
    setDone(true);
    setConfirming(false);
    router.refresh();
  }

  return (
    <div className="mx-6 rounded-xl border border-border bg-bg-card p-4">
      <p className="text-[13px] text-accent">Junk mail</p>
      {done ? (
        <p className="mt-1 text-[15px]">This address is blocked. Later email from {address} will not enter the inbox.</p>
      ) : (
        <>
          <p className="mt-1 text-[13px] text-text-secondary">
            Read the email first. If it is junk, block later email from this address.
          </p>
          {confirming ? (
            <div className="mt-3">
              <p className="text-[15px]">Block later email from {address}?</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={block}
                  disabled={pending}
                  className="h-10 rounded-lg bg-danger px-4 text-white disabled:opacity-60"
                >
                  {pending ? 'Blocking' : 'Block'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="h-10 rounded-lg border border-border bg-bg-card px-4 hover:bg-bg-hover"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="mt-3 h-10 rounded-lg border border-border bg-bg-card px-4 hover:bg-bg-hover"
            >
              Block as junk
            </button>
          )}
        </>
      )}
      {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
    </div>
  );
}
