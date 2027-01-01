import { Biome, Equipment, Plant, Species } from './types/aquarismo';
import { Post } from './types/post';

/** Tipos de item do catálogo geral, na ordem em que aparecem. */
export const ENTRY_KINDS = ['fish', 'plant', 'biome', 'equipment', 'article'] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

/** Uma linha de informação do card: texto já pronto ou chave de tradução. */
export interface EntryMeta {
  text?: string;
  key?: string;
}

/**
 * Um item do catálogo geral (peixe, planta, bioma, equipamento ou artigo) no mesmo formato, para a página
 * `/catalog` e para a busca da home usarem a mesma lista.
 */
export interface CatalogEntry {
  kind: EntryKind;
  slug: string;
  title: string;
  /** Nome científico (peixes e plantas). */
  subtitle: string | null;
  imageUrl: string | null;
  /** Caminho público da página do item (sem o prefixo de idioma). */
  link: string;
  meta: EntryMeta | null;
  views: number;
  /** Data usada para "mais recentes" (publicação, senão criação). */
  date: string | null;
  /** Texto de busca: tudo o que a pessoa pode digitar, já sem acento nem caixa. */
  search: string;
}

/** Minúsculo, sem acento, com hífen e espaços tratados como um só espaço ("limpa-vidro" = "limpa vidro"). */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const haystack = (...parts: (string | null | undefined)[]) => fold(parts.filter(Boolean).join(' '));

export function fishEntry(s: Species): CatalogEntry {
  return {
    kind: 'fish',
    slug: s.slug,
    title: s.commonName,
    subtitle: s.scientificName,
    imageUrl: s.imageUrl,
    link: `/fish/${s.slug}`,
    meta: s.family ? { text: s.family.name } : null,
    views: s.views ?? 0,
    date: s.publishedAt ?? s.createdAt ?? null,
    search: haystack(s.commonName, s.scientificName, ...s.otherNames, s.family?.name, s.region),
  };
}

export function plantEntry(p: Plant): CatalogEntry {
  return {
    kind: 'plant',
    slug: p.slug,
    title: p.commonName,
    subtitle: p.scientificName,
    imageUrl: p.imageUrl,
    link: `/plants/${p.slug}`,
    meta: { key: `PLANTS.PLACEMENT_VALUE.${p.placement}` },
    views: p.views ?? 0,
    date: p.publishedAt ?? p.createdAt ?? null,
    search: haystack(p.commonName, p.scientificName, ...p.otherNames, p.botanicalFamily, p.region),
  };
}

export function biomeEntry(b: Biome): CatalogEntry {
  return {
    kind: 'biome',
    slug: b.slug,
    title: b.name,
    subtitle: null,
    imageUrl: b.imageUrl,
    link: `/biomes/${b.slug}`,
    meta: b.region ? { text: b.region } : null,
    views: b.views ?? 0,
    date: b.createdAt ?? null,
    search: haystack(b.name, b.region, b.description),
  };
}

export function equipmentEntry(e: Equipment): CatalogEntry {
  return {
    kind: 'equipment',
    slug: e.slug,
    title: e.name,
    subtitle: null,
    imageUrl: e.imageUrl,
    link: `/equipment/${e.slug}`,
    meta: { key: `EQUIPMENT_TYPE.${e.type}` },
    views: e.views ?? 0,
    date: e.createdAt ?? null,
    search: haystack(e.name, e.description),
  };
}

export function articleEntry(p: Post): CatalogEntry {
  return {
    kind: 'article',
    slug: p.slug,
    title: p.title,
    subtitle: null,
    imageUrl: p.imageUrl || null,
    link: `/articles/${p.slug}`,
    meta: p.categoryName ? { text: p.categoryName } : null,
    views: Number(p.views ?? 0),
    date: p.publishedAt ?? p.createdAt ?? null,
    search: haystack(p.title, p.description, p.categoryName),
  };
}

/** Os itens que têm todas as palavras digitadas (em qualquer ordem); sem texto, todos. */
export function filterEntries(entries: CatalogEntry[], query: string, kind: EntryKind | '' = ''): CatalogEntry[] {
  const words = fold(query).split(' ').filter(Boolean);
  return entries.filter((e) => (!kind || e.kind === kind) && words.every((w) => e.search.includes(w)));
}

/** Quantos itens de cada tipo (e o total), já considerando a busca. */
export function countByKind(entries: CatalogEntry[], query: string): Record<EntryKind | 'all', number> {
  const found = filterEntries(entries, query);
  const counts = { all: found.length, fish: 0, plant: 0, biome: 0, equipment: 0, article: 0 };
  for (const e of found) counts[e.kind]++;
  return counts;
}

const byName = (a: CatalogEntry, b: CatalogEntry) => a.title.localeCompare(b.title, 'pt-BR');

/** Ordem do catálogo: por tipo e, dentro dele, por nome. */
export function sortByKindAndName(entries: CatalogEntry[]): CatalogEntry[] {
  return [...entries].sort((a, b) => ENTRY_KINDS.indexOf(a.kind) - ENTRY_KINDS.indexOf(b.kind) || byName(a, b));
}

/** Destaques: os mais vistos primeiro, e os mais recentes onde ainda ninguém leu. */
export function highlights(entries: CatalogEntry[], limit: number): CatalogEntry[] {
  return [...entries].sort((a, b) => b.views - a.views || (b.date ?? '').localeCompare(a.date ?? '') || byName(a, b)).slice(0, limit);
}
