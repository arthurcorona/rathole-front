import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Regras do fórum: aparecem na lista e no formulário de tópico. */
export function ForumRules({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-lg border border-code-border bg-code-bg/60 p-4 text-sm', className)}>
      <p className="mb-2 flex items-center gap-2 font-semibold">
        <ShieldAlert className="h-4 w-4 text-primary" />
        Regras do fórum
      </p>
      <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
        <li>
          Nada de dado pessoal de outra pessoa: CPF, RG, endereço, telefone, email, placa, foto ou documento.
          Vale também para resultado de consulta OSINT ou do CSI sobre gente real.
        </li>
        <li>Nada de senha, token, chave de acesso, base vazada ou link para vazamento.</li>
        <li>O fórum é só texto: imagens não são exibidas.</li>
        <li>Sem spam, propaganda ou ataque pessoal.</li>
        <li>
          Tópico de quem não é membro passa por aprovação. Texto que parece ter dado sensível vai para revisão,
          mesmo de membro.
        </li>
        <li>
          Viu algo que não devia estar aqui? Use <strong className="text-foreground">denunciar</strong>. Sem conta,
          escreva pelo contato da página{' '}
          <Link to="/about" className="text-primary hover:underline">
            Sobre
          </Link>
          .
        </li>
      </ul>
    </div>
  );
}
