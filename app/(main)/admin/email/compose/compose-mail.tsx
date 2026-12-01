'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type MailboxOption = { id: string; address: string; display_name: string };

export function ComposeMail({ mailboxes, apiKeySet }: { mailboxes: MailboxOption[]; apiKeySet: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const ready = apiKeySet && mailboxes.length > 0;

  async function send(formData: FormData) {
    setError('');
    setPending(true);
    const response = await fetch('/api/admin/email/send', {
      method: 'POST',
      body: formData,
    });
    setPending(false);
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? 'Could not send the email');
      return;
    }
    const payload = (await response.json()) as { id: string };
    router.push(`/inbox/${payload.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <Link href="/admin/email" className="text-[13px] text-text-secondary">
        Back to Email
      </Link>
      <h1 className="mt-3 text-2xl">Write email</h1>
      {!apiKeySet ? <p className="mt-3 text-[13px] text-danger">Add the Resend API key on the Email page before this can be sent.</p> : null}
      {mailboxes.length === 0 ? (
        <p className="mt-3 text-[13px] text-danger">Add a mailbox on the Email page before writing.</p>
      ) : null}
      <form action={send} className="mt-6 space-y-3 rounded-xl border border-border bg-bg-card p-5">
        <label className="block text-[13px] text-text-secondary">
          From
          <select
            name="mailbox_id"
            required
            defaultValue={mailboxes[0]?.id}
            className="mt-1 h-10 w-full rounded-lg border border-border bg-bg-card px-3 text-[15px] text-text-primary"
          >
            {mailboxes.map((box) => (
              <option key={box.id} value={box.id}>
                {box.display_name} &lt;{box.address}&gt;
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[13px] text-text-secondary">
          To
          <input
            name="to"
            type="email"
            required
            className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-[15px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <label className="block text-[13px] text-text-secondary">
          Subject
          <input
            name="subject"
            required
            className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-[15px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <label className="block text-[13px] text-text-secondary">
          Message
          <textarea
            name="body"
            required
            className="mt-1 h-56 w-full rounded-lg border border-border px-3 py-2 text-[15px] leading-7 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <label className="block text-[13px] text-text-secondary">
          Attachments
          <input name="files" type="file" multiple className="mt-1 block w-full text-[15px]" />
          <span className="mt-1 block">Add files directly. Each file must be 15 MB or smaller. Executable files are blocked.</span>
        </label>
        {error ? <p className="text-[13px] text-danger">{error}</p> : null}
        <button
          type="submit"
          disabled={!ready || pending}
          className="h-10 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {pending ? 'Sending' : 'Send'}
        </button>
      </form>
    </div>
  );
}
