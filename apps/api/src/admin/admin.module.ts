import { Module } from '@nestjs/common';
import { ReviewsModule } from '../reviews/reviews.module';
import { AdminCatalogueController } from './admin-catalogue.controller';
import { AdminCatalogueService } from './admin-catalogue.service';
import { AdminSummaryController } from './admin-summary.controller';
import { AdminReviewsController } from './admin-reviews.controller';
import { AdminQuotesController } from './admin-quotes.controller';
import { AdminQuotesService } from './admin-quotes.service';
import { AdminSubscribersController } from './admin-subscribers.controller';

@Module({
  imports: [ReviewsModule],
  controllers: [
    AdminQuotesController,
    AdminCatalogueController,
    AdminSubscribersController,
    AdminReviewsController,
    AdminSummaryController,
  ],
  providers: [AdminQuotesService, AdminCatalogueService],
})
export class AdminModule {}
