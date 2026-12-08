import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import type { AdminSubscriberDto } from '@chachas/shared';
import { AdminGuard } from '../auth/admin.guard';
import { DB } from '../db/db.module';
import type { Db } from '../db/db';
import { subscribers } from '../db/schema';

/** Spreadsheet apps treat cells starting with = + - @ as formulas; neutralise them. */
const csvCell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

@Controller('api/admin/subscribers')
@UseGuards(AdminGuard)
export class AdminSubscribersController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Get()
  async list(): Promise<AdminSubscriberDto[]> {
    const rows = await this.db
      .select()
      .from(subscribers)
      .orderBy(desc(subscribers.createdAt), desc(subscribers.id));
    return rows.map((r) => ({ id: r.id, email: r.email, createdAt: r.createdAt.toISOString() }));
  }

  @Get('export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="subscribers.csv"')
  async csv(): Promise<string> {
    const rows = await this.list();
    return (
      ['email,subscribed_at', ...rows.map((r) => `${csvCell(r.email)},${r.createdAt}`)].join(
        '\r\n',
      ) + '\r\n'
    );
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    const deleted = await this.db
      .delete(subscribers)
      .where(eq(subscribers.id, id))
      .returning({ id: subscribers.id });
    if (deleted.length === 0) throw new NotFoundException('Subscriber not found.');
  }
}
