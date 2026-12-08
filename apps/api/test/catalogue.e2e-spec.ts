import request from 'supertest';
import { createTestApp, TestApp } from './helpers';

describe('GET /api/catalogue', () => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp()));
  afterAll(() => t.close());

  it('returns the seeded storefront data in one response', async () => {
    const res = await request(t.app.getHttpServer()).get('/api/catalogue').expect(200);
    expect(res.body.categories).toHaveLength(9);
    expect(res.body.cakes).toHaveLength(12);
    expect(res.body.flavours).toHaveLength(7);
    expect(res.headers['cache-control']).toContain('max-age=60');
  });

  it('keeps the curated collection covers and marks empty collections', async () => {
    const { body } = await request(t.app.getHttpServer()).get('/api/catalogue');
    const bySlug = Object.fromEntries(body.categories.map((c: { slug: string }) => [c.slug, c]));
    expect(bySlug.birthday.cakeCount).toBe(3);
    expect(bySlug.birthday.cover.src).toContain('sky-blue-gold-birthday');
    expect(bySlug.wedding).toMatchObject({ cakeCount: 0, cover: null });
  });

  it('serves photos from /media with the dimensions the layout needs', async () => {
    const { body } = await request(t.app.getHttpServer()).get('/api/catalogue');
    const cake = body.cakes[0];
    expect(cake.image.width).toBeGreaterThan(0);
    expect(cake.image.thumbHeight).toBeLessThanOrEqual(640);
    const img = await request(t.app.getHttpServer()).get(cake.image.thumbSrc).expect(200);
    expect(img.headers['content-type']).toBe('image/jpeg');
    expect(img.headers['cache-control']).toContain('max-age=2592000');
  });

  it('tells the storefront whether it is still a preview', async () => {
    const res = await request(t.app.getHttpServer()).get('/api/site').expect(200);
    expect(res.body).toEqual({ preview: true, town: null, social: [] });
  });

  it('answers the health check', async () => {
    await request(t.app.getHttpServer()).get('/api/health').expect(200, { status: 'ok', db: 'up' });
  });
});
