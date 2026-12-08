import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  cakeInputSchema,
  cakeUpdateSchema,
  categoryInputSchema,
  categoryUpdateSchema,
  moveSchema,
  flavourInputSchema,
  flavourUpdateSchema,
  type AdminCakeDto,
  type AdminCategoryDto,
  type AdminFlavourDto,
} from '@chachas/shared';
import type { z } from 'zod';
import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AdminCatalogueService } from './admin-catalogue.service';

const photoUpload = () =>
  FileInterceptor('image', {
    storage: memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 20, fieldSize: 4096 },
  });

@Controller('api/admin')
@UseGuards(AdminGuard)
export class AdminCatalogueController {
  constructor(private readonly catalogue: AdminCatalogueService) {}

  @Get('categories')
  categories(): Promise<AdminCategoryDto[]> {
    return this.catalogue.listCategories();
  }

  @Post('categories')
  createCategory(
    @Body(new ZodValidationPipe(categoryInputSchema)) body: z.output<typeof categoryInputSchema>,
  ): Promise<AdminCategoryDto> {
    return this.catalogue.createCategory(body);
  }

  @Patch('categories/:id')
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(categoryUpdateSchema)) body: z.output<typeof categoryUpdateSchema>,
  ): Promise<AdminCategoryDto> {
    return this.catalogue.updateCategory(id, body);
  }

  @Post('categories/:id/move')
  @HttpCode(200)
  moveCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(moveSchema)) body: z.output<typeof moveSchema>,
  ): Promise<AdminCategoryDto[]> {
    return this.catalogue.moveCategory(id, body.direction);
  }

  @Delete('categories/:id')
  @HttpCode(204)
  async deleteCategory(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.catalogue.deleteCategory(id);
  }

  @Get('cakes')
  listCakes(): Promise<AdminCakeDto[]> {
    return this.catalogue.listCakes();
  }

  @Post('cakes')
  @UseInterceptors(photoUpload())
  createCake(
    @Body(new ZodValidationPipe(cakeInputSchema)) body: z.output<typeof cakeInputSchema>,
    @UploadedFile() image?: Express.Multer.File,
  ): Promise<AdminCakeDto> {
    return this.catalogue.createCake(body, image);
  }

  @Patch('cakes/:id')
  @UseInterceptors(photoUpload())
  updateCake(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(cakeUpdateSchema)) body: z.output<typeof cakeUpdateSchema>,
    @UploadedFile() image?: Express.Multer.File,
  ): Promise<AdminCakeDto> {
    return this.catalogue.updateCake(id, body, image);
  }

  @Delete('cakes/:id')
  @HttpCode(204)
  async deleteCake(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.catalogue.deleteCake(id);
  }

  @Get('flavours')
  listFlavours(): Promise<AdminFlavourDto[]> {
    return this.catalogue.listFlavours();
  }

  @Post('flavours')
  createFlavour(
    @Body(new ZodValidationPipe(flavourInputSchema)) body: z.output<typeof flavourInputSchema>,
  ): Promise<AdminFlavourDto> {
    return this.catalogue.createFlavour(body);
  }

  @Patch('flavours/:id')
  updateFlavour(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(flavourUpdateSchema)) body: z.output<typeof flavourUpdateSchema>,
  ): Promise<AdminFlavourDto> {
    return this.catalogue.updateFlavour(id, body);
  }
}
