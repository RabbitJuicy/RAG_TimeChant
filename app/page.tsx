import { LoginScreen } from '@/app/login/login-screen';

export const metadata = {
  title: 'TimeChant RAG',
};

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <LoginScreen searchParams={searchParams} />;
}
