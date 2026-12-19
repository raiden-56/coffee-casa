import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/api';

/** Human message for any thrown error, with clearer copy for auth failures. */
export function describeError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 403) return e.message && e.message !== 'Forbidden' ? e.message : 'You do not have permission to do that.';
    if (e.status === 401) return 'Your session has ended. Please sign in again.';
    if (e.status === 413) return 'That file or request is too large.';
    return e.message;
  }
  if (e instanceof TypeError) return 'Could not reach the server. Check your connection and try again.';
  return e instanceof Error ? e.message : 'Something went wrong';
}

/**
 * Maps zod `fieldErrors` from the API onto react-hook-form fields.
 * Returns the keys that could not be mapped onto a known field so callers can show them elsewhere.
 */
export function applyServerErrors<T extends FieldValues>(e: unknown, setError: UseFormSetError<T>, known?: string[]): string[] {
  if (!(e instanceof ApiError) || !e.fields) return [];
  const unmapped: string[] = [];
  for (const [key, msgs] of Object.entries(e.fields)) {
    const msg = msgs?.[0];
    if (!msg) continue;
    if (known && !known.includes(key)) {
      unmapped.push(`${key}: ${msg}`);
      continue;
    }
    setError(key as Path<T>, { type: 'server', message: msg });
  }
  return unmapped;
}

export const isForbidden = (e: unknown) => e instanceof ApiError && e.status === 403;
