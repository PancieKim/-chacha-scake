import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { join } from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import type { AppConfig } from './config/app-config';

/** Everything that turns a bare Nest app into this app. Shared by main.ts and the e2e tests. */
export function configureApp(app: NestExpressApplication, cfg: AppConfig): void {
  app.set('trust proxy', cfg.trustProxy);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          // React sets some inline style attributes (image focal points, swatch colours).
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          ...(cfg.secureCookies ? { upgradeInsecureRequests: [] } : {}),
        },
      },
    }),
  );
  app.use(compression());
  app.use(cookieParser());

  // Belt and braces for the preview phase: keep every response out of search engines, and always
  // keep the API and admin out.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!cfg.seoIndexing || req.path.startsWith('/api/') || req.path.startsWith('/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  if (cfg.webDistDir) {
    // Don't expose the raw template; "/" is served with SEO tags injected by SpaController.
    app.use((req: Request, res: Response, next: NextFunction) =>
      req.path === '/index.html' ? res.redirect(301, '/') : next(),
    );
    // Vite fingerprints everything in /assets, so it can be cached forever.
    app.useStaticAssets(join(cfg.webDistDir, 'assets'), {
      prefix: '/assets/',
      maxAge: '1y',
      immutable: true,
      index: false,
    });
    app.useStaticAssets(cfg.webDistDir, { index: false, maxAge: '1d' });
  }

  app.enableShutdownHooks();
}
