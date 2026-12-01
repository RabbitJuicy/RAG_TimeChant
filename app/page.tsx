import Image from 'next/image';
import Link from 'next/link';
import banner from '../main_.png';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  title: 'TimeChant RAG',
  description: 'Your AI Product Advisor. Precise product usage guide.',
};

export default async function HomePage() {
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  return (
    <main className="flex min-h-screen items-center bg-[#F6F3EE] px-4 py-10 text-text-primary">
      <div className="mx-auto w-full max-w-6xl">
        <Image
          src={banner}
          alt="TimeChant RAG. Precise Product Usage Guide. Your AI Product Advisor."
          priority
          className="h-auto w-full"
        />
        <div className="mt-8 flex justify-center">
          <Link
            href={user ? '/dashboard' : '/login'}
            className="inline-flex h-10 items-center rounded-lg bg-accent px-6 text-white hover:bg-accent-hover"
          >
            {user ? 'Open inboxes' : 'Sign in'}
          </Link>
        </div>
      </div>
    </main>
  );
}
