/** Funcionalidades que um editor liga e desliga em /admin (espelha `FEATURE_KEYS` do backend). */
export type FeatureKey = 'catalog' | 'builder' | 'plants';
export type FeatureFlags = Record<FeatureKey, boolean>;
