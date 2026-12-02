import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { AlertTriangle, Check, CheckCheck, ExternalLink, Inbox, Loader2, MessagesSquare, ShieldX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useForumAction, useForumMeta, useForumQueue } from '@/hooks/useForum';
import { forumApi } from '@/lib/api';
import { apiErrorMessage } from '@/lib/apiError';
import { categoryLabel } from '@/lib/forum';
import type { ForumQueueComment, ForumQueueReport, ForumQueueThread } from '@/types';

type View = 'threads' | 'comments' | 'reports';

const actionBtn = 'h-10 sm:h-8 flex-1 sm:flex-none gap-1.5';
const dangerBtn = `${actionBtn} text-destructive hover:text-destructive hover:bg-destructive/10`;
const when = (iso: string) => format(new Date(iso), 'dd/MM HH:mm', { locale: ptBR });

function SensitiveBadges({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((s) => (
        <span
          key={s}
          className="inline-flex items-center gap-1 rounded border border-yellow-500/40 bg-yellow-500/10 px-1.5 py-0.5 text-[11px] text-yellow-500"
        >
          <AlertTriangle className="h-3 w-3" />
          filtro: {s}
        </span>
      ))}
    </div>
  );
}

/** Roda uma ação de moderação com aviso de sucesso/erro; a fila recarrega sozinha. */
function useModeration() {
  const action = useForumAction(async ({ run }: { run: () => Promise<unknown>; ok: string; key: string }) => run());
  const act = (key: string, run: () => Promise<unknown>, ok: string) =>
    action.mutate(
      { run, ok, key },
      {
        onSuccess: () => toast.success(ok),
        onError: (err) => toast.error(apiErrorMessage(err, 'Não deu para concluir a ação')),
      },
    );
  const busy = (key: string) => action.isPending && action.variables?.key === key;
  return { act, busy };
}

