import type { ForumCategory } from '@/types';

export function categoryLabel(categories: ForumCategory[] | undefined, slug: string) {
  return categories?.find((c) => c.slug === slug)?.label ?? slug;
}

/** Texto corrido para o resumo da lista: tira a marcação mais comum do Markdown. */
export function plainExcerpt(markdown: string | undefined, max = 220) {
  if (!markdown) return '';
  const text = markdown
    .replace(/```[\s\S]*?(```|$)/g, ' ') // blocos de código
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // imagens
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> texto
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '') // título, citação e marcador de lista no começo da linha
    .replace(/(\*\*|__|~~|`)/g, '') // negrito, riscado, código
    .replace(/(^|\W)[*_](\S[^*_]*?\S|\S)[*_](?=\W|$)/g, '$1$2') // itálico
    .replace(/\|/g, ' ') // tabela
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** "CPF, email e telefone" */
export function joinPt(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}
