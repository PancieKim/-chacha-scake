import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { quoteReference, type QuoteRequest } from '@chachas/shared';
import { DB } from '../db/db.module';
import type { Db } from '../db/db';
import { cakes, flavours, quoteImages, quoteRequests } from '../db/schema';
import { StorageService } from '../storage/storage.service';
import {
  processQuoteUpload,
  UnsupportedImageError,
  type ProcessedImage,
} from '../images/image-processing';
import { validationError } from '../common/zod-validation.pipe';
import { NotifierService } from '../notifications/notifier.service';

@Injectable()
export class QuotesService {
  private readonly log = new Logger(QuotesService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly storage: StorageService,
    private readonly notifier: NotifierService,
  ) {}

  async create(input: QuoteRequest, files: Express.Multer.File[]): Promise<{ reference: string }> {
    const [flavour] = await this.db
      .select()
      .from(flavours)
      .where(and(eq(flavours.slug, input.flavour), eq(flavours.active, true)))
      .limit(1);
    if (!flavour) throw validationError({ flavour: 'Choose a flavour from the list.' });

    const cake = input.cake
      ? (await this.db.select().from(cakes).where(eq(cakes.slug, input.cake)).limit(1))[0]
      : undefined;

    const processed = await this.processUploads(files);

    // Files first, rows second. Writing files while a database transaction is open would hold
    // the transaction (and, on a single-connection database, deadlock) for no benefit.
    const folder = StorageService.randomId(8);
    const keys = processed.map(
      (_, i) => `quotes/${folder}/${i + 1}-${StorageService.randomId(4)}.jpg`,
    );
    let id = 0;
    try {
      await Promise.all(processed.map((img, i) => this.storage.put('private', keys[i]!, img.data)));
      await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(quoteRequests)
          .values({
            occasion: input.occasion,
            tiers: input.tiers,
            flavour: flavour.name,
            colour: input.colour,
            inscription: input.inscription,
            neededOn: input.neededOn,
            phone: input.phone,
            name: input.name,
            cakeId: cake?.id ?? null,
          })
          .returning({ id: quoteRequests.id });
        id = row!.id;
        if (processed.length > 0) {
          await tx.insert(quoteImages).values(
            processed.map((img, i) => ({
              quoteId: id,
              storageKey: keys[i]!,
              width: img.width,
              height: img.height,
              bytes: img.data.length,
            })),
          );
        }
      });
    } catch (err) {
      // Nothing was saved, so do not leave orphaned pictures behind.
      await this.storage.remove('private', ...keys).catch(() => undefined);
      throw err;
    }

    const reference = quoteReference(id);
    void this.notifier
      .newQuote({
        id,
        reference,
        occasion: input.occasion,
        tiers: input.tiers,
        flavour: flavour.name,
        colour: input.colour,
        inscription: input.inscription,
        neededOn: input.neededOn,
        phone: input.phone,
        name: input.name,
        cakeTitle: cake?.title,
        imageCount: processed.length,
      })
      .catch((err) => this.log.error(err));
    return { reference };
  }

  private async processUploads(files: Express.Multer.File[]): Promise<ProcessedImage[]> {
    try {
      return await Promise.all(files.map((f) => processQuoteUpload(f.buffer)));
    } catch (err) {
      if (err instanceof UnsupportedImageError) {
        throw validationError({ images: 'Only JPG, PNG or WebP pictures are accepted.' });
      }
      throw err;
    }
  }
}
