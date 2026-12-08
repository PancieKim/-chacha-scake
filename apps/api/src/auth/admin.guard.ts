import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AdminUserDto } from '@chachas/shared';
import { AuthService, ADMIN_COOKIE } from './auth.service';

export type AdminRequest = Request & { admin?: AdminUserDto };

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AdminRequest>();

    // Defence in depth on top of SameSite=Strict: a state-changing request from another origin is refused.
    if (!SAFE_METHODS.has(req.method)) {
      const origin = req.get('origin');
      if (origin && new URL(origin).host !== req.get('host')) {
        throw new ForbiddenException('Cross-origin request refused.');
      }
    }

    const token = (req.cookies as Record<string, string> | undefined)?.[ADMIN_COOKIE];
    const admin = token ? await this.auth.verify(token) : null;
    if (!admin) throw new UnauthorizedException('Please sign in.');
    req.admin = admin;
    return true;
  }
}
