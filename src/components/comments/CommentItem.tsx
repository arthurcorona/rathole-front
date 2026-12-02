import { useState } from 'react';
import { User as UserIcon, Reply, Trash2, Clock, Check } from "lucide-react";
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CommentForm } from './CommentForm';
import type { CommentTarget, CommentWithAuthor } from './CommentSection';
import { ReportDialog } from '@/components/forum/ReportDialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { api, forumApi } from '@/lib/api';
import { toast } from 'sonner';

interface CommentItemProps {
  comment: CommentWithAuthor;
  target: CommentTarget;
  onReplyAdded?: () => void;
  onDeleted?: () => void;
  depth?: number;
}

export function CommentItem({ comment, target, onReplyAdded, onDeleted, depth = 0 }: CommentItemProps) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { user, isAdmin } = useAuth();
  const isForum = target.kind === 'forum';
  const isOwn = !!user && !!comment.user_id && user.id === comment.user_id;
  const canDelete = !comment.removed && (isAdmin || isOwn);
  // no fórum: só logado responde, e tópico trancado só aceita resposta do admin
  const canReply =
    depth < 2 && !comment.removed && !comment.pending &&
    (!isForum || (!!user && (!target.locked || isAdmin)));

  const displayName = comment.user?.username || comment.guest_name || 'Anônimo';
  const avatarUrl = comment.user?.avatar_url;

  const isNested = depth > 0;

  const handleReplySuccess = () => {
    setShowReplyForm(false);
    onReplyAdded?.();
  };

  const handleDelete = async () => {
    if (!window.confirm('Excluir este comentário? Esta ação não pode ser desfeita.')) return;
    setIsBusy(true);
    try {
      await api.delete(`/comments/${comment.id}`);
      toast.success('Comentário excluído');
      onDeleted?.();
    } catch (error) {
      toast.error('Erro ao excluir comentário');
    } finally {
      setIsBusy(false);
    }
  };

  const handleApprove = async () => {
    setIsBusy(true);
    try {
      await forumApi.approveComment(comment.id);
      toast.success('Comentário aprovado');
      onReplyAdded?.();
    } catch {
      toast.error('Erro ao aprovar comentário');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className={`${isNested ? 'ml-4 sm:ml-8 pl-4 border-l-2 border-border/50' : ''}`}>
      {comment.removed ? (
        <p className="py-4 text-sm italic text-muted-foreground">[comentário removido]</p>
      ) : (
        <div className="flex gap-3 py-4">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarImage src={avatarUrl || ''} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-mono">
              {displayName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-sm">{displayName}</span>

              {/* comentário de conta (não de visitante) */}
              {comment.user && !isForum && (
                <span className="text-xs text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                  <UserIcon className="h-3 w-3 inline mr-0.5" />
                  Usuário
                </span>
              )}

              {comment.pending && (
                <span
                  className="inline-flex items-center gap-1 rounded border border-yellow-500/40 bg-yellow-500/10 px-1.5 py-0.5 text-xs text-yellow-500"
                  title="Parece ter dado sensível. Só o autor e a moderação veem até ser aprovado."
                >
                  <Clock className="h-3 w-3" />
                  em revisão
                </span>
              )}

              <span className="text-xs text-muted-foreground">
                {format(new Date(comment.created_at), "d MMM 'às' HH:mm", { locale: ptBR })}
              </span>
            </div>

            <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap break-words">
              {comment.content}
            </p>

            <div className="flex flex-wrap items-center gap-1 -ml-2">
              {canReply && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1.5"
                  onClick={() => setShowReplyForm(!showReplyForm)}
                >
                  <Reply className="h-3.5 w-3.5" />
                  Responder
                </Button>
              )}

              {isForum && isAdmin && comment.pending && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-primary hover:bg-primary/10 gap-1.5"
                  onClick={handleApprove}
                  disabled={isBusy}
                >
                  <Check className="h-3.5 w-3.5" />
                  Aprovar
                </Button>
              )}

              {canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-muted-foreground hover:text-destructive gap-1.5"
                  onClick={handleDelete}
                  disabled={isBusy}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isBusy ? 'Aguarde…' : 'Excluir'}
                </Button>
              )}

              {isForum && !isOwn && !comment.pending && (
                <ReportDialog target={{ comment_id: comment.id }} variant="link" />
              )}
            </div>

            {showReplyForm && (
              <div className="mt-3 p-3 rounded-lg bg-secondary/30 border border-border/50">
                <CommentForm
                  target={target}
                  parentId={comment.id}
                  onSuccess={handleReplySuccess}
                  onCancel={() => setShowReplyForm(false)}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {comment.replies && comment.replies.length > 0 && (
        <div className="space-y-0">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              target={target}
              onReplyAdded={onReplyAdded}
              onDeleted={onDeleted}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
