import type { ApiErrorPayload } from '@/types/api';

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = (error as { data?: unknown }).data as Partial<ApiErrorPayload> | undefined;
    if (data?.error?.message) {
      return data.error.message;
    }
  }

  if (typeof error === 'object' && error !== null && 'error' in error) {
    const errText = (error as { error?: unknown }).error;
    if (typeof errText === 'string' && errText.length > 0) {
      return errText;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
