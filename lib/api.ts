import { ZodError } from 'zod';
import { AuthError } from '@/lib/auth';

export function apiError(code: string, message: string, status: number) {
  return Response.json({ error: { code, message } }, { status });
}

export function toErrorResponse(error: unknown) {
  if (error instanceof AuthError) return apiError(error.code, error.message, error.status);
  if (error instanceof ZodError) return apiError('validation', 'Invalid input', 400);
  return apiError('internal', 'Something went wrong', 500);
}
