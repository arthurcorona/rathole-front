import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';

// Markdown de usuário. O fórum é só texto:
//  - sem HTML cru (padrão do react-markdown);
//  - nenhuma imagem é carregada, nem do próprio site: `![...](url)` vira um link marcado
//    "imagem", e quem quiser abre por conta própria. Carregar a imagem entregaria o IP
//    de quem lê a um servidor de terceiro;
//  - links abrem em outra aba com nofollow/ugc (conteúdo de usuário).
export function ForumMarkdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('prose prose-invert prose-primary max-w-none break-words', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, href, children: label, ...rest }) => (
            <a href={href} target="_blank" rel="nofollow ugc noopener noreferrer" {...rest}>
              {label}
            </a>
          ),
          img: ({ src }) => {
            const url = typeof src === 'string' ? src : '';
            let host = '';
            try {
              host = new URL(url).host;
            } catch {
              // endereço inválido: mostra só o aviso
            }
            return (
              <a
                href={url || undefined}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
                className="not-prose inline-flex items-center gap-1.5 rounded border border-border/60 px-2 py-0.5 text-xs text-muted-foreground no-underline hover:text-foreground"
                title="O fórum é só texto: imagens não são carregadas"
              >
                <ImageOff className="h-3.5 w-3.5" />
                imagem{host ? `: ${host}` : ''}
              </a>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
