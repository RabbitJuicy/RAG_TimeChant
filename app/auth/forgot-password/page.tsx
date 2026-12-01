import Link from 'next/link';

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen bg-bg-primary px-6 py-10 text-text-primary">
      <div className="w-full max-w-[440px]">
        <h1 className="font-heading text-[32px] leading-tight">Forgot password</h1>
        <p className="mt-4 text-[15px]">Please contact an administrator to request a new password</p>
        <Link href="/login" className="mt-6 inline-block text-[15px] text-accent hover:text-accent-hover">
          Back to sign in
        </Link>
      </div>
    </main>
  );
}
