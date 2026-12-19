import { Species, Temperament } from '../../../../shared/model/types/aquarismo';

/** Uma frase do texto corrido: chave de tradução e os valores dela. */
export interface CareSentence {
  key: string;
  params?: Record<string, number>;
}

/** A partir deste tamanho de grupo o peixe é tratado como de cardume. */
const SCHOOL_SIZE = 5;

const RANK: Record<Temperament, number> = { PEACEFUL: 0, SEMI_AGGRESSIVE: 1, AGGRESSIVE: 2 };

/**
 * "Comportamento e cuidados" em texto corrido, montado com os dados do catálogo:
 * um parágrafo sobre a convivência e outro sobre o aquário.
 */
export function careParagraphs(s: Species): CareSentence[][] {
  const male = s.maleTemperament ?? s.temperament;
  const strongest = RANK[male] > RANK[s.temperament] ? male : s.temperament;

  const social: CareSentence[] = [{ key: `FISH.CARE_TEXT.TEMPERAMENT.${strongest}` }];
  if (male !== s.temperament) social.push({ key: 'FISH.CARE_TEXT.SEXES' });
  if (s.minGroupSize >= SCHOOL_SIZE) social.push({ key: 'FISH.CARE_TEXT.SCHOOL', params: { count: s.minGroupSize } });
  else if (s.minGroupSize > 1) social.push({ key: 'FISH.CARE_TEXT.SMALL_GROUP', params: { count: s.minGroupSize } });
  else social.push({ key: 'FISH.CARE_TEXT.ALONE' });
  if (s.territorial) social.push({ key: 'FISH.CARE_TEXT.TERRITORIAL' });
  if (s.finNipper) social.push({ key: 'FISH.CARE_TEXT.FIN_NIPPER' });
  if (s.longFinned) social.push({ key: 'FISH.CARE_TEXT.LONG_FINNED' });

  const tank: CareSentence[] = [
    { key: 'FISH.CARE_TEXT.TANK', params: { size: s.adultSizeCm, volume: s.minVolumeL, length: s.minTankLengthCm } },
  ];
  if (s.needsPlants) tank.push({ key: 'FISH.CARE_TEXT.NEEDS_PLANTS' });
  if (s.needsHiding) tank.push({ key: 'FISH.CARE_TEXT.NEEDS_HIDING' });
  if (s.eatsPlants) tank.push({ key: 'FISH.CARE_TEXT.EATS_PLANTS' });
  if (s.jumps) tank.push({ key: 'FISH.CARE_TEXT.JUMPS' });
  tank.push({ key: 'FISH.CARE_TEXT.BEFORE_ADDING' });

  return [social, tank];
}
