import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Loader2, MessagesSquare, Plus } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { ForumThreadCard } from '@/components/forum/ForumThreadCard';
import { ForumRules } from '@/components/forum/ForumRules';
import { useAuth } from '@/contexts/AuthContext';
import { useForumList, useForumMeta } from '@/hooks/useForum';
import type { ForumSort } from '@/types';

const PAGE_SIZE = 20;

const SORTS: { value: ForumSort; label: string }[] = [
  { value: 'recent', label: 'recentes' },
  { value: 'top', label: 'votados' },
];

const chip = (active: boolean) =>
  `rounded-md px-2 py-1 text-sm transition-colors ${
    active ? 'border border-primary/40 text-primary' : 'text-muted-foreground hover:text-foreground'
  }`;

const Forum = () => {
  const { user, isMember } = useAuth();
  const shellUser = user?.username || 'corona';
  const [params, setParams] = useSearchParams();

  // filtros na URL: dá para mandar o link de uma categoria
  const category = params.get('categoria') ?? undefined;
  const sort: ForumSort = params.get('ordem') === 'votados' ? 'top' : 'recent';
  const mine = !!user && params.get('meus') === '1';
  const page = Math.max(1, Number(params.get('pagina')) || 1);

  const { data: meta } = useForumMeta();
  const { data, isLoading, isError, isFetching, refetch } = useForumList(
    { category, sort, mine, page, limit: PAGE_SIZE },
    user?.id ?? null,
  );

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    if (!('pagina' in changes)) next.delete('pagina'); // filtro novo volta para a página 1
    setParams(next);
  };

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const goTo = (p: number) => {
    update({ pagina: p > 1 ? String(p) : null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout>
      {/* Terminal hero */}
      <section className="container pt-10 md:pt-14">
        <div className="mx-auto max-w-3xl overflow-hidden rounded-lg border border-code-border bg-code-bg shadow-xl animate-fade-in">
          <div className="flex items-center gap-2 border-b border-code-border bg-muted/10 px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-red-500/70" />
            <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
            <span className="h-3 w-3 rounded-full bg-green-500/70" />
            <span className="ml-3 text-xs text-muted-foreground">{shellUser}@rathole: ~/forum</span>
          </div>

          <div className="space-y-4 p-5 text-sm leading-relaxed md:p-6">
            <div>
              <p>
                <span className="text-primary">{shellUser}@rathole</span>
                <span className="text-muted-foreground">:~$</span> cat ./forum.md
              </p>
              <p className="mt-1 text-muted-foreground">
                Discussões da toca sobre OSINT, segurança e o que passou pelo Radar.
                {user
                  ? isMember
                    ? ' Como membro, seus tópicos entram direto.'
                    : ' Seus tópicos passam por aprovação antes de aparecer; comentários entram direto.'
                  : ' Qualquer um lê; para participar, entre na sua conta.'}
              </p>
            </div>

            {user ? (
              <Link to="/forum/novo" className="cursor-blink block hover:text-primary">
                <span className="text-primary">{shellUser}@rathole</span>
                <span className="text-muted-foreground">:~$</span> ./novo-topico
              </Link>
            ) : (
              <Link to="/login" className="cursor-blink block hover:text-primary">
                <span className="text-primary">{shellUser}@rathole</span>
                <span className="text-muted-foreground">:~$</span> ./entrar
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="container py-8 md:py-10">
        <div className="mx-auto max-w-3xl">
          {/* cabeçalho + ações */}
          <div className="mb-4 flex items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold">
                <span className="text-muted-foreground">~/</span>
                {mine ? 'meus-topicos' : 'forum'}
                {isFetching && !isLoading && <Loader2 className="ml-2 inline h-4 w-4 animate-spin text-muted-foreground" />}
              </h1>
              <span className="text-sm text-muted-foreground">
                {total} {total === 1 ? 'tópico' : 'tópicos'}
                {mine && ' seus, incluindo os que esperam aprovação'}
              </span>
            </div>

            {user ? (
              <Button asChild size="sm" className="gap-2">
                <Link to="/forum/novo">
                  <Plus className="h-4 w-4" />
                  Novo tópico
                </Link>
              </Button>
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link to="/login">entrar →</Link>
              </Button>
            )}
          </div>

          {/* filtros */}
          <div className="mb-2 flex flex-wrap items-center gap-1">
            <button className={chip(!category)} onClick={() => update({ categoria: null })}>
              todas
            </button>
            {meta?.categories.map((c) => (
              <button key={c.slug} className={chip(category === c.slug)} onClick={() => update({ categoria: c.slug })}>
                {c.label}
              </button>
            ))}
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-3">
            <div className="flex items-center gap-1">
              {!mine &&
                SORTS.map((s) => (
                  <button
                    key={s.value}
                    className={chip(sort === s.value)}
                    onClick={() => update({ ordem: s.value === 'top' ? 'votados' : null })}
                  >
                    {s.label}
                  </button>
                ))}
            </div>
            {user && (
              <button className={chip(mine)} onClick={() => update({ meus: mine ? null : '1' })}>
                meus tópicos
              </button>
            )}
          </div>

          {/* lista */}
          {isLoading ? (
            <p className="text-sm text-muted-foreground cursor-blink">
              <span className="text-primary">{shellUser}@rathole</span>
              <span className="text-muted-foreground">:~$</span> carregando tópicos
            </p>
          ) : isError ? (
            <div className="py-8 text-center text-muted-foreground space-y-3">
              <p>Não deu para carregar o fórum.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                tentar de novo
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <MessagesSquare className="mx-auto mb-3 h-10 w-10 opacity-50" />
              <p>
                {mine
                  ? 'Você ainda não abriu nenhum tópico.'
                  : category
                    ? 'Nenhum tópico nesta categoria ainda.'
                    : 'Nenhum tópico ainda. Que tal abrir o primeiro?'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {items.map((t) => (
                <ForumThreadCard key={t.id} thread={t} categories={meta?.categories} showStatus={mine} />
              ))}
            </div>
          )}

          {total > PAGE_SIZE && (
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/40 pt-4">
              <Button variant="outline" size="sm" className="gap-1" disabled={page <= 1 || isFetching} onClick={() => goTo(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Anterior</span>
              </Button>
              <span className="text-xs text-muted-foreground tabular-nums">
                página {page} de {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="gap-1"
                disabled={page >= totalPages || isFetching}
                onClick={() => goTo(page + 1)}
              >
                <span className="hidden sm:inline">Próxima</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          <ForumRules className="mt-10" />
        </div>
      </section>
    </Layout>
  );
};

export default Forum;
