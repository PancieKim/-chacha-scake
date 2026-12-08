import { Controller, Get, Header, Inject } from '@nestjs/common';
import type { SiteConfigDto } from '@chachas/shared';
import { APP_CONFIG, AppConfig } from '../config/app-config';

@Controller('api/site')
export class SiteController {
  constructor(@Inject(APP_CONFIG) private readonly cfg: AppConfig) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=300')
  get(): SiteConfigDto {
    return {
      preview: !this.cfg.seoIndexing,
      town: this.cfg.businessTown ?? null,
      social: this.cfg.socialLinks,
    };
  }
}
