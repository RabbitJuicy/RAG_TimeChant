'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function SetPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setError('');
    const password = String(formData.get('password') ?? '');
    const confirm = String(formData.get('confirm') ?? '');
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError('Supabase is not configured');
      return;
    }
    setPending(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (updateError) {
      setError('Open this page from the invite or reset email');
      return;
    }
    router.push('/inbox');
    router.refresh();
  }

  return (
    <form action={onSubmit} className="mt-6 space-y-3">
      <label className="block text-[13px] text-text-secondary">
        New password
        <input
          name="password"
          type="password"
          required
          autoComplete="new-password"
          className="mt-1 h-10 w-full rounded-lg border border-border bg-bg-card px-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      <label className="block text-[13px] text-text-secondary">
        Confirm password
        <input
          name="confirm"
          type="password"
          required
          autoComplete="new-password"
          className="mt-1 h-10 w-full rounded-lg border border-border bg-bg-card px-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="h-10 w-full rounded-lg bg-accent text-white hover:bg-accent-hover disabled:opacity-60"
      >
        {pending ? 'Saving' : 'Save password'}
      </button>
    </form>
  );
}
