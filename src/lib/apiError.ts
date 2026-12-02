import { isAxiosError } from 'axios';

/**
 * Mensagem que o back mandou em `{ message }`, ou o texto padrão.
 * Em erro de validação ("Validação falhou"), prefere o primeiro erro de campo, que diz o que corrigir.
 */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as { message?: unknown; errors?: Record<string, unknown> } | undefined;
    const firstFieldError = Object.values(data?.errors ?? {}).flat().find((e) => typeof e === 'string');
    if (typeof firstFieldError === 'string' && firstFieldError) return firstFieldError;
    if (typeof data?.message === 'string' && data.message) return data.message;
  }
  return fallback;
}

export const isNotFound = (err: unknown) => isAxiosError(err) && err.response?.status === 404;
