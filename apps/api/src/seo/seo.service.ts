import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { CatalogueService } from '../catalog/catalogue.service';
import { ReviewsService } from '../reviews/reviews.service';
import { buildPageMeta, matchRoute, type PageMeta, type SeoContext } from './pages';
import { buildRobots, buildSitemap } from './sitemap';

@Injectable()
export class SeoService {
  readonly ctx: SeoContext;

  constructor(
    @Inject(APP_CONFIG) cfg: AppConfig,
    private readonly catalogue: CatalogueService,
    private readonly reviews: ReviewsService,
  ) {
    this.ctx = {
      siteUrl: cfg.siteUrl,
      indexing: cfg.seoIndexing,
      googleVerification: cfg.googleVerification,
      bingVerification: cfg.bingVerification,
      sameAs: cfg.socialLinks,
      town: cfg.businessTown,
    };
  }

  async metaFor(pathname: string): Promise<PageMeta> {
    const route = matchRoute(pathname);
    const reviews = route.kind === 'reviews' ? (await this.reviews.listPublished(20)).items : [];
    return buildPageMeta(route, await this.catalogue.getCatalogue(), this.ctx, reviews);
  }

  async sitemap(): Promise<string> {
    return buildSitemap(await this.catalogue.getCatalogue(), this.ctx);
  }

  robots(): string {
    return buildRobots(this.ctx);
  }
}
