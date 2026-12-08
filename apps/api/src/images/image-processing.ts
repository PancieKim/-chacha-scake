import sharp from 'sharp';

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);

export class UnsupportedImageError extends Error {
  constructor(message = 'That file is not a JPG, PNG or WebP picture.') {
    super(message);
  }
}

export interface ProcessedImage {
  data: Buffer;
  width: number;
  height: number;
}

/**
 * Decodes the bytes with sharp (so a renamed .exe or HTML file is rejected no matter what the
 * browser claimed), applies EXIF rotation, then re-encodes as JPEG. Re-encoding drops all
 * metadata, including GPS coordinates that phone photos carry.
 */
export async function processImage(
  input: Buffer,
  opts: { maxEdge: number; quality: number },
): Promise<ProcessedImage> {
  try {
    const source = sharp(input, { limitInputPixels: 60_000_000, failOn: 'error' });
    const meta = await source.metadata();
    if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) throw new UnsupportedImageError();

    const { data, info } = await source
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize({
        width: opts.maxEdge,
        height: opts.maxEdge,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: opts.quality, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch (err) {
    if (err instanceof UnsupportedImageError) throw err;
    throw new UnsupportedImageError();
  }
}

export const processCakePhoto = (input: Buffer) =>
  processImage(input, { maxEdge: 1600, quality: 82 });
export const processCakeThumb = (input: Buffer) =>
  processImage(input, { maxEdge: 640, quality: 78 });
export const processQuoteUpload = (input: Buffer) =>
  processImage(input, { maxEdge: 2000, quality: 80 });
