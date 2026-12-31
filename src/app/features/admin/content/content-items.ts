import { Biome, Equipment, EquipmentType, Plant, Publication, Species } from '../../../shared/model/types/aquarismo';
import { Post } from '../../../shared/model/types/post';

export type ContentKind = 'article' | 'species' | 'plant' | 'biome' | 'equipment';

/** Uma informação do card: rótulo (chave de tradução) e o valor, em texto ou como outra chave de tradução. */
export interface ContentFact {
  label: string;
  text?: string;
  key?: string;
  /** Texto longo: ocupa a linha toda do card e é cortado em poucas linhas. */
  wide?: boolean;
}

/** O que o card mostra, igual para espécie, bioma e equipamento. */
export interface ContentItem {
  uid: string;
  kind: ContentKind;
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  icon: string | null;
  publication: Publication;
  /** Ficha suspensa: fora do site, com o motivo guardado. Artigos nunca são suspensos. */
  suspended: boolean;
  suspensionReason: string | null;
  facts: ContentFact[];
  /** Linha de rodapé (revisão, visualizações), já traduzida pelo template. */
  reviewedAt: string | null;
  views: number | null;
  /** Agrupador do filtro: a família da espécie ou a categoria do artigo. */
  groupSlug: string | null;
  groupName: string | null;
  equipmentType: EquipmentType | null;
  /** Artigos não têm tela de edição: o texto fica no código e vai pelo deploy. */
  editLink: string | null;
  /** Prévia da página do site, que abre mesmo em rascunho. */
  viewLink: string;
  search: string;
}

export interface ContentFilters {
  q: string;
  kind: ContentKind | '';
  /** Situação editorial; `SUSPENDED` mostra só as suspensas (sem escolha, elas ficam escondidas). */
  status: Publication | 'SUSPENDED' | '';
  group: string;
  equipmentType: EquipmentType | '';
  /** Vazio = por tipo e nome; `views` = mais vistos primeiro. */
  sort: '' | 'views';
}

export const EMPTY_FILTERS: ContentFilters = { q: '', kind: '', status: '', group: '', equipmentType: '', sort: '' };

const KIND_ORDER: Record<ContentKind, number> = { article: 0, species: 1, plant: 2, biome: 3, equipment: 4 };

const EQUIPMENT_ICONS: Record<EquipmentType, string> = {
  FILTER: '🌀',
  HEATER: '🔥',
  LIGHTING: '💡',
  CO2: '🫧',
  PUMP: '💨',
  TEST_KIT: '🧪',
  SUBSTRATE: '🏖️',
  FERTILIZER: '🌱',
  HARDSCAPE: '🪨',
  FURNITURE: '🗄️',
  OTHER: '📦',
};

const range = (min: number | null, max: number | null, unit: string): string | undefined =>
  min === null && max === null ? undefined : min === max || max === null ? `${min} ${unit}` : min === null ? `${max} ${unit}` : `${min}–${max} ${unit}`;

const facts = (list: [string, string | undefined, string?, boolean?][]): ContentFact[] =>
  list.flatMap(([label, text, key, wide]): ContentFact[] => (key ? [{ label, key }] : text ? [{ label, text, ...(wide && { wide }) }] : []));

const haystack = (...parts: (string | null | undefined)[]): string =>
  parts
    .filter(Boolean)
    .join(' ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const suspension = (c: { status: string; suspensionReason?: string | null }) => ({
  suspended: c.status === 'SUSPENDED',
  suspensionReason: c.status === 'SUSPENDED' ? (c.suspensionReason ?? null) : null,
});

