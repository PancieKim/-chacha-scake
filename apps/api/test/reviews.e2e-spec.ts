import request from 'supertest';
import { ADMIN, createTestApp, TestApp } from './helpers';

describe('reviews', () => {
  let t: TestApp;
  beforeAll(
    async () =>
      (t = await createTestApp({ SITE_URL: 'https://cakes.example', SEO_INDEXING: 'true' })),
  );
  afterAll(() => t.close());
  const http = () => t.app.getHttpServer();
  const post = (body: Record<string, unknown>) => request(http()).post('/api/reviews').send(body);
  const signedIn = async () => {
    const agent = request.agent(http());
    // http cookie is Secure under https SITE_URL, so authenticate by reusing the cookie header manually.
    const res = await agent.post('/api/admin/auth/login').send(ADMIN).expect(200);
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0]!.split(';')[0]!;
    return {
      get: (p: string) => request(http()).get(p).set('Cookie', cookie),
      patch: (p: string) => request(http()).patch(p).set('Cookie', cookie),
      delete: (p: string) => request(http()).delete(p).set('Cookie', cookie),
    };
  };

  it('starts empty, with no invented reviews', async () => {
    const res = await request(http()).get('/api/reviews').expect(200);
    expect(res.body).toEqual({ items: [], count: 0, average: null });
  });

  it('holds a new review for approval: nothing is public until the owner approves', async () => {
    await post({
      name: 'Amina',
      rating: 5,
      message: 'The cake was beautiful and tasted even better.',
      occasion: 'Birthday',
    }).expect(201);
    expect((await request(http()).get('/api/reviews')).body.count).toBe(0);

    const admin = await signedIn();
    const pending = (await admin.get('/api/admin/reviews?status=pending').expect(200)).body;
    expect(pending.pending).toBe(1);
    const id = pending.items[0].id;

    await admin
      .patch(`/api/admin/reviews/${id}`)
      .send({ status: 'approved', featured: true })
      .expect(200);
    const pub = (await request(http()).get('/api/reviews')).body;
    expect(pub).toMatchObject({ count: 1, average: 5 });
    expect(pub.items[0]).toMatchObject({
      name: 'Amina',
      rating: 5,
      featured: true,
      occasion: 'Birthday',
    });
  });

  it('averages ratings, lists featured reviews first, and hides rejected ones', async () => {
    await post({
      name: 'Brian',
      rating: 4,
      message: 'Lovely design and delivered on time.',
    }).expect(201);
    await post({
      name: 'Spammer',
      rating: 1,
      message: 'Buy cheap watches at my website now',
    }).expect(201);
    const admin = await signedIn();
    const all = (await admin.get('/api/admin/reviews').expect(200)).body.items as {
      id: number;
      name: string;
    }[];
    await admin
      .patch(`/api/admin/reviews/${all.find((r) => r.name === 'Brian')!.id}`)
      .send({ status: 'approved' })
      .expect(200);
    await admin
      .patch(`/api/admin/reviews/${all.find((r) => r.name === 'Spammer')!.id}`)
      .send({ status: 'rejected' })
      .expect(200);

    const pub = (await request(http()).get('/api/reviews')).body;
    expect(pub.count).toBe(2);
    expect(pub.average).toBe(4.5);
    expect(pub.items.map((r: { name: string }) => r.name)).toEqual(['Amina', 'Brian']); // featured first
    expect(JSON.stringify(pub)).not.toContain('Spammer');
  });

  it('un-features a review when it is hidden', async () => {
    const admin = await signedIn();
    const amina = (await admin.get('/api/admin/reviews').expect(200)).body.items.find(
      (r: { name: string }) => r.name === 'Amina',
    );
    const res = await admin
      .patch(`/api/admin/reviews/${amina.id}`)
      .send({ status: 'rejected' })
      .expect(200);
    expect(res.body).toMatchObject({ status: 'rejected', featured: false });
  });

  it('validates input and ignores honeypot submissions', async () => {
    const bad = await post({ name: 'A', rating: 9, message: 'short' }).expect(422);
    expect(Object.keys(bad.body.errors).sort()).toEqual(['message', 'name', 'rating']);
    await post({
      name: 'Bot',
      rating: 5,
      message: 'Great great great great',
      website: 'http://spam',
    }).expect(201);
    const admin = await signedIn();
    const names = (await admin.get('/api/admin/reviews').expect(200)).body.items.map(
      (r: { name: string }) => r.name,
    );
    expect(names).not.toContain('Bot');
  });

  it('protects moderation behind sign-in', async () => {
    await request(http()).get('/api/admin/reviews').expect(401);
    await request(http()).patch('/api/admin/reviews/1').send({ status: 'approved' }).expect(401);
    await request(http()).delete('/api/admin/reviews/1').expect(401);
  });

  it('deletes a review', async () => {
    const admin = await signedIn();
    const id = (await admin.get('/api/admin/reviews').expect(200)).body.items[0].id;
    await admin.delete(`/api/admin/reviews/${id}`).expect(204);
    await admin.delete(`/api/admin/reviews/${id}`).expect(404);
  });

  it('has its own indexable page, escaped for crawlers, and is in the sitemap', async () => {
    const admin = await signedIn();
    await post({
      name: '<b>Eve</b>',
      rating: 5,
      message: 'Great <script>alert(1)</script> cake truly',
    }).expect(201);
    const id = (await admin.get('/api/admin/reviews?status=pending').expect(200)).body.items[0].id;
    await admin.patch(`/api/admin/reviews/${id}`).send({ status: 'approved' }).expect(200);

    const page = await request(http()).get('/reviews').expect(200);
    expect(page.text).toContain('<title>Reviews and testimonials | @chacha&#39;scakes</title>');
    expect(page.text).toContain('<link rel="canonical" href="https://cakes.example/reviews">');
    expect(page.text).not.toContain('<script>alert(1)');
    expect(page.text).toContain('&lt;script&gt;');
    expect((await request(http()).get('/sitemap.xml')).text).toContain(
      '<loc>https://cakes.example/reviews</loc>',
    );
  });
});
