import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ForumMarkdown } from '@/components/forum/ForumMarkdown';
import { ForumRules } from '@/components/forum/ForumRules';
import { useAuth } from '@/contexts/AuthContext';
import { useForumAction, useForumMeta, useForumThread } from '@/hooks/useForum';
import { forumApi } from '@/lib/api';
import { apiErrorMessage } from '@/lib/apiError';
import { joinPt } from '@/lib/forum';
import type { ForumThreadInput, ForumWriteResult } from '@/types';

const TITLE_MAX = 200;
const CONTENT_MAX = 20000;

/** /forum/novo e /forum/:slug/editar */
const ForumEditor = () => {
  const { slug } = useParams<{ slug: string }>();
  const editing = !!slug;
  const navigate = useNavigate();
  const { user, isMember, isAdmin } = useAuth();
  const { data: meta } = useForumMeta();
  const { data: thread, isLoading: loadingThread } = useForumThread(slug, user?.id ?? null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');

  // preenche com o tópico (edição) ou com a primeira categoria (novo)
  useEffect(() => {
    if (editing && thread) {
      setTitle(thread.title);
      setContent(thread.content);
      setCategory(thread.category);
    }
  }, [editing, thread]);
  useEffect(() => {
    if (!editing && !category && meta?.categories.length) setCategory(meta.categories[0].slug);
  }, [editing, category, meta]);

  const save = useForumAction(async (body: ForumThreadInput): Promise<{ res: ForumWriteResult; slug: string }> => {
    if (editing && thread) {
      const res = await forumApi.update(thread.id, body);
      return { res, slug: thread.slug };
    }
    const res = await forumApi.create(body);
    return { res, slug: res.thread!.slug };
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 5) return toast.error('Título muito curto (mínimo 5 caracteres)');
    if (content.trim().length < 10) return toast.error('Texto muito curto (mínimo 10 caracteres)');
    if (!category) return toast.error('Escolha uma categoria');

    save.mutate(
      { title: title.trim(), content, category },
      {
        onSuccess: ({ res, slug: target }) => {
          const status = res.status ?? res.thread?.status;
          if (status === 'published') {
            toast.success(res.message);
          } else if (res.sensitive.length > 0) {
            toast.warning('Foi para revisão', {
              description: `O texto parece ter ${joinPt(res.sensitive)}. Só você e a moderação veem até ser aprovado; dá para editar enquanto isso.`,
              duration: 10000,
            });
          } else {
            toast.success(res.message, { description: 'Você recebe a resposta na página do tópico.' });
          }
          navigate(`/forum/${target}`);
        },
        onError: (err) => toast.error(apiErrorMessage(err, 'Não deu para salvar o tópico')),
      },
    );
  };

  if (editing && loadingThread) {
    return (
      <Layout>
        <div className="container max-w-3xl py-12 animate-pulse space-y-4">
          <div className="h-8 w-48 rounded bg-muted" />
          <div className="h-64 rounded bg-muted" />
        </div>
      </Layout>
    );
  }

  if (editing && (!thread || !thread.can_edit)) {
    return (
      <Layout>
        <div className="container max-w-xl py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold">{thread ? 'Este tópico não pode mais ser editado' : 'Tópico não encontrado'}</h1>
          {thread && (
            <p className="text-muted-foreground">
              Depois de aprovado, só membros editam os próprios tópicos. Você ainda pode apagá-lo.
            </p>
          )}
          <Button asChild variant="outline">
            <Link to={thread ? `/forum/${thread.slug}` : '/forum'}>Voltar</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const moderatorEdit = editing && isAdmin && !!thread && !thread.is_author;

  return (
    <Layout>
      <div className="container max-w-3xl py-10 md:py-12">
        <Link
          to={editing && thread ? `/forum/${thread.slug}` : '/forum'}
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {editing ? 'Voltar para o tópico' : 'Voltar para o fórum'}
        </Link>

        <h1 className="mb-2 text-2xl font-bold">
          <span className="text-muted-foreground">~/</span>
          {editing ? 'editar-topico' : 'novo-topico'}
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">
          {moderatorEdit
            ? 'Edição da moderação: o status do tópico não muda ao salvar.'
            : isMember
            ? 'Como membro, você publica direto. Se o texto parecer ter dado sensível, ele vai para revisão antes.'
            : editing && thread?.status === 'rejected'
              ? 'Ao salvar, o tópico volta para a fila de aprovação.'
              : 'Seu tópico passa por aprovação antes de aparecer. Enquanto espera, você ainda pode editar.'}
        </p>

        <ForumRules className="mb-8" />

        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
            <div className="space-y-2">
              <Label htmlFor="forum-title">Título</Label>
              <Input
                id="forum-title"
                value={title}
                maxLength={TITLE_MAX}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Sobre o que é a conversa?"
                className="bg-secondary/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="forum-category">Categoria</Label>
              <select
                id="forum-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-secondary/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                {meta?.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Tabs defaultValue="write">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <TabsList>
                <TabsTrigger value="write">Escrever</TabsTrigger>
                <TabsTrigger value="preview">Visualizar</TabsTrigger>
              </TabsList>
              <span className="text-xs text-muted-foreground">só texto: imagens não aparecem no fórum</span>
            </div>
            <TabsContent value="write" className="mt-0">
              <Textarea
                value={content}
                maxLength={CONTENT_MAX}
                onChange={(e) => setContent(e.target.value)}
                placeholder={'Escreva em Markdown: **negrito**, `código`, [link](https://...), listas com -'}
                className="min-h-[320px] resize-y bg-secondary/50 font-mono text-sm"
              />
              <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
                {content.length.toLocaleString('pt-BR')} / {CONTENT_MAX.toLocaleString('pt-BR')}
              </p>
            </TabsContent>
            <TabsContent value="preview" className="mt-0">
              <div className="min-h-[320px] rounded-md border border-border/60 p-4">
                {content.trim() ? (
                  <ForumMarkdown>{content}</ForumMarkdown>
                ) : (
                  <p className="text-sm text-muted-foreground">Nada para visualizar ainda.</p>
                )}
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => navigate(-1)} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button type="submit" className="gap-2" disabled={save.isPending || !user}>
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {editing ? 'Salvar' : isMember ? 'Publicar' : 'Enviar para aprovação'}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default ForumEditor;
