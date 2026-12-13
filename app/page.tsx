import { LoginScreen } from '@/app/login/login-screen';

export const metadata = {
  title: 'RAG Email System',
};

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <LoginScreen searchParams={searchParams} />;
}
