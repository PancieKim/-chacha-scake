import { Module } from '@nestjs/common';
import { CatalogueModule } from '../catalog/catalogue.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { SeoController } from './seo.controller';
import { SeoService } from './seo.service';
import { SpaController } from './spa.controller';

@Module({
  imports: [CatalogueModule, ReviewsModule],
  controllers: [SeoController, SpaController],
  providers: [SeoService],
})
export class SeoModule {}
