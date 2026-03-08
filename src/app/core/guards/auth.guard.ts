import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard que protege las rutas de /admin y /trainer.
 * Espera a que la sesión esté cargada (getSession) antes de comprobar, para no redirigir al login al recargar.
 * Si no hay sesión iniciada, redirige a /auth (login).
 */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.whenSessionReady();

  if (auth.isAuthenticated()) {
    return true;
  }

  router.navigate(['/auth']);
  return false;
};