export function articleItem(p: Post): ContentItem {
  return {
    uid: `article:${p.id}`,
    kind: 'article',
    id: p.id,
    slug: p.slug,
    title: p.title,
    subtitle: null,
    imageUrl: p.imageUrl || null,
    icon: null,
    publication: p.published ? 'PUBLISHED' : 'DRAFT',
    suspended: false,
    suspensionReason: null,
    facts: facts([
      ['ADMIN.CONTENT.FACT.CATEGORY', p.categoryName],
      ['ADMIN.CONTENT.FACT.READING', p.readingTime],
      ['ADMIN.CONTENT.FACT.PUBLISHED_ON', p.publishedAt ? new Date(p.publishedAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : undefined],
    ]),
    reviewedAt: null,
    views: p.views ?? 0,
    groupSlug: p.categoryId || null,
    groupName: p.categoryName || null,
    equipmentType: null,
    editLink: null,
    viewLink: `/admin/preview/articles/${p.slug}`,
    search: haystack(p.title, p.description, p.categoryName),
  };
}

export function speciesItem(s: Species): ContentItem {
  return {
    uid: `species:${s.id}`,
    kind: 'species',
    id: s.id,
    slug: s.slug,
    title: s.commonName,
    subtitle: s.scientificName,
    imageUrl: s.imageUrl,
    icon: null,
    publication: s.publication,
    ...suspension(s),
    facts: facts([
      ['ADMIN.CONTENT.FACT.FAMILY', s.family?.scientificName],
      ['ADMIN.CONTENT.FACT.SIZE', `${s.adultSizeCm} cm`],
      ['ADMIN.CONTENT.FACT.VOLUME', `${s.minVolumeL} L`],
      ['ADMIN.CONTENT.FACT.TEMPERATURE', `${s.tempMinC}–${s.tempMaxC} °C`],
      ['ADMIN.CONTENT.FACT.DIFFICULTY', undefined, `FISH.DIFFICULTY_VALUE.${s.difficulty}`],
    ]),
    reviewedAt: s.lastReviewedAt,
    views: s.views ?? 0,
    groupSlug: s.family?.slug ?? null,
    groupName: s.family?.name ?? null,
    equipmentType: null,
    editLink: `/admin/content/species/${s.slug}`,
    viewLink: `/admin/preview/fish/${s.slug}`,
    search: haystack(s.commonName, s.scientificName, ...s.otherNames, s.family?.name, s.region),
  };
}

export function plantItem(p: Plant): ContentItem {
  return {
    uid: `plant:${p.id}`,
    kind: 'plant',
    id: p.id,
    slug: p.slug,
    title: p.commonName,
    subtitle: p.scientificName,
    imageUrl: p.imageUrl,
    icon: '🌿',
    publication: p.publication,
    ...suspension(p),
    facts: facts([
      ['PLANTS.PLACEMENT', undefined, `PLANTS.PLACEMENT_VALUE.${p.placement}`],
      ['PLANTS.HEIGHT', `${p.maxHeightCm} cm`],
      ['PLANTS.LIGHT_SHORT', undefined, `PLANTS.LEVEL_VALUE.${p.light}`],
      ['PLANTS.TEMPERATURE_SHORT', `${p.tempMinC}–${p.tempMaxC} °C`],
      ['PLANTS.DIFFICULTY', undefined, `PLANTS.DIFFICULTY_VALUE.${p.difficulty}`],
    ]),
    reviewedAt: p.lastReviewedAt,
    views: p.views ?? 0,
    groupSlug: null,
    groupName: null,
    equipmentType: null,
    editLink: `/admin/content/plants/${p.slug}`,
    viewLink: `/admin/preview/plants/${p.slug}`,
    search: haystack(p.commonName, p.scientificName, ...p.otherNames, p.botanicalFamily, p.region),
  };
}

export function biomeItem(b: Biome): ContentItem {
  return {
    uid: `biome:${b.id}`,
    kind: 'biome',
    id: b.id,
    slug: b.slug,
    title: b.name,
    subtitle: b.region,
    imageUrl: b.imageUrl,
    icon: '🌿',
    publication: b.publication,
    ...suspension(b),
    facts: facts([
      ['ADMIN.CONTENT.FACT.TEMPERATURE', `${b.tempMinC}–${b.tempMaxC} °C`],
      ['ADMIN.CONTENT.FACT.PH', `${b.phMin}–${b.phMax}`],
      ['ADMIN.CONTENT.FACT.FISH', String(b.species.length)],
      ['ADMIN.CONTENT.FACT.TECH', undefined, `BIOME_DATA.TECH_LEVEL.${b.techLevel}`],
    ]),
    reviewedAt: null,
    views: b.views ?? 0,
    groupSlug: null,
    groupName: null,
    equipmentType: null,
    editLink: `/admin/content/biomes/${b.slug}`,
    viewLink: `/admin/preview/biomes/${b.slug}`,
    search: haystack(b.name, b.region, b.description),
  };
}

export function equipmentItem(e: Equipment): ContentItem {
  return {
    uid: `equipment:${e.id}`,
    kind: 'equipment',
    id: e.id,
    slug: e.slug,
    title: e.name,
    subtitle: null,
    imageUrl: e.imageUrl,
    icon: EQUIPMENT_ICONS[e.type] ?? EQUIPMENT_ICONS.OTHER,
    publication: e.publication,
    ...suspension(e),
    facts: facts([
      ['ADMIN.CONTENT.FACT.TYPE', undefined, `EQUIPMENT_TYPE.${e.type}`],
      ['ADMIN.CONTENT.FACT.SIZING', e.sizingNote ?? undefined, undefined, true],
      ['ADMIN.CONTENT.FACT.TANK', range(e.minVolumeL, e.maxVolumeL, 'L')],
      ['ADMIN.CONTENT.FACT.TECH', undefined, `BIOME_DATA.TECH_LEVEL.${e.techLevel}`],
    ]),
    reviewedAt: null,
    views: e.views ?? 0,
    groupSlug: null,
    groupName: null,
    equipmentType: e.type,
    editLink: `/admin/content/equipment/${e.slug}`,
    viewLink: `/admin/preview/equipment/${e.slug}`,
    search: haystack(e.name, e.type, e.description, e.sizingNote),
  };
}

/** Aplica busca e filtros; ordena por tipo e nome, ou pelos mais vistos. */
export function filterItems(items: ContentItem[], f: ContentFilters): ContentItem[] {
  const words = haystack(f.q).split(/\s+/).filter(Boolean);
  return items
    .filter(
      (i) =>
        (!f.kind || i.kind === f.kind) &&
        (f.status === 'SUSPENDED' ? i.suspended : !i.suspended && (!f.status || i.publication === f.status)) &&
        (!f.group || i.groupSlug === f.group) &&
        (!f.equipmentType || i.equipmentType === f.equipmentType) &&
        words.every((w) => i.search.includes(w)),
    )
    .sort((a, b) =>
      f.sort === 'views'
        ? (b.views ?? 0) - (a.views ?? 0) || a.title.localeCompare(b.title, 'pt-BR')
        : KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title, 'pt-BR'),
    );
}
