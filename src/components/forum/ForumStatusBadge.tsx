import { Clock, XCircle } from 'lucide-react';
import type { ForumThreadStatus } from '@/types';

export function ForumStatusBadge({ status }: { status: ForumThreadStatus }) {
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-yellow-500/40 bg-yellow-500/10 px-1.5 py-0.5 text-yellow-500">
        <Clock className="h-3 w-3" />
        aguardando aprovação
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-destructive/40 bg-destructive/10 px-1.5 py-0.5 text-destructive">
        <XCircle className="h-3 w-3" />
        recusado
      </span>
    );
  }
  return null;
}
