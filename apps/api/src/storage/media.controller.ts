import { Controller, Get, NotFoundException, Req, Res } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { assertSafeKey } from './storage.types';
import { StorageService } from './storage.service';

/** Public cake photos at /media/<key>. Customer pictures are in the private area and never served here. */
@Controller()
@SkipThrottle()
export class MediaController {
  constructor(private readonly storage: StorageService) {}

  @Get('media/{*path}')
  async serve(@Req() req: Request, @Res() res: Response): Promise<void> {
    let key: string;
    try {
      key = assertSafeKey(decodeURIComponent(req.path.slice('/media/'.length)));
    } catch {
      throw new NotFoundException();
    }
    const data = await this.storage.get('public', key);
    if (!data) throw new NotFoundException();
    // Express adds an ETag and answers conditional requests with 304, so repeat visits are cheap.
    res
      .type('image/jpeg')
      .set({ 'Cache-Control': 'public, max-age=2592000', 'X-Content-Type-Options': 'nosniff' })
      .send(data);
  }
}
