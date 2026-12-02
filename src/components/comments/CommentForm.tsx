import { useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { User as UserIcon, Send } from "lucide-react";
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { api, forumApi } from "@/lib/api";
import { apiErrorMessage } from '@/lib/apiError';
import { joinPt } from '@/lib/forum';
import type { CommentTarget } from './CommentSection';

// limites do back: blog aceita 5000, mas o formulário do blog sempre limitou a 1000
const MAX_LENGTH: Record<CommentTarget['kind'], number> = { post: 1000, forum: 5000 };

const schemaFor = (max: number) =>
  z.object({
    content: z.string().trim().min(3, 'Comentário muito curto').max(max, 'Comentário muito longo'),
    guest_name: z.string().max(40, 'Nome muito longo').optional(),
  });

type CommentFormData = z.infer<ReturnType<typeof schemaFor>>;

interface CommentFormProps {
  target: CommentTarget;
  parentId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function CommentForm({ target, parentId, onSuccess, onCancel }: CommentFormProps) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isForum = target.kind === 'forum';

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CommentFormData>({
    resolver: zodResolver(schemaFor(MAX_LENGTH[target.kind])),
  });

  const onSubmit = async (data: CommentFormData) => {
    setIsSubmitting(true);

    try {
      if (isForum) {
        const res = await forumApi.comment(target.id, { content: data.content, parent_id: parentId ?? null });
        if (res.pending) {
          toast.warning('Comentário enviado para revisão', {
            description: res.sensitive.length
              ? `O texto parece ter ${joinPt(res.sensitive)}. Só você e a moderação veem até ser aprovado.`
              : 'Só você e a moderação veem até ser aprovado.',
          });
        } else {
          toast.success('Comentário publicado!');
        }
      } else {
        // O backend pega o user_id pelo token se estiver logado
        await api.post('/comments', {
          post_id: target.id,
          content: data.content,
          guest_name: user ? undefined : (data.guest_name || 'Anônimo'),
          parent_id: parentId || null,
        });
        toast.success('Comentário publicado!');
      }

      reset();
      onSuccess?.();
    } catch (error) {
      console.error('Error submitting comment:', error);
      toast.error(apiErrorMessage(error, 'Não foi possível enviar o comentário.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {!user && !isForum && (
        <div className="space-y-2">
          <Label htmlFor="guest_name" className="flex items-center gap-2 text-sm">
            <UserIcon className="h-4 w-4" />
            Seu nome (opcional)
          </Label>
          <Input
            id="guest_name"
            placeholder="Nome para exibição"
            className="bg-secondary/50"
            {...register('guest_name')}
          />
        </div>
      )}

      <div className="space-y-2">
        <Textarea
          placeholder="Escreva seu comentário..."
          className="min-h-24 bg-secondary/50 resize-none"
          {...register('content')}
        />
        {errors.content && (
          <p className="text-sm text-destructive">{errors.content.message}</p>
        )}
      </div>

      <div className="flex items-center justify-between">
        {user && (
          <p className="text-xs text-muted-foreground">
            Comentando como <span className="text-primary font-medium">{user.username}</span>
          </p>
        )}

        <div className="flex gap-2 ml-auto">
          {onCancel && (
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              Cancelar
            </Button>
          )}
          <Button type="submit" size="sm" disabled={isSubmitting} className="gap-2">
            <Send className="h-4 w-4" />
            {isSubmitting ? 'Enviando...' : 'Enviar'}
          </Button>
        </div>
      </div>
    </form>
  );
}
