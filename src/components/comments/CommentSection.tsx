import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Loader2, Lock } from 'lucide-react';
import { CommentForm } from './CommentForm';
import { CommentItem } from './CommentItem';
import { api } from "@/lib/api";
import { Comment } from "@/types";
import { useAuth } from '@/contexts/AuthContext';

export interface CommentWithAuthor extends Comment {
  replies?: CommentWithAuthor[];
}

/**
 * Onde os comentários vivem: post do blog (aceita visitante sem conta) ou tópico do
 * fórum (só logado; o back devolve em ordem de conversa e marca os em revisão).
 */
export type CommentTarget =
  | { kind: 'post'; id: string }
  | { kind: 'forum'; id: string; locked?: boolean };

const commentsUrl = (target: CommentTarget) =>
  target.kind === 'post' ? `/posts/${target.id}/comments` : `/forum/threads/${target.id}/comments`;

interface CommentSectionProps {
  target: CommentTarget;
}

export function CommentSection({ target }: CommentSectionProps) {
  const { user, isAdmin } = useAuth();
  const [comments, setComments] = useState<CommentWithAuthor[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchComments = async () => {
    try {
      const response = await api.get<Comment[]>(commentsUrl(target));
      const rawComments = response.data;

      // Threads
      const commentsMap = new Map<string, CommentWithAuthor>();
      const rootComments: CommentWithAuthor[] = [];

      rawComments.forEach((c) => {
        commentsMap.set(c.id, { ...c, replies: [] });
      });

      // associa cada resposta ao pai; sem pai, é comentário raiz
      commentsMap.forEach((comment) => {
        if (comment.parent_id) {
          commentsMap.get(comment.parent_id)?.replies?.push(comment);
        } else {
          rootComments.push(comment);
        }
      });

      setComments(rootComments);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // recarrega ao trocar de conta: no fórum, o autor vê os próprios comentários em revisão
  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.kind, target.id, user?.id]);

  const countTotalComments = (list: CommentWithAuthor[]): number => {
    return list.reduce((acc, comment) => {
      const self = comment.removed || comment.pending ? 0 : 1;
      return acc + self + (comment.replies ? countTotalComments(comment.replies) : 0);
    }, 0);
  };

  const totalComments = countTotalComments(comments);
  const isForum = target.kind === 'forum';
  const locked = isForum && !!target.locked && !isAdmin;

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">
          Comentários
          {totalComments > 0 && (
            <span className="ml-2 text-sm text-muted-foreground font-normal">
              ({totalComments})
            </span>
          )}
        </h2>
      </div>

      {locked ? (
        <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/50 p-4 text-sm text-muted-foreground">
          <Lock className="h-4 w-4" />
          Tópico trancado pela moderação: não aceita comentários novos.
        </div>
      ) : isForum && !user ? (
        <div className="rounded-lg border border-border/50 bg-card/50 p-4 text-center text-sm text-muted-foreground">
          <Link to="/login" className="text-primary hover:underline">
            Entre na sua conta
          </Link>{' '}
          para comentar no fórum.
        </div>
      ) : (
        <div className="p-4 rounded-lg bg-card/50 border border-border/50">
          <CommentForm target={target} onSuccess={fetchComments} />
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>{locked ? 'Nenhum comentário.' : 'Seja o primeiro a comentar!'}</p>
        </div>
      ) : (
        <div className="divide-y divide-border/50">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              target={target}
              onReplyAdded={fetchComments}
              onDeleted={fetchComments}
            />
          ))}
        </div>
      )}
    </section>
  );
}
