import sharp from 'sharp';
import { processQuoteUpload, UnsupportedImageError } from './image-processing';

describe('processQuoteUpload', () => {
  it('strips EXIF metadata such as GPS and camera details', async () => {
    const withExif = await sharp({
      create: { width: 40, height: 30, channels: 3, background: '#fff' },
    })
      .jpeg()
      .withExif({ IFD0: { Copyright: 'secret-owner', Make: 'PhoneCo' } })
      .toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();

    const out = await processQuoteUpload(withExif);
    expect((await sharp(out.data).metadata()).exif).toBeUndefined();
    expect(out.data.includes(Buffer.from('secret-owner'))).toBe(false);
  });

  it('applies EXIF orientation before stripping it', async () => {
    const rotated = await sharp({
      create: { width: 80, height: 40, channels: 3, background: '#f00' },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    const out = await processQuoteUpload(rotated);
    expect(out.width).toBe(40);
    expect(out.height).toBe(80);
  });

  it('downsizes huge pictures and never enlarges small ones', async () => {
    const big = await sharp({
      create: { width: 5000, height: 3000, channels: 3, background: '#fff' },
    })
      .png()
      .toBuffer();
    expect((await processQuoteUpload(big)).width).toBe(2000);
    const small = await sharp({
      create: { width: 100, height: 100, channels: 3, background: '#fff' },
    })
      .png()
      .toBuffer();
    expect((await processQuoteUpload(small)).width).toBe(100);
  });

  it.each([
    ['html', Buffer.from('<html></html>')],
    ['empty', Buffer.alloc(0)],
    ['gif', Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;', 'binary')],
  ])('rejects %s', async (_n, data) => {
    await expect(processQuoteUpload(data)).rejects.toBeInstanceOf(UnsupportedImageError);
  });
});
