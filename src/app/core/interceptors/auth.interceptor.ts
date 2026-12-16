import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';

import { AuthService } from '../services/auth/auth-service';
import { WITH_AUTH } from './with-auth';

export { WITH_AUTH, withAuth } from './with-auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.context.get(WITH_AUTH)) return next(req);
  const auth = inject(AuthService);
  return from(auth.getFreshToken()).pipe(
    switchMap((token) => next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req)),
  );
};
