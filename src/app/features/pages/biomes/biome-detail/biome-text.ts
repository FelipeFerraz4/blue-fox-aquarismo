import { Biome } from '../../../../shared/model/types/aquarismo';

/** Uma frase do texto corrido: chave de tradução e os valores dela. */
export interface TextSentence {
  key: string;
  params?: Record<string, number>;
}

/** Abaixo disto (°C) a água já não é tropical. */
const TROPICAL_FROM_C = 20;

/** O pH do bioma pela média da faixa: até 6,5 ácida; a partir de 7,5 alcalina; no meio, perto do neutro. */
export function phClass(b: Pick<Biome, 'phMin' | 'phMax'>): 'ACID' | 'NEUTRAL' | 'ALKALINE' {
  const mid = (b.phMin + b.phMax) / 2;
  return mid <= 6.5 ? 'ACID' : mid >= 7.5 ? 'ALKALINE' : 'NEUTRAL';
}

/** A dureza (°dGH): mole até 8; dura a partir de 12; entre os dois, média. */
export function ghClass(b: Pick<Biome, 'ghMin' | 'ghMax'>): 'SOFT' | 'MEDIUM' | 'HARD' | null {
  if (b.ghMin === null || b.ghMax === null) return null;
  return b.ghMax <= 8 ? 'SOFT' : b.ghMin >= 12 ? 'HARD' : 'MEDIUM';
}

/**
 * Textos corridos da página do bioma, montados com os parâmetros do catálogo (nada é repetido à mão):
 * a água (temperatura; pH e dureza) e o ambiente (correnteza e luz; modelo de aquário), um parágrafo por grupo.
 */
export function biomeParagraphs(b: Biome): { water: TextSentence[][]; setup: TextSentence[][] } {
  const chemistry: TextSentence[] = [{ key: `BIOME_TEXT.PH.${phClass(b)}`, params: { min: b.phMin, max: b.phMax } }];
  const gh = ghClass(b);
  if (gh) chemistry.push({ key: `BIOME_TEXT.GH.${gh}`, params: { min: b.ghMin as number, max: b.ghMax as number } });

  if (b.khMin != null && b.khMax != null) chemistry.push({ key: 'BIOME_TEXT.KH', params: { min: b.khMin, max: b.khMax } });

  return {
    water: [
      [{ key: `BIOME_TEXT.TEMP.${b.tempMinC >= TROPICAL_FROM_C ? 'TROPICAL' : 'TEMPERATE'}`, params: { min: b.tempMinC, max: b.tempMaxC } }],
      chemistry,
    ],
    setup: [
      [{ key: `BIOME_TEXT.CURRENT.${b.current}` }, { key: `BIOME_TEXT.LIGHT.${b.light}` }],
      [{ key: `BIOME_TEXT.TECH.${b.techLevel}` }],
    ],
  };
}
