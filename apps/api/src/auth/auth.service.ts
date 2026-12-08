import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import { createHash } from 'node:crypto';
import type { AdminUserDto } from '@chachas/shared';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { DB } from '../db/db.module';
import type { Db } from '../db/db';
import { adminUsers } from '../db/schema';
import { dummyHash, hashPassword, verifyPassword } from './password';

export const ADMIN_COOKIE = 'cc_admin';
export const SESSION_HOURS = 12;

/** Changes whenever the password changes, so every older sign-in stops working. */
const passwordVersion = (hash: string) =>
  createHash('sha256').update(hash).digest('hex').slice(0, 16);

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  private readonly log = new Logger(AuthService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(APP_CONFIG) private readonly cfg: AppConfig,
    private readonly jwt: JwtService,
  ) {}

  /** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD when the table is empty. */
  async onApplicationBootstrap(): Promise<void> {
    const { adminEmail, adminPassword } = this.cfg;
    const existing = await this.db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
    if (existing.length > 0) return;
    if (!adminEmail || !adminPassword) {
      this.log.warn(
        'No admin account exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in apps/api/.env and restart to create it.',
      );
      return;
    }
    await this.db
      .insert(adminUsers)
      .values({ email: adminEmail, passwordHash: await hashPassword(adminPassword) });
    this.log.log(`Created the first admin account (${adminEmail}).`);
  }

  async login(email: string, password: string): Promise<{ token: string; user: AdminUserDto }> {
    const [user] = await this.db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);
    const ok = await verifyPassword(user?.passwordHash ?? (await dummyHash()), password);
    if (!user || !ok) throw new UnauthorizedException('Wrong email or password.');
    const token = await this.sign(user);
    return { token, user: { id: user.id, email: user.email } };
  }

  private sign(user: { id: number; email: string; passwordHash: string }): Promise<string> {
    return this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      pv: passwordVersion(user.passwordHash),
    });
  }

  /** Valid only if the token is genuine, the account still exists, and the password has not changed since. */
  async verify(token: string): Promise<AdminUserDto | null> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: number; email: string; pv?: string }>(
        token,
      );
      const [user] = await this.db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.id, payload.sub))
        .limit(1);
      if (!user || payload.pv !== passwordVersion(user.passwordHash)) return null;
      return { id: user.id, email: user.email };
    } catch {
      return null;
    }
  }

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ token: string; user: AdminUserDto }> {
    const [user] = await this.db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, userId))
      .limit(1);
    if (!user || !(await verifyPassword(user.passwordHash, currentPassword))) {
      throw new UnauthorizedException('Your current password is not right.');
    }
    const passwordHash = await hashPassword(newPassword);
    await this.db.update(adminUsers).set({ passwordHash }).where(eq(adminUsers.id, userId));
    return {
      token: await this.sign({ ...user, passwordHash }),
      user: { id: user.id, email: user.email },
    };
  }
}
