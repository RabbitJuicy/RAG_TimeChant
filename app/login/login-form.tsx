'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function LoginForm({
  configured,
  callbackError,
  inactive,
}: {
  configured: boolean;
  callbackError: boolean;
  inactive: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState(
    inactive ? 'Account is disabled' : callbackError ? 'Sign-in link is invalid. Try again.' : '',
  );
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');

  async function onSubmit(formData: FormData) {
    setError('');
    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    const supabase = createClient();
    if (!supabase) {
      setError('Supabase is not configured');
      return;
    }
    setPending(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (signInError) {
      setError('Email or password is incorrect');
      return;
    }
    router.push('/dashboard');
    router.refresh();
  }

  return (
    <form action={onSubmit} className="mt-8 space-y-5">
      {!configured ? (
        <p className="text-[13px] text-text-secondary">Copy .env.example to .env and add the Supabase keys.</p>
      ) : null}
      <label className="block text-[15px] text-text-primary">
        Email address
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-2 h-11 w-full rounded-lg border border-border bg-bg-card px-3 text-[15px] text-text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      <label className="block text-[15px] text-text-primary">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-2 h-11 w-full rounded-lg border border-border bg-bg-card px-3 text-[15px] text-text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      <div className="flex items-center justify-between gap-3 text-[14px]">
        <label className="flex items-center gap-2 text-text-primary">
          <input name="remember" type="checkbox" className="size-4 rounded border-border accent-accent" />
          Remember for 30 days
        </label>
        <button
          type="button"
          onClick={() => setNotice('Please contact an administrator to request a new password')}
          className="text-accent hover:text-accent-hover"
        >
          Forgot password
        </button>
      </div>
      {notice ? <p className="text-[14px] text-text-primary">{notice}</p> : null}
      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      <button
        type="submit"
        disabled={!configured || pending}
        className="h-11 w-full rounded-lg bg-accent text-[15px] text-white hover:bg-accent-hover disabled:opacity-60"
      >
        {pending ? 'Signing in' : 'Sign in'}
      </button>
    </form>
  );
}
