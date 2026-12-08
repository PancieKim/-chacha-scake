import request from 'supertest';
import { ADMIN, createTestApp, makePng, TestApp, validQuote } from './helpers';

/** The whole photo journey, on each storage driver. */
describe.each(['database', 'disk'] as const)('photos with the %s driver', (driver) => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp({ STORAGE_DRIVER: driver })));
  afterAll(() => t.close());
  const http = () => t.app.getHttpServer();

  it('serves seeded cake photos with long cache headers and a stable ETag', async () => {
    const cat = (await request(http()).get('/api/catalogue')).body;
    const url = cat.cakes[0].image.thumbSrc as string;
    const res = await request(http()).get(url).expect(200);
    expect(res.headers['content-type']).toBe('image/jpeg');
    expect(res.headers['cache-control']).toContain('max-age=2592000');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body.length).toBeGreaterThan(1000);
    await request(http()).get(url).set('If-None-Match', res.headers.etag!).expect(304);
  });

  it.each([
    '/media/cakes/missing.jpg',
    '/media/..%2f..%2fetc%2fpasswd',
    '/media/%2e%2e/%2e%2e/secret',
    '/media/cakes/%00.jpg',
    '/media/quotes/1/anything.jpg',
    '/media/',
  ])('answers %s with 404, never a file', async (path) => {
    await request(http()).get(path).expect(404);
  });

  it('stores an uploaded cake photo, serves it, and deletes it with the cake', async () => {
    const agent = request.agent(http());
    await agent.post('/api/admin/auth/login').send(ADMIN).expect(200);
    const created = await agent
      .post('/api/admin/cakes')
      .field('title', `Photo test ${driver}`)
      .field('imageAlt', 'A test cake photo for storage')
      .field('categorySlug', 'birthday')
      .field('status', 'published')
      .attach('image', await makePng(1800, 2200), { filename: 'x.png', contentType: 'image/png' })
      .expect(201);
    const { src, thumbSrc } = created.body.image;
    await request(http()).get(src).expect(200);
    await request(http()).get(thumbSrc).expect(200);
    await agent.delete(`/api/admin/cakes/${created.body.id}`).expect(204);
    await request(http()).get(src).expect(404);
    await request(http()).get(thumbSrc).expect(404);
  });

  it('keeps customer pictures private, and removes them when the request is deleted', async () => {
    const req = request(http()).post('/api/quotes');
    for (const [k, v] of Object.entries(validQuote())) req.field(k, v);
    const sent = await req
      .attach('images', await makePng(), { filename: 'idea.png', contentType: 'image/png' })
      .expect(201);

    const agent = request.agent(http());
    await agent.post('/api/admin/auth/login').send(ADMIN).expect(200);
    const quote = (await agent.get('/api/admin/quotes').expect(200)).body.items.find(
      (q: { reference: string }) => q.reference === sent.body.reference,
    );
    const url = quote.images[0].url as string;
    await request(http()).get(url).expect(401); // anonymous
    await agent
      .get(url)
      .expect(200)
      .expect('Content-Type', /image\/jpeg/);

    await agent.delete(`/api/admin/quotes/${quote.id}`).expect(204);
    await agent.get(url).expect(404);
    await agent.get(`/api/admin/quotes/${quote.id}`).expect(404);
  });
});
