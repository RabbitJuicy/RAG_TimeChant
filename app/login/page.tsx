import { LoginForm } from '@/app/login/login-form';

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <LoginPageContent searchParams={searchParams} />;
}

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="1" width="11" height="11" rx="2.5" className="fill-accent" />
      <rect x="16" y="1" width="11" height="11" rx="2.5" className="fill-accent-hover" />
      <rect x="1" y="16" width="11" height="11" rx="2.5" className="fill-accent-hover" />
      <rect x="16" y="16" width="11" height="11" rx="2.5" className="fill-accent" />
    </svg>
  );
}

async function LoginPageContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  return (
    <main className="min-h-screen bg-bg-primary px-6 py-8 text-text-primary sm:px-12 sm:py-10">
      <div className="w-full max-w-[440px]">
        <div className="flex items-center gap-3">
          <BrandMark />
          <p className="font-heading text-[22px] leading-none">TimeChant RAG System</p>
        </div>
        <h1 className="mt-14 text-[40px] font-semibold leading-none tracking-tight">Welcome back</h1>
        <p className="mt-4 text-[15px] text-text-secondary">Please enter your details</p>
        <LoginForm
          configured={configured}
          callbackError={params.error === 'auth'}
          inactive={params.error === 'inactive'}
        />
      </div>
    </main>
  );
}
