import { Controller, Get, Inject, NotFoundException, Req, Res } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Request, Response } from 'express';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { injectIntoTemplate } from './head';
import { SeoService } from './seo.service';

/**
 * Serves the built React app for every non-API URL, with per-page <head> tags and <noscript>
 * content injected. This gives link previews (WhatsApp, Facebook) and crawlers real titles,
 * descriptions and structured data without running a full SSR framework.
 * Must be the last controller registered: it matches everything.
 */
@Controller()
@SkipThrottle()
export class SpaController {
  private readonly template: string | null;

  constructor(
    @Inject(APP_CONFIG) cfg: AppConfig,
    private readonly seo: SeoService,
  ) {
    this.template = cfg.webDistDir
      ? readFileSync(join(cfg.webDistDir, 'index.html'), 'utf8')
      : null;
  }

  @Get('{*path}')
  async serve(@Req() req: Request, @Res() res: Response): Promise<void> {
    // Unknown API or media URLs should be a clean 404, not an HTML page.
    if (
      req.path.startsWith('/api/') ||
      req.path.startsWith('/media/') ||
      req.path.startsWith('/assets/')
    ) {
      throw new NotFoundException();
    }
    // One URL per page: /cakes/x/ permanently redirects to /cakes/x so ranking signals aren't split.
    if (req.path.length > 1 && req.path.endsWith('/')) {
      const query = req.url.slice(req.path.length);
      res.redirect(301, req.path.replace(/\/+$/, '') + query);
      return;
    }
    if (!this.template) {
      res
        .status(404)
        .type('text/plain')
        .send(
          'The web app has not been built. In development open the Vite server (http://localhost:5173).',
        );
      return;
    }
    const meta = await this.seo.metaFor(req.path);
    const html = injectIntoTemplate(this.template, meta, this.seo.ctx);
    res.status(meta.status).type('html').set('Cache-Control', 'no-cache').send(html);
  }
}
