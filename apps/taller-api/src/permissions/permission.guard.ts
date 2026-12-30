import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { hasPermission } from './permission-policies';
import { PermissionCode } from './permission.types';

export const REQUIRED_PERMISSIONS_KEY = 'required_permissions';
export const REQUIRED_ANY_PERMISSIONS_KEY = 'required_any_permissions';
export const RequiresPermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);
export const RequiresAnyPermission = (...permissions: PermissionCode[]) =>
  SetMetadata(REQUIRED_ANY_PERMISSIONS_KEY, permissions);

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    const required = this.reflector.getAllAndOverride<PermissionCode[]>(
      REQUIRED_PERMISSIONS_KEY,
      targets,
    );
    const requiredAny = this.reflector.getAllAndOverride<PermissionCode[]>(
      REQUIRED_ANY_PERMISSIONS_KEY,
      targets,
    );
    if (!required?.length && !requiredAny?.length) return true;
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user) throw new ForbiddenException('Sesión sin contexto de permisos');
    const missing = (required ?? []).filter((permission) => !hasPermission(user, permission));
    if (missing.length > 0) {
      throw new ForbiddenException(`Permiso requerido: ${missing.join(', ')}`);
    }
    if (requiredAny?.length && !requiredAny.some((permission) => hasPermission(user, permission))) {
      throw new ForbiddenException(
        `Se requiere al menos uno de estos permisos: ${requiredAny.join(', ')}`,
      );
    }
    return true;
  }
}
