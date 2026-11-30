import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { map } from 'rxjs';

import { FeatureService } from '../services/feature/feature-service';
import { FeatureKey } from '../../shared/model/types/features';

/**
 * Esconde a rota enquanto a funcionalidade estiver desligada. É `canMatch` (e não `canActivate` com redirect)
 * de propósito: negando, a rota simplesmente não casa e o `**` mostra "não encontrado" na mesma URL, com status
 * 404 no servidor (um redirect no SSR sairia com status inválido). Editores veem a funcionalidade em
 * `/admin/preview/...`, que não passa por este guard. Sem resposta da API, conta como desligada.
 */
export const featureGuard = (key: FeatureKey): CanMatchFn => () =>
  inject(FeatureService)
    .load()
    .pipe(map((flags) => flags[key] === true));
