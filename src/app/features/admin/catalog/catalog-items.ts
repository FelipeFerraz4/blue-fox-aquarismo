import { BIOME_GUIDES } from '../../../shared/model/article-species';
import { Biome, Equipment, EquipmentType, Publication, Species } from '../../../shared/model/types/aquarismo';

export type CatalogKind = 'species' | 'biome' | 'equipment';

/** Uma informação do card: rótulo (chave de tradução) e o valor, em texto ou como outra chave de tradução. */
export interface CatalogFact {
  label: string;
  text?: string;
  key?: string;
  /** Texto longo: ocupa a linha toda do card e é cortado em poucas linhas. */
  wide?: boolean;
}

/** O que o card mostra, igual para espécie, bioma e equipamento. */
export interface CatalogItem {
  uid: string;
  kind: CatalogKind;
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  icon: string | null;
  publication: Publication;
  facts: CatalogFact[];
  /** Linha de rodapé (revisão, visualizações), já traduzida pelo template. */
  reviewedAt: string | null;
  views: number | null;
  familySlug: string | null;
  familyName: string | null;
  equipmentType: EquipmentType | null;
  editLink: string | null;
  /** Página do site (ficha) ou guia do assunto; só entra quando existe uma página para abrir. */
  viewLink: string | null;
  viewIsGuide: boolean;
  search: string;
}

export interface CatalogFilters {
  q: string;
  kind: CatalogKind | '';
  status: Publication | '';
  family: string;
  equipmentType: EquipmentType | '';
}

export const EMPTY_FILTERS: CatalogFilters = { q: '', kind: '', status: '', family: '', equipmentType: '' };

const KIND_ORDER: Record<CatalogKind, number> = { species: 0, biome: 1, equipment: 2 };

const EQUIPMENT_ICONS: Record<EquipmentType, string> = {
  FILTER: '🌀',
  HEATER: '🔥',
  LIGHTING: '💡',
  CO2: '🫧',
  PUMP: '💨',
  TEST_KIT: '🧪',
  SUBSTRATE: '🪨',
  OTHER: '📦',
};

const range = (min: number | null, max: number | null, unit: string): string | undefined =>
  min === null && max === null ? undefined : min === max || max === null ? `${min} ${unit}` : min === null ? `${max} ${unit}` : `${min}–${max} ${unit}`;

const facts = (list: [string, string | undefined, string?, boolean?][]): CatalogFact[] =>
  list.flatMap(([label, text, key, wide]): CatalogFact[] => (key ? [{ label, key }] : text ? [{ label, text, ...(wide && { wide }) }] : []));

const haystack = (...parts: (string | null | undefined)[]): string =>
  parts
    .filter(Boolean)
    .join(' ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function speciesItem(s: Species): CatalogItem {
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
    facts: facts([
      ['ADMIN.CATALOG.FACT.FAMILY', s.family?.scientificName],
      ['ADMIN.CATALOG.FACT.SIZE', `${s.adultSizeCm} cm`],
      ['ADMIN.CATALOG.FACT.VOLUME', `${s.minVolumeL} L`],
      ['ADMIN.CATALOG.FACT.TEMPERATURE', `${s.tempMinC}–${s.tempMaxC} °C`],
      ['ADMIN.CATALOG.FACT.DIFFICULTY', undefined, `FISH.DIFFICULTY_VALUE.${s.difficulty}`],
    ]),
    reviewedAt: s.lastReviewedAt,
    views: s.views ?? 0,
    familySlug: s.family?.slug ?? null,
    familyName: s.family?.name ?? null,
    equipmentType: null,
    editLink: `/admin/catalog/species/${s.slug}`,
    viewLink: `/admin/preview/fish/${s.slug}`,
    viewIsGuide: false,
    search: haystack(s.commonName, s.scientificName, ...s.otherNames, s.family?.name, s.region),
  };
}

/** `guides`: slugs dos artigos que têm página (o link só aparece quando há o que abrir). */
export function biomeItem(b: Biome, guides: readonly string[]): CatalogItem {
  const guide = BIOME_GUIDES[b.slug];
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
    facts: facts([
      ['ADMIN.CATALOG.FACT.TEMPERATURE', `${b.tempMinC}–${b.tempMaxC} °C`],
      ['ADMIN.CATALOG.FACT.PH', `${b.phMin}–${b.phMax}`],
      ['ADMIN.CATALOG.FACT.FISH', String(b.species.length)],
      ['ADMIN.CATALOG.FACT.TECH', undefined, `BIOME_DATA.TECH_LEVEL.${b.techLevel}`],
    ]),
    reviewedAt: null,
    views: null,
    familySlug: null,
    familyName: null,
    equipmentType: null,
    editLink: null,
    viewLink: guide && guides.includes(guide) ? `/admin/preview/articles/${guide}` : null,
    viewIsGuide: true,
    search: haystack(b.name, b.region, b.description),
  };
}

export function equipmentItem(e: Equipment, guides: readonly string[]): CatalogItem {
  return {
    uid: `equipment:${e.id}`,
    kind: 'equipment',
    id: e.id,
    slug: e.slug,
    title: e.name,
    subtitle: null,
    imageUrl: null,
    icon: EQUIPMENT_ICONS[e.type] ?? EQUIPMENT_ICONS.OTHER,
    publication: e.publication,
    facts: facts([
      ['ADMIN.CATALOG.FACT.TYPE', undefined, `ADMIN.CATALOG.EQUIPMENT_TYPE.${e.type}`],
      ['ADMIN.CATALOG.FACT.SIZING', e.sizingNote ?? undefined, undefined, true],
      ['ADMIN.CATALOG.FACT.TANK', range(e.minVolumeL, e.maxVolumeL, 'L')],
      ['ADMIN.CATALOG.FACT.TECH', undefined, `BIOME_DATA.TECH_LEVEL.${e.techLevel}`],
    ]),
    reviewedAt: null,
    views: null,
    familySlug: null,
    familyName: null,
    equipmentType: e.type,
    editLink: null,
    viewLink: e.guideSlug && guides.includes(e.guideSlug) ? `/admin/preview/articles/${e.guideSlug}` : null,
    viewIsGuide: true,
    search: haystack(e.name, e.type, e.description, e.sizingNote),
  };
}

/** Aplica busca e filtros; ordena por tipo e, dentro dele, por nome. */
export function filterItems(items: CatalogItem[], f: CatalogFilters): CatalogItem[] {
  const words = haystack(f.q).split(/\s+/).filter(Boolean);
  return items
    .filter(
      (i) =>
        (!f.kind || i.kind === f.kind) &&
        (!f.status || i.publication === f.status) &&
        (!f.family || i.familySlug === f.family) &&
        (!f.equipmentType || i.equipmentType === f.equipmentType) &&
        words.every((w) => i.search.includes(w)),
    )
    .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title, 'pt-BR'));
}
