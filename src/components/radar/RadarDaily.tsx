import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Radio, ArrowRight, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRadarDaily } from '@/hooks/useRadar';
import { RadarArchiveDialog } from './RadarArchiveDialog';
import { RadarItemDialog } from './RadarItemDialog';
import { RadarLine } from './RadarLine';
import type { RadarItem } from '@/types';

const COMPACT_LIMIT = 6;

/**
 * Card compacto da edição diária (membros), destaques incluídos. Mostra só o topo de hoje:
 * "ver todos" abre um popup com os últimos 7 dias, para o card não esticar a página.
 */
export function RadarDaily() {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [selected, setSelected] = useState<RadarItem | null>(null);
  const today = useRadarDaily({});

  const items = today.data?.items ?? [];
  const dateLabel = today.data?.date
    ? format(parseISO(today.data.date), "EEEE, d 'de' MMMM", { locale: ptBR })
    : null;

  return (
    <Card className="bg-card/60 backdrop-blur-sm border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Radio className="h-5 w-5 text-primary" />
              Radar de hoje
            </CardTitle>
            {dateLabel && <p className="mt-1 text-xs text-muted-foreground capitalize">{dateLabel}</p>}
          </div>
          {today.isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {today.isLoading ? (
          <div className="space-y-2 animate-pulse">
            {[0, 1, 2].map((i) => <div key={i} className="h-9 rounded bg-muted/40" />)}
          </div>
        ) : today.isError ? (
          <p className="text-sm text-muted-foreground">Não deu para carregar o radar agora.</p>
        ) : items.length === 0 ? (
          <div className="rounded-md border border-dashed border-border/70 p-4 text-center text-sm text-muted-foreground">
            A edição de hoje ainda não saiu. Volte mais tarde ou veja os últimos dias.
          </div>
        ) : (
          <ul className="space-y-0.5">
            {items.slice(0, COMPACT_LIMIT).map((item) => (
              <RadarLine key={item.id} item={item} onOpen={setSelected} />
            ))}
          </ul>
        )}

        <div className="mt-3 flex items-center justify-between">
          {items.length > COMPACT_LIMIT && (
            <span className="text-xs text-muted-foreground">+{items.length - COMPACT_LIMIT} hoje</span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-8 gap-1 text-xs text-primary hover:bg-primary/10"
            onClick={() => setArchiveOpen(true)}
          >
            ver todos <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>

      <RadarItemDialog item={selected} onClose={() => setSelected(null)} />
      <RadarArchiveDialog open={archiveOpen} onOpenChange={setArchiveOpen} />
    </Card>
  );
}
