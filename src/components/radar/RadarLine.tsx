import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronRight, Star } from 'lucide-react';
import type { RadarItem } from '@/types';

/** Uma notícia do radar em linha: título, fonte e, se pedido, o dia em que foi publicada. */
export function RadarLine({
  item,
  showDate,
  onOpen,
}: {
  item: RadarItem;
  showDate?: boolean;
  onOpen: (item: RadarItem) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="group -mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium leading-snug group-hover:text-primary transition-colors">
            {item.title}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {item.source}
            {item.tier === 'public' && (
              <span className="text-primary">
                {' · '}
                <Star className="inline h-3 w-3 -mt-0.5 fill-current" /> destaque
              </span>
            )}
            {showDate && item.approved_at && (
              <> · {format(new Date(item.approved_at), 'dd/MM', { locale: ptBR })}</>
            )}
          </span>
        </span>
        <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </button>
    </li>
  );
}
