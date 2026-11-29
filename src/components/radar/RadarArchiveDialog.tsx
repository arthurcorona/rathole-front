import { useMemo, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useRadarDaily } from '@/hooks/useRadar';
import { RadarItemDialog } from './RadarItemDialog';
import { RadarLine } from './RadarLine';
import type { RadarItem } from '@/types';

const DAYS = 7;

// O "dia" do radar é o do fuso de São Paulo, igual ao back.
const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });
const dayKey = (date: Date) => dayFormatter.format(date); // YYYY-MM-DD

function dayLabel(key: string, today: string, yesterday: string) {
  const long = format(parseISO(key), "EEEE, d 'de' MMMM", { locale: ptBR });
  if (key === today) return { tag: 'hoje', long };
  if (key === yesterday) return { tag: 'ontem', long };
  return { tag: null, long };
}

interface RadarArchiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Popup com as notícias do radar dos últimos 7 dias, separadas por dia. */
export function RadarArchiveDialog({ open, onOpenChange }: RadarArchiveDialogProps) {
  const [selected, setSelected] = useState<RadarItem | null>(null);
  const week = useRadarDaily({ days: DAYS }, open);
  const items = week.data?.items;

  // agrupa por dia de publicação (mais recente primeiro); dentro do dia vale a ordem do back (pontuação)
  const groups = useMemo(() => {
    const byDay = new Map<string, RadarItem[]>();
    for (const item of items ?? []) {
      const key = dayKey(new Date(item.approved_at ?? item.created_at));
      const list = byDay.get(key);
      if (list) list.push(item);
      else byDay.set(key, [item]);
    }
    return [...byDay.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [items]);

  const today = dayKey(new Date());
  const yesterday = dayKey(subDays(new Date(), 1));
  const total = items?.length ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-lg border-border/70 bg-card p-0">
        {/* barra estilo terminal, no padrão do site */}
        <div className="flex shrink-0 items-center gap-2 border-b border-code-border bg-muted/10 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-500/70" />
          <span className="ml-2 truncate font-mono text-[11px] text-muted-foreground">radar · últimos {DAYS} dias</span>
        </div>

        <DialogHeader className="shrink-0 space-y-1 px-5 pb-3 pt-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-lg">
            Radar · últimos {DAYS} dias
            {week.isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {total > 0
              ? `${total} ${total === 1 ? 'notícia' : 'notícias'} · clique numa para ver o resumo`
              : 'Notícias publicadas no radar, separadas por dia.'}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-border/50">
          {week.isLoading ? (
            <div className="space-y-2 p-5 animate-pulse">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-9 rounded bg-muted/40" />)}
            </div>
          ) : week.isError ? (
            <div className="space-y-3 p-8 text-center text-sm text-muted-foreground">
              <p>Não deu para carregar o radar agora.</p>
              <Button variant="outline" size="sm" onClick={() => week.refetch()}>
                tentar de novo
              </Button>
            </div>
          ) : groups.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              Nenhuma notícia publicada nos últimos {DAYS} dias.
            </p>
          ) : (
            groups.map(([key, dayItems]) => {
              const label = dayLabel(key, today, yesterday);
              return (
                <section key={key}>
                  <h3 className="sticky top-0 z-10 flex items-center gap-2 border-b border-border/40 bg-card px-5 py-2 font-mono text-[11px] text-muted-foreground">
                    {label.tag && <span className="font-semibold uppercase tracking-wider text-primary">{label.tag}</span>}
                    <span>{label.long}</span>
                    <span className="ml-auto tabular-nums">{dayItems.length}</span>
                  </h3>
                  <ul className="space-y-0.5 px-5 py-2">
                    {dayItems.map((item) => (
                      <RadarLine key={item.id} item={item} onOpen={setSelected} />
                    ))}
                  </ul>
                </section>
              );
            })
          )}
        </div>

        {/* o resumo abre por cima da lista; ao fechar, a lista continua onde estava */}
        <RadarItemDialog item={selected} onClose={() => setSelected(null)} />
      </DialogContent>
    </Dialog>
  );
}
