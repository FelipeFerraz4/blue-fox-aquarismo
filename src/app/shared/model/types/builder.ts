/**
 * Tipos da ferramenta "Monte seu aquário", espelhando `POST /api/v1/aquarismo/assembly/review`
 * (blue-fox-blog-backend, módulo `aquarismo/assembly`). Textos já vêm no idioma pedido.
 */

export type AlertLevel = 'PROBLEM' | 'ATTENTION' | 'INFO';
export type ReviewStatus = 'OK' | 'ATTENTION' | 'PROBLEM';
export type FishSex = 'male' | 'female';

export interface BuilderPick {
  slug: string;
  count: number;
  sex?: FishSex;
}

/** Corpo enviado à revisão e ao PDF. */
export interface BuilderInput {
  species: BuilderPick[];
  volumeL?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  planted?: boolean;
  biomeSlug?: string;
}

export interface BuilderAlert {
  level: AlertLevel;
  code: string;
  message: string;
}

export interface BuilderRange {
  min: number;
  max: number;
}

export interface BuilderReview {
  locale: string;
  status: ReviewStatus;
  alerts: BuilderAlert[];
  tank: {
    volumeL: number;
    volumeAssumed: boolean;
    minVolumeL: number;
    suggestedVolumeL: number;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
    minLengthCm: number;
    volumeFromDimensionsL: number | null;
    weightKg: BuilderRange;
  };
  stocking: { totalFish: number; totalAdultCm: number; cmPerLiter: number; level: 'OK' | 'ATTENTION' | 'HIGH' };
  parameters: {
    ok: boolean;
    temperatureC: BuilderRange | null;
    ph: BuilderRange | null;
    gh: BuilderRange | null;
    suggestedTemperatureC: number | null;
  };
  fish: { slug: string; commonName: string; scientificName: string; count: number; sex: FishSex | null; adultSizeCm: number }[];
  biome: { slug: string; name: string } | null;
  planted: boolean;
  /** Plantas do catálogo sugeridas para o projeto plantado (vazio no decorativo). */
  plants: { slug: string; commonName: string; scientificName: string; growthForm: string; placement: string; maxHeightCm: number; light: string; co2: string; difficulty: string; rootFeeder: boolean; imageUrl: string | null }[];
  equipment: { type: string; slug: string; name: string; description: string; sizingNote: string | null; guideSlug: string | null; recommended: { min: number; max: number; unit: string } | null }[];
  shoppingList: { key: string; label: string; detail: string | null; guideSlug: string | null; optional: boolean }[];
  schedule: { key: string; when: string; title: string; text: string }[];
  articles: { slug: string; title: string }[];
  compatibilityLevel: 'COMPATIBLE' | 'ATTENTION' | 'INCOMPATIBLE';
}
