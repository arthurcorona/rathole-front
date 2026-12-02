import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowUp, Lock, MessageSquare, Pin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { categoryLabel, plainExcerpt } from '@/lib/forum';
import type { ForumCategory, ForumThreadSummary } from '@/types';
import { ForumStatusBadge } from './ForumStatusBadge';

interface ForumThreadCardProps {
  thread: ForumThreadSummary;
  categories?: ForumCategory[];
  /** em "meus tópicos": mostra o status (pendente, recusado) */
  showStatus?: boolean;
}

export function ForumThreadCard({ thread, categories, showStatus }: ForumThreadCardProps) {
  const excerpt = plainExcerpt(thread.excerpt);

  return (
    <Link to={`/forum/${thread.slug}`} className="group flex gap-4 py-5">
      {/* votos (votar é na página do tópico) */}
      <div
        className={`flex h-14 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border ${
          thread.has_voted ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border/60 text-muted-foreground'
        }`}
        title={`${thread.upvotes_count} ${thread.upvotes_count === 1 ? 'voto' : 'votos'}`}
      >
        <ArrowUp className="h-4 w-4" />
        <span className="text-sm font-bold tabular-nums">{thread.upvotes_count}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
          <Badge className="border-0 bg-primary/10 text-primary hover:bg-primary/20">
            {categoryLabel(categories, thread.category)}
          </Badge>
          {thread.pinned && (
            <span className="inline-flex items-center gap-1 text-primary" title="Fixado pela moderação">
              <Pin className="h-3.5 w-3.5" />
              fixado
            </span>
          )}
          {thread.locked && (
            <span className="inline-flex items-center gap-1 text-muted-foreground" title="Não aceita comentários novos">
              <Lock className="h-3.5 w-3.5" />
              trancado
            </span>
          )}
          {showStatus && <ForumStatusBadge status={thread.status} />}
        </div>

        <h3 className="text-base font-bold leading-snug tracking-tight transition-colors group-hover:text-primary md:text-lg">
          {thread.title}
        </h3>

        {excerpt && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{excerpt}</p>}

        {showStatus && thread.status === 'rejected' && thread.rejection_reason && (
          <p className="mt-1 text-sm text-destructive">Motivo: {thread.rejection_reason}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="font-semibold text-primary">@{thread.author.username}</span>
          <span>·</span>
          <span title={new Date(thread.last_activity_at).toLocaleString('pt-BR')}>
            {formatDistanceToNow(new Date(thread.last_activity_at), { addSuffix: true, locale: ptBR })}
          </span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            {thread.comments_count}
          </span>
        </div>
      </div>
    </Link>
  );
}
