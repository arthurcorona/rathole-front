import { Link, useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Lock,
  LockOpen,
  Pencil,
  Pin,
  PinOff,
  ShieldX,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CommentSection } from '@/components/comments/CommentSection';
import { PostVoteButton } from '@/components/posts/PostVoteButton';
import { ForumMarkdown } from '@/components/forum/ForumMarkdown';
import { ReportDialog } from '@/components/forum/ReportDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useForumAction, useForumMeta, useForumThread } from '@/hooks/useForum';
import { forumApi } from '@/lib/api';
import { apiErrorMessage, isNotFound } from '@/lib/apiError';
import { categoryLabel, joinPt } from '@/lib/forum';

const ForumThread = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { data: meta } = useForumMeta();
  const { data: thread, isLoading, error } = useForumThread(slug, user?.id ?? null);

  // Ações: cada uma recarrega listas, tópico e a fila do admin ao terminar.
  const action = useForumAction(async ({ run }: { run: () => Promise<unknown>; ok: string }) => run());
  const act = (run: () => Promise<unknown>, ok: string, after?: () => void) =>
    action.mutate(
      { run, ok },
      {
        onSuccess: () => {
          toast.success(ok);
          after?.();
        },
        onError: (err) => toast.error(apiErrorMessage(err, 'Não deu para concluir a ação')),
      },
    );

  if (isLoading) {
    return (
      <Layout>
        <div className="container max-w-4xl py-12">
          <div className="space-y-6 animate-pulse">
            <div className="h-6 w-40 bg-muted rounded" />
            <div className="h-12 bg-muted rounded" />
            <div className="h-64 bg-muted rounded" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!thread) {
    return (
      <Layout>
        <div className="container max-w-xl py-16 text-center space-y-6">
          <h1 className="text-2xl font-bold">
            {isNotFound(error) ? 'Tópico não encontrado' : 'Não deu para carregar o tópico'}
          </h1>
          <p className="text-muted-foreground">
            {isNotFound(error)
              ? 'Ele pode ter sido apagado ou ainda estar esperando aprovação.'
              : 'Tente de novo em alguns segundos.'}
          </p>
          <Button asChild variant="outline">
            <Link to="/forum">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar para o fórum
            </Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const published = thread.status === 'published';
  const busy = action.isPending;
  const edited = new Date(thread.updated_at).getTime() - new Date(thread.created_at).getTime() > 60_000;

  const reject = () => {
    const reason = window.prompt('Motivo da recusa (o autor vê). Pode deixar em branco.');
    if (reason === null) return;
    act(() => forumApi.reject(thread.id, reason.trim() || null), 'Tópico recusado');
  };

  const remove = () => {
    if (!window.confirm('Apagar este tópico? Ele some do fórum para todo mundo.')) return;
    act(() => forumApi.remove(thread.id), 'Tópico apagado', () => navigate('/forum'));
  };

  const purge = () => {
    if (!window.confirm('Apagar DE VEZ? Tópico, comentários, votos e denúncias saem do banco. Não dá para desfazer.')) return;
    act(() => forumApi.purgeThread(thread.id), 'Tópico apagado de vez', () => navigate('/forum'));
  };

  return (
    <Layout>
      <article className="container max-w-4xl py-10 md:py-12">
        <Link
          to="/forum"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para o fórum
        </Link>

        {/* Fora do ar: só autor e admin chegam aqui */}
        {thread.status === 'pending' && (
          <div className="mb-6 flex gap-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-4 text-sm">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-yellow-500" />
            <div className="space-y-1">
              <p className="font-medium text-yellow-500">Aguardando aprovação</p>
              <p className="text-muted-foreground">
                Só você e a moderação veem este tópico por enquanto.
                {thread.sensitive.length > 0 &&
                  ` O filtro achou algo parecido com ${joinPt(thread.sensitive)}. Se foi engano, espere a moderação; se não, edite e tire o dado.`}
              </p>
            </div>
          </div>
        )}
        {thread.status === 'rejected' && (
          <div className="mb-6 flex gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div className="space-y-1">
              <p className="font-medium text-destructive">Recusado pela moderação</p>
              <p className="text-muted-foreground">
                {thread.rejection_reason ? `Motivo: ${thread.rejection_reason}. ` : ''}
                {thread.can_edit && 'Você pode editar e reenviar; ele volta para a fila.'}
              </p>
            </div>
          </div>
        )}

        <header className="mb-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-primary/10 text-primary hover:bg-primary/20">
              {categoryLabel(meta?.categories, thread.category)}
            </Badge>
            {thread.pinned && (
              <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
                <Pin className="h-3 w-3" />
                fixado
              </Badge>
            )}
            {thread.locked && (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <Lock className="h-3 w-3" />
                trancado
              </Badge>
            )}
          </div>

          <h1 className="text-2xl font-bold leading-tight md:text-4xl break-words">{thread.title}</h1>

          <div className="flex flex-wrap items-center gap-4 border-t border-border/50 pt-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-border">
                <AvatarImage src={thread.author.avatar_url || ''} />
                <AvatarFallback className="bg-primary/10 font-mono text-sm text-primary">
                  {thread.author.username.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">@{thread.author.username}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  {format(new Date(thread.created_at), "d 'de' MMMM 'de' yyyy", { locale: ptBR })}
                  {edited && <span title={new Date(thread.updated_at).toLocaleString('pt-BR')}>· editado</span>}
                </p>
              </div>
            </div>

            {published && (
              <div className="ml-auto">
                <PostVoteButton
                  key={`${thread.id}-${thread.has_voted}`}
                  postId={thread.id}
                  votePath={`/forum/threads/${thread.id}/vote`}
                  initialCount={thread.upvotes_count}
                  initialVoted={thread.has_voted}
                  variant="inline"
                />
              </div>
            )}
          </div>

          {/* ações */}
          <div className="flex flex-wrap items-center gap-1 -ml-2">
            {thread.can_edit && (
              <Button asChild variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
                <Link to={`/forum/${thread.slug}/editar`}>
                  <Pencil className="h-4 w-4" />
                  Editar
                </Link>
              </Button>
            )}
            {(thread.is_author || isAdmin) && (
              <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-destructive" disabled={busy} onClick={remove}>
                <Trash2 className="h-4 w-4" />
                Apagar
              </Button>
            )}
            {published && !thread.is_author && <ReportDialog target={{ thread_id: thread.id }} />}
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-card/50 p-3">
              <span className="mr-1 text-xs uppercase tracking-wide text-muted-foreground">moderação</span>
              {thread.status !== 'published' && (
                <Button size="sm" className="gap-1.5" disabled={busy} onClick={() => act(() => forumApi.approve(thread.id), 'Tópico aprovado')}>
                  <Check className="h-4 w-4" />
                  Aprovar
                </Button>
              )}
              {thread.status !== 'rejected' && (
                <Button size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={reject}>
                  <X className="h-4 w-4" />
                  Recusar
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                disabled={busy}
                onClick={() => act(() => forumApi.moderate(thread.id, { pinned: !thread.pinned }), thread.pinned ? 'Desafixado' : 'Fixado no topo')}
              >
                {thread.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                {thread.pinned ? 'Desafixar' : 'Fixar'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                disabled={busy}
                onClick={() => act(() => forumApi.moderate(thread.id, { locked: !thread.locked }), thread.locked ? 'Destrancado' : 'Trancado')}
              >
                {thread.locked ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {thread.locked ? 'Destrancar' : 'Trancar'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={busy}
                onClick={purge}
              >
                <ShieldX className="h-4 w-4" />
                Apagar de vez
              </Button>
            </div>
          )}
        </header>

        <ForumMarkdown className="mb-14 text-base md:text-lg leading-relaxed">{thread.content}</ForumMarkdown>

        <div className="border-t border-border/50 pt-10">
          {published ? (
            <CommentSection target={{ kind: 'forum', id: thread.id, locked: thread.locked }} />
          ) : (
            <p className="text-sm text-muted-foreground">Os comentários abrem quando o tópico for aprovado.</p>
          )}
        </div>
      </article>
    </Layout>
  );
};

export default ForumThread;
