import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'src/app/services/business/auth.service';

/**
 * Route guard by role. Usage:
 *   { path: 'admin', canActivate: [roleGuard], data: { roles: [RolesEnum.Admin, RolesEnum.HR] }, ... }
 * The API still enforces the roles; this only hides screens the user can not use.
 */
export const roleGuard: CanActivateFn = (route) => {
  const roles: string[] = route.data?.['roles'] ?? [];
  if (!roles.length || inject(AuthService).checkIfRoleExists(roles)) return true;
  return inject(Router).createUrlTree(['/dashboard']);
};
