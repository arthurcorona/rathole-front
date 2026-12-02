import { useState } from 'react';
import { Flag, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { forumApi } from '@/lib/api';
import { apiErrorMessage } from '@/lib/apiError';

interface ReportDialogProps {
  target: { thread_id: string } | { comment_id: string };
  /** 'link': botão pequeno, para a linha de ações do comentário */
  variant?: 'button' | 'link';
}

export function ReportDialog({ target, variant = 'button' }: ReportDialogProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [sending, setSending] = useState(false);
  const what = 'thread_id' in target ? 'tópico' : 'comentário';

  const submit = async () => {
    if (reason.trim().length < 3) {
      toast.error('Conte em poucas palavras o que está errado');
      return;
    }
    setSending(true);
    try {
      const res = await forumApi.report({ ...target, reason: reason.trim() });
      toast.success(res.message);
      setOpen(false);
      setReason('');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Não deu para enviar a denúncia'));
    } finally {
      setSending(false);
    }
  };

  const trigger =
    variant === 'link' ? (
      <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-destructive">
        <Flag className="h-3.5 w-3.5" />
        Denunciar
      </Button>
    ) : (
      <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-destructive">
        <Flag className="h-4 w-4" />
        Denunciar
      </Button>
    );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next && !user) {
          toast.error('Entre na sua conta para denunciar');
          return;
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Denunciar {what}</DialogTitle>
          <DialogDescription>
            A moderação recebe o aviso na hora. Não copie aqui o dado sensível: diga só o que está errado.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          placeholder="Ex.: tem o CPF e o endereço de uma pessoa"
          className="min-h-24 resize-none bg-secondary/50"
        />
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={sending}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={submit} disabled={sending} className="gap-2">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            Enviar denúncia
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
