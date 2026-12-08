import request from 'supertest';
import { ADMIN, createTestApp, makePng, TestApp, validQuote } from './helpers';

describe('owner tools', () => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp()));
  afterAll(() => t.close());
  const http = () => t.app.getHttpServer();
  const signIn = async (password = ADMIN.password) => {
    const agent = request.agent(http());
    const res = await agent.post('/api/admin/auth/login').send({ email: ADMIN.email, password });
    return {
      agent,
      res,
      cookie: (res.headers['set-cookie'] as unknown as string[] | undefined)?.[0]?.split(';')[0],
    };
  };

  describe('session check', () => {
    it('answers 200 with no user when signed out (no error noise on the login screen)', async () => {
      await request(http()).get('/api/admin/auth/session').expect(200, { user: null });
    });
    it('returns the user when signed in', async () => {
      const { agent } = await signIn();
      const res = await agent.get('/api/admin/auth/session').expect(200);
      expect(res.body.user).toMatchObject({ email: ADMIN.email });
    });
  });

  describe('collections', () => {
    it('lists, creates, renames, reorders and deletes collections', async () => {
      const { agent } = await signIn();
      const list = (await agent.get('/api/admin/categories').expect(200)).body;
      expect(list).toHaveLength(9);
      expect(list.find((c: { slug: string }) => c.slug === 'birthday').cakeCount).toBe(3);

      const made = await agent
        .post('/api/admin/categories')
        .send({ name: 'Giftings & Bouquets', blurb: 'Flowers and money bouquets.' })
        .expect(201);
      expect(made.body).toMatchObject({
        slug: 'giftings-and-bouquets',
        cakeCount: 0,
        sortOrder: 10,
      });
      const dup = await agent
        .post('/api/admin/categories')
        .send({ name: 'Giftings & Bouquets' })
        .expect(201);
      expect(dup.body.slug).toBe('giftings-and-bouquets-2');

      const renamed = await agent
        .patch(`/api/admin/categories/${made.body.id}`)
        .send({ name: 'Gift Bouquets' })
        .expect(200);
      expect(renamed.body).toMatchObject({ name: 'Gift Bouquets', slug: 'giftings-and-bouquets' }); // address never changes
      await agent.patch(`/api/admin/categories/${made.body.id}`).send({}).expect(422);

      // Moving the newest collection up puts it just before the one above it.
      const moved = (
        await agent
          .post(`/api/admin/categories/${dup.body.id}/move`)
          .send({ direction: 'up' })
          .expect(200)
      ).body;
      const slugs = moved.map((c: { slug: string }) => c.slug);
      expect(slugs.indexOf('giftings-and-bouquets-2')).toBe(
        slugs.indexOf('giftings-and-bouquets') - 1,
      );
      // Moving the first collection up is a harmless no-op.
      const first = moved[0];
      const again = (
        await agent
          .post(`/api/admin/categories/${first.id}/move`)
          .send({ direction: 'up' })
          .expect(200)
      ).body;
      expect(again.map((c: { slug: string }) => c.slug)).toEqual(slugs);
      // the public site follows the new order and name
      const pub = (await request(http()).get('/api/catalogue')).body.categories;
      expect(pub.map((c: { slug: string }) => c.slug)).toEqual(slugs);
      expect(pub.find((c: { slug: string }) => c.slug === 'giftings-and-bouquets').name).toBe(
        'Gift Bouquets',
      );

      await agent.delete(`/api/admin/categories/${dup.body.id}`).expect(204);
      await agent.delete(`/api/admin/categories/${dup.body.id}`).expect(404);
    });

    it('refuses to delete a collection that still has cakes', async () => {
      const { agent } = await signIn();
      const birthday = (await agent.get('/api/admin/categories')).body.find(
        (c: { slug: string }) => c.slug === 'birthday',
      );
      const res = await agent.delete(`/api/admin/categories/${birthday.id}`).expect(409);
      expect(res.body.message).toMatch(/still has cakes/);
    });

    it('lets a cake be filed under a new collection', async () => {
      const { agent } = await signIn();
      const cat = (await agent.post('/api/admin/categories').send({ name: 'Cupcakes' }).expect(201))
        .body;
      const cake = await agent
        .post('/api/admin/cakes')
        .field('title', 'Rose Cupcakes')
        .field('imageAlt', 'Twelve rose cupcakes on a plate')
        .field('categorySlug', cat.slug)
        .field('status', 'published')
        .field('useAsCover', 'true')
        .attach('image', await makePng(900, 1200), { filename: 'c.png', contentType: 'image/png' })
        .expect(201);
      const pub = (await request(http()).get('/api/catalogue')).body.categories.find(
        (c: { slug: string }) => c.slug === 'cupcakes',
      );
      expect(pub).toMatchObject({ cakeCount: 1 });
      expect(pub.cover.src).toBe(cake.body.image.src);
    });

    it('is protected', async () => {
      await request(http()).post('/api/admin/categories').send({ name: 'Nope' }).expect(401);
      await request(http()).delete('/api/admin/categories/1').expect(401);
    });
  });

  describe('summary badges', () => {
    it('counts what needs attention', async () => {
      await request(http())
        .post('/api/quotes')
        .field('occasion', 'Birthday')
        .field('flavour', 'vanilla')
        .field('colour', 'Rose')
        .field('neededOn', validQuote().neededOn)
        .field('phone', '0711 222 333')
        .expect(201);
      await request(http())
        .post('/api/reviews')
        .send({ name: 'Zawadi', rating: 5, message: 'Absolutely delicious cake.' })
        .expect(201);
      await request(http()).post('/api/newsletter').send({ email: 'sub@example.com' }).expect(200);

      const { agent } = await signIn();
      const s = (await agent.get('/api/admin/summary').expect(200)).body;
      expect(s.newQuotes).toBeGreaterThanOrEqual(1);
      expect(s.pendingReviews).toBeGreaterThanOrEqual(1);
      expect(s.subscribers).toBeGreaterThanOrEqual(1);
      expect(s.cakes.published).toBeGreaterThanOrEqual(12);
      await request(http()).get('/api/admin/summary').expect(401);
    });
  });

  describe('removing personal data', () => {
    it('deletes a subscriber', async () => {
      await request(http()).post('/api/newsletter').send({ email: 'gone@example.com' }).expect(200);
      const { agent } = await signIn();
      const sub = (await agent.get('/api/admin/subscribers')).body.find(
        (s: { email: string }) => s.email === 'gone@example.com',
      );
      await agent.delete(`/api/admin/subscribers/${sub.id}`).expect(204);
      await agent.delete(`/api/admin/subscribers/${sub.id}`).expect(404);
      await request(http()).delete(`/api/admin/subscribers/${sub.id}`).expect(401);
    });
  });

  describe('password change', () => {
    const NEW = 'a-brand-new-passphrase-2026';

    it('validates, then changes the password and signs out every other session', async () => {
      const first = await signIn();
      const other = await signIn(); // e.g. a forgotten laptop
      await other.agent.get('/api/admin/auth/me').expect(200);

      await first.agent
        .post('/api/admin/auth/password')
        .send({ currentPassword: 'wrong-password', newPassword: NEW })
        .expect(401);
      const weak = await first.agent
        .post('/api/admin/auth/password')
        .send({ currentPassword: ADMIN.password, newPassword: 'short' })
        .expect(422);
      expect(weak.body.errors.newPassword).toMatch(/12 characters/);
      await first.agent
        .post('/api/admin/auth/password')
        .send({ currentPassword: ADMIN.password, newPassword: ADMIN.password })
        .expect(422);

      await first.agent
        .post('/api/admin/auth/password')
        .send({ currentPassword: ADMIN.password, newPassword: NEW })
        .expect(200);

      await first.agent.get('/api/admin/auth/me').expect(200); // this browser stays signed in
      await other.agent.get('/api/admin/auth/me').expect(401); // the other session is revoked
      await request(http()).get('/api/admin/auth/me').set('Cookie', other.cookie!).expect(401);
      expect((await signIn(ADMIN.password)).res.status).toBe(401); // old password no longer works
      expect((await signIn(NEW)).res.status).toBe(200);
    });

    it('requires being signed in', async () => {
      await request(http())
        .post('/api/admin/auth/password')
        .send({ currentPassword: 'x', newPassword: 'y'.repeat(12) })
        .expect(401);
    });
  });
});
