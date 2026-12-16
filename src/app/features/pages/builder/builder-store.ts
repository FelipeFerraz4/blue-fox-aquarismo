import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

import { BuilderInput, BuilderPick, FishSex } from '../../../shared/model/types/builder';

export const BUILDER_STEPS = ['start', 'fish', 'config', 'tank', 'equipment', 'review'] as const;
export type BuilderStep = (typeof BUILDER_STEPS)[number];
export type BuilderMode = 'biome' | 'fish';

const STORAGE_KEY = 'bf-builder';
const VERSION = 1;

interface Saved {
  v: number;
  step: number;
  mode: BuilderMode | null;
  biomeSlug: string | null;
  picks: BuilderPick[];
  planted: boolean;
  volumeL: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  startedSent?: boolean;
  completedSent?: boolean;
}

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/**
 * Estado do assistente "Monte seu aquário" (Signals). O progresso fica salvo no navegador (`bf-builder`) para o
 * leitor retomar depois; nada vai para o servidor até ele pedir a revisão. Lê o armazenamento com try/catch
 * (navegação privada e cota cheia não podem quebrar a página).
 */
@Injectable()
export class BuilderStore {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly step = signal(0);
  readonly mode = signal<BuilderMode | null>(null);
  readonly biomeSlug = signal<string | null>(null);
  readonly picks = signal<BuilderPick[]>([]);
  readonly planted = signal(true);
  readonly volumeL = signal<number | null>(null);
  readonly lengthCm = signal<number | null>(null);
  readonly widthCm = signal<number | null>(null);
  readonly heightCm = signal<number | null>(null);
  /** Métricas já enviadas para este projeto (persistidas: recarregar a página não conta de novo). */
  readonly startedSent = signal(false);
  readonly completedSent = signal(false);

  /** Corpo da revisão; só números válidos entram. */
  readonly input = computed<BuilderInput>(() => ({
    species: this.picks(),
    ...(positive(this.volumeL()) && { volumeL: this.volumeL()! }),
    ...(positive(this.lengthCm()) && { lengthCm: this.lengthCm()! }),
    ...(positive(this.widthCm()) && { widthCm: this.widthCm()! }),
    ...(positive(this.heightCm()) && { heightCm: this.heightCm()! }),
    planted: this.planted(),
    ...(this.mode() === 'biome' && this.biomeSlug() && { biomeSlug: this.biomeSlug()! }),
  }));

  /** O que falta para avançar do passo atual (vazio = pode avançar). */
  readonly blocker = computed<'MODE' | 'BIOME' | 'FISH' | null>(() => {
    switch (BUILDER_STEPS[this.step()]) {
      case 'start':
        return !this.mode() ? 'MODE' : this.mode() === 'biome' && !this.biomeSlug() ? 'BIOME' : null;
      case 'fish':
        return this.picks().length === 0 ? 'FISH' : null;
      default:
        return null;
    }
  });
  readonly canAdvance = computed(() => this.blocker() === null && this.step() < BUILDER_STEPS.length - 1);
  readonly picked = (slug: string) => this.picks().some((p) => p.slug === slug);

  go(step: number): void {
    this.step.set(Math.min(Math.max(step, 0), BUILDER_STEPS.length - 1));
  }
  next(): void {
    if (this.canAdvance()) this.go(this.step() + 1);
  }
  back(): void {
    this.go(this.step() - 1);
  }

  chooseMode(mode: BuilderMode): void {
    if (this.mode() === mode) return;
    this.mode.set(mode);
    if (mode === 'fish') this.biomeSlug.set(null);
  }

  /** Trocar de bioma limpa a escolha de peixes (a lista de peixes muda com o bioma). */
  chooseBiome(slug: string): void {
    if (this.biomeSlug() === slug) return;
    this.biomeSlug.set(slug);
    this.picks.set([]);
  }

  togglePick(slug: string, defaultCount: number): void {
    this.picks.update((list) => (list.some((p) => p.slug === slug) ? list.filter((p) => p.slug !== slug) : [...list, { slug, count: Math.max(1, defaultCount) }]));
  }
  setCount(slug: string, count: number): void {
    const n = Math.min(200, Math.max(1, Math.round(Number.isFinite(count) ? count : 1)));
    this.picks.update((list) => list.map((p) => (p.slug === slug ? { ...p, count: n } : p)));
  }
  setSex(slug: string, sex: FishSex | null): void {
    this.picks.update((list) => list.map((p) => (p.slug === slug ? (sex ? { ...p, sex } : { slug: p.slug, count: p.count }) : p)));
  }

  reset(): void {
    this.step.set(0);
    this.mode.set(null);
    this.biomeSlug.set(null);
    this.picks.set([]);
    this.planted.set(true);
    for (const s of [this.volumeL, this.lengthCm, this.widthCm, this.heightCm]) s.set(null);
    this.startedSent.set(false);
    this.completedSent.set(false);
    this.clear();
  }

  /** Há algo salvo além do estado inicial? (para avisar que o projeto foi retomado) */
  hasProgress(): boolean {
    return this.picks().length > 0 || this.mode() !== null;
  }

  save(): void {
    if (!this.isBrowser) return;
    // Sem progresso não há o que retomar: não deixa uma entrada vazia no armazenamento.
    if (!this.hasProgress()) return this.clear();
    const data: Saved = {
      v: VERSION,
      step: this.step(),
      mode: this.mode(),
      biomeSlug: this.biomeSlug(),
      picks: this.picks(),
      planted: this.planted(),
      volumeL: this.volumeL(),
      lengthCm: this.lengthCm(),
      widthCm: this.widthCm(),
      heightCm: this.heightCm(),
      startedSent: this.startedSent(),
      completedSent: this.completedSent(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* sem armazenamento: o assistente segue funcionando, só não retoma depois */
    }
  }

  /** Restaura o que estiver salvo, validando cada campo (dado corrompido é ignorado). */
  restore(): boolean {
    if (!this.isBrowser) return false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw) as Partial<Saved>;
      if (d.v !== VERSION) return false;
      const picks = Array.isArray(d.picks)
        ? d.picks.filter((p): p is BuilderPick => !!p && typeof p.slug === 'string' && /^[a-z0-9-]+$/.test(p.slug) && positive(p.count)).map((p) => ({ slug: p.slug, count: Math.min(200, Math.round(p.count)), ...(p.sex === 'male' || p.sex === 'female' ? { sex: p.sex } : {}) }))
        : [];
      this.mode.set(d.mode === 'biome' || d.mode === 'fish' ? d.mode : null);
      this.biomeSlug.set(typeof d.biomeSlug === 'string' && /^[a-z0-9-]+$/.test(d.biomeSlug) ? d.biomeSlug : null);
      this.picks.set(picks);
      this.planted.set(d.planted !== false);
      this.volumeL.set(positive(d.volumeL) ? d.volumeL : null);
      this.lengthCm.set(positive(d.lengthCm) ? d.lengthCm : null);
      this.widthCm.set(positive(d.widthCm) ? d.widthCm : null);
      this.heightCm.set(positive(d.heightCm) ? d.heightCm : null);
      this.startedSent.set(d.startedSent === true);
      this.completedSent.set(d.completedSent === true);
      this.go(typeof d.step === 'number' ? d.step : 0);
      return this.hasProgress();
    } catch {
      return false;
    }
  }

  private clear(): void {
    if (!this.isBrowser) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignora */
    }
  }
}
