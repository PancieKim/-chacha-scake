import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import {
  loginSchema,
  passwordChangeSchema,
  type AdminSessionDto,
  type AdminUserDto,
} from '@chachas/shared';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AdminGuard, AdminRequest } from './admin.guard';
import { ADMIN_COOKIE, AuthService, SESSION_HOURS } from './auth.service';

@Controller('api/admin/auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) private readonly cfg: AppConfig,
  ) {}

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'strict',
      secure: this.cfg.secureCookies,
      // Only sent to the admin API, never to public pages or images.
      path: '/api/admin',
    };
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: { email: string; password: string },
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminUserDto> {
    const { token, user } = await this.auth.login(body.email, body.password);
    res.cookie(ADMIN_COOKIE, token, { ...this.cookieOptions(), maxAge: SESSION_HOURS * 3600_000 });
    return user;
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(ADMIN_COOKIE, this.cookieOptions());
  }

  @Get('me')
  @UseGuards(AdminGuard)
  me(@Req() req: AdminRequest): AdminUserDto {
    return req.admin!;
  }

  /** Like `me`, but answers 200 with `user: null` when signed out, so the login screen causes no error noise. */
  @Get('session')
  async session(@Req() req: Request): Promise<AdminSessionDto> {
    const token = (req.cookies as Record<string, string> | undefined)?.[ADMIN_COOKIE];
    return { user: token ? await this.auth.verify(token) : null };
  }

  @Post('password')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async changePassword(
    @Req() req: AdminRequest,
    @Body(new ZodValidationPipe(passwordChangeSchema))
    body: { currentPassword: string; newPassword: string },
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminUserDto> {
    const { token, user } = await this.auth.changePassword(
      req.admin!.id,
      body.currentPassword,
      body.newPassword,
    );
    // The new cookie keeps this browser signed in; every other session is now invalid.
    res.cookie(ADMIN_COOKIE, token, { ...this.cookieOptions(), maxAge: SESSION_HOURS * 3600_000 });
    return user;
  }
}
