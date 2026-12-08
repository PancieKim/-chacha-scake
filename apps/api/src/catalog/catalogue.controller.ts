import { Controller, Get, Header } from '@nestjs/common';
import type { CatalogueDto } from '@chachas/shared';
import { CatalogueService } from './catalogue.service';

@Controller('api/catalogue')
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  get(): Promise<CatalogueDto> {
    return this.catalogue.getCatalogue();
  }
}
