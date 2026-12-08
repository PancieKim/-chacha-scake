import request from 'supertest';
import { StorageService } from '../src/storage/storage.service';
import { ADMIN, createTestApp, makePng, TestApp, validQuote } from './helpers';

describe('admin API', () => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp()));
  afterAll(() => t.close());

  const http = () => t.app.getHttpServer();
  const signedIn = async () => {
    const agent = request.agent(http());
    await agent.post('/api/admin/auth/login').send(ADMIN).expect(200);
    return agent;
  };

  describe('authentication', () => {
    it.each([
      '/api/admin/quotes',
      '/api/admin/cakes',
      '/api/admin/flavours',
      '/api/admin/subscribers',
      '/api/admin/auth/me',
    ])('protects GET %s', (path) => request(http()).get(path).expect(401));

    it('rejects wrong credentials with the same message for unknown emails', async () => {
      const a = await request(http())
        .post('/api/admin/auth/login')
        .send({ email: ADMIN.email, password: 'wrong-password' });
      const b = await request(http())
        .post('/api/admin/auth/login')
        .send({ email: 'ghost@example.com', password: 'wrong-password' });
      expect(a.status).toBe(401);
      expect(b.status).toBe(401);
      expect(a.body.message).toBe(b.body.message);
    });

    it('sets a hardened session cookie scoped to the admin API', async () => {
      const res = await request(http()).post('/api/admin/auth/login').send(ADMIN).expect(200);
      const cookie = (res.headers['set-cookie'] as unknown as string[])[0]!;
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Strict/i);
      expect(cookie).toMatch(/Path=\/api\/admin/);
      expect(res.body).toMatchObject({ email: ADMIN.email });
      expect(JSON.stringify(res.body)).not.toMatch(/hash|password/i);
    });

    it('signs out', async () => {
      const agent = await signedIn();
      await agent.get('/api/admin/auth/me').expect(200);
      await agent.post('/api/admin/auth/logout').expect(204);
      await agent.get('/api/admin/auth/me').expect(401);
    });

    it('refuses state-changing requests that come from another origin', async () => {
      const agent = await signedIn();
      await agent
        .patch('/api/admin/flavours/1')
        .set('Origin', 'https://evil.example')
        .send({ pricePerKg: 1 })
        .expect(403);
    });
  });

  describe('quote inbox', () => {
    it('lists, filters and updates requests', async () => {
      await request(http())
        .post('/api/quotes')
        .field('occasion', 'Birthday')
        .field('flavour', 'chocolate')
        .field('colour', 'Rose')
        .field('neededOn', validQuote().neededOn)
        .field('phone', '0114 000 111')
        .expect(201);
      const agent = await signedIn();

      const all = await agent.get('/api/admin/quotes').expect(200);
      expect(all.body.counts.new).toBeGreaterThanOrEqual(1);
      const id = all.body.items[0].id;

      const patched = await agent
        .patch(`/api/admin/quotes/${id}`)
        .send({ status: 'quoted', adminNotes: 'Quoted KES 5,500' })
        .expect(200);
      expect(patched.body).toMatchObject({ status: 'quoted', adminNotes: 'Quoted KES 5,500' });

      const onlyQuoted = await agent.get('/api/admin/quotes?status=quoted').expect(200);
      expect(onlyQuoted.body.items.every((q: { status: string }) => q.status === 'quoted')).toBe(
        true,
      );
      await agent.patch(`/api/admin/quotes/${id}`).send({ status: 'nonsense' }).expect(422);
      await agent.get('/api/admin/quotes/99999').expect(404);
    });
  });

  describe('cakes and prices', () => {
    it('publishes a new cake with a processed photo, then removes it cleanly', async () => {
      const agent = await signedIn();
      const photo = await makePng(2400, 3000);

      const created = await agent
        .post('/api/admin/cakes')
        .field('title', 'Teal & Gold Wedding')
        .field('description', 'Three tiers of teal.')
        .field('imageAlt', 'Three tier teal wedding cake with gold trim')
        .field('categorySlug', 'wedding')
        .field('status', 'published')
        .field('useAsCover', 'true')
        .attach('image', photo, { filename: 'x.png', contentType: 'image/png' })
        .expect(201);
      expect(created.body).toMatchObject({
        slug: 'teal-and-gold-wedding',
        status: 'published',
        isCover: true,
      });
      expect(created.body.image.width).toBeLessThanOrEqual(1600);
      expect(created.body.image.thumbHeight).toBeLessThanOrEqual(640);
      expect(
        await t.app
          .get(StorageService)
          .exists('public', created.body.image.src.replace('/media/', '')),
      ).toBe(true);

      let cat = (await request(http()).get('/api/catalogue')).body;
      expect(cat.categories.find((c: { slug: string }) => c.slug === 'wedding')).toMatchObject({
        cakeCount: 1,
      });

      // Same title again gets a distinct URL.
      const second = await agent
        .post('/api/admin/cakes')
        .field('title', 'Teal & Gold Wedding')
        .field('imageAlt', 'Another teal wedding cake')
        .field('categorySlug', 'wedding')
        .attach('image', photo, { filename: 'y.png', contentType: 'image/png' })
        .expect(201);
      expect(second.body.slug).toBe('teal-and-gold-wedding-2');
      expect(second.body.status).toBe('draft');
      cat = (await request(http()).get('/api/catalogue')).body;
      expect(
        cat.cakes.find((c: { slug: string }) => c.slug === 'teal-and-gold-wedding-2'),
      ).toBeUndefined(); // drafts stay private

      await agent.delete(`/api/admin/cakes/${created.body.id}`).expect(204);
      expect(
        await t.app
          .get(StorageService)
          .exists('public', created.body.image.src.replace('/media/', '')),
      ).toBe(false);
      await agent.delete(`/api/admin/cakes/${created.body.id}`).expect(404);
    });

    it('requires a photo and rejects non-images', async () => {
      const agent = await signedIn();
      const base = () =>
        agent
          .post('/api/admin/cakes')
          .field('title', 'No Photo')
          .field('imageAlt', 'Alt text here')
          .field('categorySlug', 'birthday');
      expect((await base().expect(422)).body.errors.image).toBeDefined();
      const res = await base()
        .attach('image', Buffer.from('not an image'), {
          filename: 'a.jpg',
          contentType: 'image/jpeg',
        })
        .expect(422);
      expect(res.body.errors.image).toMatch(/JPG, PNG or WebP/);
    });

    it('updates a flavour price and the storefront reflects it', async () => {
      const agent = await signedIn();
      const flavours = (await agent.get('/api/admin/flavours').expect(200)).body;
      const vanilla = flavours.find((f: { slug: string }) => f.slug === 'vanilla');
      await agent.patch(`/api/admin/flavours/${vanilla.id}`).send({ pricePerKg: 3000 }).expect(200);
      await agent.patch(`/api/admin/flavours/${vanilla.id}`).send({ pricePerKg: -5 }).expect(422);
      const cat = (await request(http()).get('/api/catalogue')).body;
      expect(cat.flavours.find((f: { slug: string }) => f.slug === 'vanilla').pricePerKg).toBe(
        3000,
      );

      await agent.patch(`/api/admin/flavours/${vanilla.id}`).send({ active: false }).expect(200);
      const hidden = (await request(http()).get('/api/catalogue')).body;
      expect(hidden.flavours.find((f: { slug: string }) => f.slug === 'vanilla')).toBeUndefined();
    });
  });

  describe('subscribers', () => {
    it('exports a CSV that cannot be used for formula injection', async () => {
      await request(http()).post('/api/newsletter').send({ email: '=cmd@example.com' });
      await request(http()).post('/api/newsletter').send({ email: 'ok@example.com' });
      const agent = await signedIn();
      const res = await agent.get('/api/admin/subscribers/export.csv').expect(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('"ok@example.com"');
      expect(res.text).not.toMatch(/^"=/m);
    });
  });
});
