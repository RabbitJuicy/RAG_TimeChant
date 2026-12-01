import { SetPasswordForm } from '@/app/auth/set-password/set-password-form';

export default function SetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg-primary px-4">
      <section className="w-full max-w-[380px] rounded-xl border border-border bg-bg-card p-5">
        <h1 className="text-2xl">Set password</h1>
        <SetPasswordForm />
      </section>
    </main>
  );
}
