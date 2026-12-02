import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { forumApi } from '@/lib/api';
import { isNotFound } from '@/lib/apiError';
import type { ForumListParams } from '@/types';

// O id de quem está logado entra nas chaves: a mesma lista ou tópico muda com o login
// (voto, tópicos pendentes do próprio autor, comentários em revisão).
export const forumKeys = {
  all: ['forum'] as const,
  meta: ['forum', 'meta'] as const,
  list: (params: ForumListParams, viewer: string | null) => ['forum', 'list', params, viewer] as const,
  thread: (slug: string, viewer: string | null) => ['forum', 'thread', slug, viewer] as const,
  queue: ['forum', 'admin', 'queue'] as const,
};

export function useForumMeta() {
  return useQuery({
    queryKey: forumKeys.meta,
    queryFn: forumApi.meta,
    staleTime: Infinity, // categorias só mudam com deploy do back
  });
}

export function useForumList(params: ForumListParams, viewer: string | null) {
  return useQuery({
    queryKey: forumKeys.list(params, viewer),
    queryFn: () => forumApi.list(params),
    placeholderData: keepPreviousData, // troca de página/filtro sem piscar a lista
  });
}

export function useForumThread(slug: string | undefined, viewer: string | null) {
  return useQuery({
    queryKey: forumKeys.thread(slug ?? '', viewer),
    queryFn: () => forumApi.thread(slug!),
    enabled: !!slug,
    retry: (count, err) => !isNotFound(err) && count < 1,
  });
}

export function useForumQueue() {
  return useQuery({
    queryKey: forumKeys.queue,
    queryFn: forumApi.queue,
    staleTime: 0,
  });
}

/** Qualquer ação de escrita no fórum: ao terminar, recarrega listas, tópico e fila. */
export function useForumAction<TVars, TResult = unknown>(fn: (vars: TVars) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: forumKeys.all }),
  });
}
