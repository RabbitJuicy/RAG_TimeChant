'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';

export type MailboxRow = {
  id: string;
  address: string;
  display_name: string;
  signature: string;
  is_default: boolean;
  is_active: boolean;
};

export function EmailSetup({
  mailboxes,
  webhookUrl,
  apiKeySet,
  webhookSecretSet,
}: {
  mailboxes: MailboxRow[];
  webhookUrl: string;
  apiKeySet: boolean;
  webhookSecretSet: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MailboxRow | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');

  async function saveResend(formData: FormData) {
    setResendError('');
    setResendMessage('');
    setPending(true);
    const response = await fetch('/api/admin/email/resend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resend_api_key: String(formData.get('resend_api_key') ?? ''),
        resend_webhook_secret: String(formData.get('resend_webhook_secret') ?? ''),
      }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setResendError(body?.error?.message ?? 'Could not save Resend settings');
      return;
    }
    setResendMessage('Saved. Receiving and sending now use these values.');
    router.refresh();
  }

  async function copyWebhook() {
    await navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function createMailbox(formData: FormData) {
    setError('');
    setPending(true);
    const response = await fetch('/api/admin/mailboxes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        address: String(formData.get('address') ?? ''),
        display_name: String(formData.get('display_name') ?? ''),
        signature: String(formData.get('signature') ?? ''),
        is_default: formData.get('is_default') === 'on',
      }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(body?.error?.message ?? 'Could not add the mailbox');
      return;
    }
    setOpen(false);
    router.refresh();
  }

  async function saveMailbox(formData: FormData) {
    if (!editing) return;
    setError('');
    setPending(true);
    const response = await fetch('/api/admin/mailboxes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editing.id,
        display_name: String(formData.get('display_name') ?? ''),
        signature: String(formData.get('signature') ?? ''),
        is_default: formData.get('is_default') === 'on',
      }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(body?.error?.message ?? 'Could not update the mailbox');
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function setActive(id: string, isActive: boolean) {
    setError('');
    setPending(true);
    const response = await fetch('/api/admin/mailboxes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, is_active: isActive }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(body?.error?.message ?? 'Could not update the mailbox');
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Email setup</h1>
        <Link
          href="/admin/email/compose"
          className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-white hover:bg-accent-hover"
        >
          Send mail
        </Link>
      </div>
      <p className="mt-2 text-[13px] text-text-secondary">
        Add each company address here. Gmail, @timechant.com, or any other address can be added without changing the program.
        Social media, Chinese, and promotional messages are not saved. Resend and the webhook are saved on this page.
      </p>

      <section className="mt-6 rounded-xl border border-border bg-bg-card p-5">
        <h2 className="text-lg">Resend and webhook</h2>
        <p className="mt-2 text-[13px] text-text-secondary">
          Paste the Resend API key and webhook secret here. In Resend, add a webhook, choose email.received, and paste this URL.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={webhookUrl}
            aria-label="Webhook URL"
            className="h-10 w-full rounded-lg border border-border bg-bg-primary px-3 text-[15px] text-text-primary"
          />
          <button
            type="button"
            onClick={copyWebhook}
            className="h-10 shrink-0 rounded-lg border border-border bg-bg-card px-4 hover:bg-bg-hover"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <form action={saveResend} className="mt-4 space-y-3">
          <label className="block text-[13px] text-text-secondary">
            Resend API key <span className={apiKeySet ? 'text-success' : 'text-danger'}>{apiKeySet ? 'Set' : 'Not set'}</span>
            <input
              name="resend_api_key"
              type="password"
              autoComplete="off"
              placeholder={apiKeySet ? 'Leave blank to keep the saved key' : 're_...'}
              className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-[15px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
          <label className="block text-[13px] text-text-secondary">
            Webhook secret <span className={webhookSecretSet ? 'text-success' : 'text-danger'}>{webhookSecretSet ? 'Set' : 'Not set'}</span>
            <input
              name="resend_webhook_secret"
              type="password"
              autoComplete="off"
              placeholder={webhookSecretSet ? 'Leave blank to keep the saved secret' : 'whsec_...'}
              className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-[15px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
          {resendError ? <p className="text-[13px] text-danger">{resendError}</p> : null}
          {resendMessage ? <p className="text-[13px] text-success">{resendMessage}</p> : null}
          <button type="submit" disabled={pending} className="h-10 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover disabled:opacity-60">
            {pending ? 'Saving' : 'Save Resend'}
          </button>
        </form>
      </section>

      <section className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg">Mailboxes</h2>
          <button
            type="button"
            onClick={() => {
              setError('');
              setOpen(true);
            }}
            className="h-10 rounded-lg bg-accent px-4 text-white hover:bg-accent-hover"
          >
            + Add mailbox
          </button>
        </div>
        {error && !open && !editing ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-bg-card">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead className="text-[13px] text-text-secondary">
              <tr>
                <th className="px-4 py-3 font-medium">Address</th>
                <th className="px-4 py-3 font-medium">Display name</th>
                <th className="px-4 py-3 font-medium">Default</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {mailboxes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-text-secondary">
                    No mailboxes yet
                  </td>
                </tr>
              ) : (
                mailboxes.map((box) => (
                  <tr key={box.id} className="border-t border-border">
                    <td className="px-4 py-3">{box.address}</td>
                    <td className="px-4 py-3">{box.display_name}</td>
                    <td className="px-4 py-3">{box.is_default ? 'Default' : ''}</td>
                    <td className="px-4 py-3">{box.is_active ? 'Active' : 'Disabled'}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="text-text-secondary underline"
                        onClick={() => {
                          setError('');
                          setEditing(box);
                        }}
                      >
                        Edit
                      </button>
                      {box.is_active ? (
                        <button
                          type="button"
                          className="ml-3 text-text-secondary underline"
                          disabled={pending}
                          onClick={() => setActive(box.id, false)}
                        >
                          Disable
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="ml-3 text-text-secondary underline"
                          disabled={pending}
                          onClick={() => setActive(box.id, true)}
                        >
                          Enable
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {open ? (
        <MailboxDialog
          title="Add mailbox"
          error={error}
          pending={pending}
          onCancel={() => setOpen(false)}
          onSubmit={createMailbox}
        />
      ) : null}
      {editing ? (
        <MailboxDialog
          title="Edit mailbox"
          error={error}
          pending={pending}
          mailbox={editing}
          onCancel={() => setEditing(null)}
          onSubmit={saveMailbox}
        />
      ) : null}
    </div>
  );
}

function MailboxDialog({
  title,
  error,
  pending,
  mailbox,
  onCancel,
  onSubmit,
}: {
  title: string;
  error: string;
  pending: boolean;
  mailbox?: MailboxRow;
  onCancel: () => void;
  onSubmit: (formData: FormData) => void;
}) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/30 px-4">
      <form action={onSubmit} className="w-full max-w-[420px] rounded-xl border border-border bg-bg-card p-5">
        <h2 className="text-lg">{title}</h2>
        {mailbox ? (
          <p className="mt-3 text-[13px] text-text-secondary">{mailbox.address}</p>
        ) : (
          <label className="mt-4 block text-[13px] text-text-secondary">
            Email address
            <input
              name="address"
              type="email"
              required
              placeholder="name@company.com"
              className="mt-1 h-10 w-full rounded-lg border border-border px-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
        )}
        <label className="mt-3 block text-[13px] text-text-secondary">
          Display name
          <input
            name="display_name"
            required
            defaultValue={mailbox?.display_name}
            className="mt-1 h-10 w-full rounded-lg border border-border px-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <label className="mt-3 block text-[13px] text-text-secondary">
          Signature
          <textarea
            name="signature"
            defaultValue={mailbox?.signature}
            className="mt-1 h-24 w-full rounded-lg border border-border px-3 py-2 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <label className="mt-3 flex items-center gap-2 text-[13px] text-text-secondary">
          <input name="is_default" type="checkbox" defaultChecked={mailbox?.is_default ?? false} />
          Set as default mailbox
        </label>
        {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
        <div className="mt-4 flex gap-2">
          <button type="button" className="h-10 flex-1 rounded-lg border border-border" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" disabled={pending} className="h-10 flex-1 rounded-lg bg-accent text-white hover:bg-accent-hover disabled:opacity-60">
            {pending ? 'Saving' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