function ThreadCard({ t, categories }: { t: ForumQueueThread; categories?: { slug: string; label: string }[] }) {
  const { act, busy } = useModeration();
  const isBusy = busy(t.id);
  return (
    <li className="p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">@{t.author.username}</span>
        <Badge variant="outline" className="text-[11px]">
          {t.author.is_member ? 'membro' : 'usuário comum'}
        </Badge>
        <span>·</span>
        <span>{categoryLabel(categories, t.category)}</span>
        <span>·</span>
        <span>{when(t.updated_at)}</span>
      </div>
      <Link to={`/forum/${t.slug}`} className="group flex items-start gap-2 font-medium leading-snug hover:text-primary">
        <span className="flex-1">{t.title}</span>
        <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
      </Link>
      <SensitiveBadges items={t.sensitive} />
      <p className="max-h-40 overflow-hidden whitespace-pre-wrap break-words text-sm text-muted-foreground">
        {t.content.slice(0, 800)}
        {t.content.length > 800 && '…'}
      </p>
      <div className="flex flex-wrap gap-2 pt-1 sm:justify-end">
        <Button size="sm" className={actionBtn} disabled={isBusy} onClick={() => act(t.id, () => forumApi.approve(t.id), 'Tópico aprovado')}>
          {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Aprovar
        </Button>
        <Button
          size="sm"
          variant="outline"
          className={actionBtn}
          disabled={isBusy}
          onClick={() => {
            const reason = window.prompt('Motivo da recusa (o autor vê). Pode deixar em branco.');
            if (reason === null) return;
            act(t.id, () => forumApi.reject(t.id, reason.trim() || null), 'Tópico recusado');
          }}
        >
          <X className="h-4 w-4" />
          Recusar
        </Button>
        <Button
          size="sm"
          variant="outline"
          className={dangerBtn}
          disabled={isBusy}
          onClick={() => {
            if (!window.confirm('Apagar de vez? Sai do banco e não dá para desfazer.')) return;
            act(t.id, () => forumApi.purgeThread(t.id), 'Tópico apagado de vez');
          }}
        >
          <ShieldX className="h-4 w-4" />
          Apagar de vez
        </Button>
      </div>
    </li>
  );
}

function CommentCard({ c }: { c: ForumQueueComment }) {
  const { act, busy } = useModeration();
  const isBusy = busy(c.id);
  return (
    <li className="p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">@{c.author?.username ?? 'anônimo'}</span>
        <span>em</span>
        <Link to={`/forum/${c.thread.slug}`} className="text-primary hover:underline">
          {c.thread.title}
        </Link>
        <span>·</span>
        <span>{when(c.created_at)}</span>
      </div>
      <SensitiveBadges items={c.sensitive} />
      <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{c.content}</p>
      <div className="flex flex-wrap gap-2 pt-1 sm:justify-end">
        <Button size="sm" className={actionBtn} disabled={isBusy} onClick={() => act(c.id, () => forumApi.approveComment(c.id), 'Comentário aprovado')}>
          {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Aprovar
        </Button>
        <Button
          size="sm"
          variant="outline"
          className={dangerBtn}
          disabled={isBusy}
          onClick={() => {
            if (!window.confirm('Apagar o texto deste comentário de vez?')) return;
            act(c.id, () => forumApi.purgeComment(c.id), 'Comentário apagado de vez');
          }}
        >
          <ShieldX className="h-4 w-4" />
          Apagar de vez
        </Button>
      </div>
    </li>
  );
}

function ReportCard({ r }: { r: ForumQueueReport }) {
  const { act, busy } = useModeration();
  const isBusy = busy(r.id);
  const gone = r.kind === 'thread' ? !!r.thread?.deleted : !!r.comment?.deleted;
  return (
    <li className="p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <Badge variant="outline" className="text-[11px]">
          {r.kind === 'thread' ? 'tópico' : 'comentário'}
        </Badge>
        <span>
          denunciado por <span className="font-medium text-foreground">@{r.reporter ?? '?'}</span>
        </span>
        <span>·</span>
        <span>{when(r.created_at)}</span>
        {gone && <span className="text-yellow-500">(já apagado)</span>}
      </div>
      {r.thread && (
        <Link to={`/forum/${r.thread.slug}`} className="group flex items-start gap-2 font-medium leading-snug hover:text-primary">
          <span className="flex-1">{r.thread.title}</span>
          <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
        </Link>
      )}
      <p className="border-l-2 border-destructive/50 pl-3 text-sm">{r.reason}</p>
      {r.comment && (
        <p className="whitespace-pre-wrap break-words rounded bg-muted/30 p-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">@{r.comment.author ?? 'anônimo'}:</span> {r.comment.content}
        </p>
      )}
      <div className="flex flex-wrap gap-2 pt-1 sm:justify-end">
        <Button size="sm" variant="outline" className={actionBtn} disabled={isBusy} onClick={() => act(r.id, () => forumApi.resolveReport(r.id), 'Denúncia encerrada')}>
          {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
          Encerrar
        </Button>
        {!gone && (
          <Button
            size="sm"
            variant="outline"
            className={dangerBtn}
            disabled={isBusy}
            onClick={() => {
              if (r.kind === 'thread' && r.thread) {
                if (!window.confirm('Apagar o tópico de vez? Sai do banco com comentários e denúncias.')) return;
                const id = r.thread.id;
                act(r.id, () => forumApi.purgeThread(id), 'Tópico apagado de vez');
              } else if (r.comment) {
                if (!window.confirm('Apagar o texto deste comentário de vez?')) return;
                const id = r.comment.id;
                act(r.id, () => forumApi.purgeComment(id), 'Comentário apagado de vez');
              }
            }}
          >
            <ShieldX className="h-4 w-4" />
            Apagar de vez
          </Button>
        )}
      </div>
    </li>
  );
}

const VIEWS: Record<View, { label: string; hint: string; empty: string }> = {
  threads: {
    label: 'Tópicos',
    hint: 'Tópicos de quem não é membro, e de membros que o filtro segurou. Aprovar publica; recusar devolve ao autor com o motivo.',
    empty: 'Nenhum tópico esperando aprovação.',
  },
  comments: {
    label: 'Comentários',
    hint: 'Comentários que o filtro de dado sensível segurou. Os outros entram direto.',
    empty: 'Nenhum comentário em revisão.',
  },
  reports: {
    label: 'Denúncias',
    hint: 'Denúncias abertas. Apagar de vez tira o dado do banco; o "apagar" comum só esconde.',
    empty: 'Nenhuma denúncia aberta.',
  },
};

/** Moderação do fórum no painel admin. O email de denúncia aponta para /admin#forum. */
export function ForumAdmin() {
  const { data, isLoading, isError, isFetching, refetch } = useForumQueue();
  const { data: meta } = useForumMeta();
  const [view, setView] = useState<View>('threads');
  const ref = useRef<HTMLDivElement>(null);
  const { hash } = useLocation();

  const counts: Record<View, number> = {
    threads: data?.threads.length ?? 0,
    comments: data?.comments.length ?? 0,
    reports: data?.reports.length ?? 0,
  };
  const total = counts.threads + counts.comments + counts.reports;

  // vindo do email de denúncia: abre na aba de denúncias e rola até aqui
  useEffect(() => {
    if (hash === '#forum' && data) {
      if (data.reports.length > 0) setView('reports');
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash, data]);

  return (
    <div id="forum" className="mt-10 scroll-mt-20" ref={ref}>
      <div className="mb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <MessagesSquare className="h-5 w-5 text-primary" />
          Fórum
          {total > 0 && (
            <span className="ml-1 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
              {total}
            </span>
          )}
          {isFetching && !isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </h2>
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList className="h-10 sm:h-9 w-full sm:w-auto">
            {(Object.keys(VIEWS) as View[]).map((v) => (
              <TabsTrigger key={v} value={v} className="flex-1 sm:flex-none text-xs gap-1">
                {VIEWS[v].label}
                {counts[v] > 0 && <span className="tabular-nums text-primary">{counts[v]}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">{VIEWS[view].hint}</p>

      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground animate-pulse">Carregando fila do fórum...</div>
        ) : isError ? (
          <div className="p-8 text-center text-muted-foreground space-y-3">
            <p>Não deu para carregar a fila do fórum.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              tentar de novo
            </Button>
          </div>
        ) : counts[view] === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <Inbox className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
            <p className="text-sm text-muted-foreground max-w-sm">{VIEWS[view].empty}</p>
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {view === 'threads' && data!.threads.map((t) => <ThreadCard key={t.id} t={t} categories={meta?.categories} />)}
            {view === 'comments' && data!.comments.map((c) => <CommentCard key={c.id} c={c} />)}
            {view === 'reports' && data!.reports.map((r) => <ReportCard key={r.id} r={r} />)}
          </ul>
        )}
      </div>
    </div>
  );
}
