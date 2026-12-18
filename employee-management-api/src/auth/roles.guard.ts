import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Get the roles required for this route
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    
    // If no roles are required, let everyone in
    if (!requiredRoles) {
      return true;
    }
    
    // 2. Get the user from the request (attached by the JWT strategy)
    const { user } = context.switchToHttp().getRequest();
    
    // 3. Check if the user's role is in the required roles list
    return requiredRoles.some((role) => user.role === role);
  }
}