import { count } from 'drizzle-orm';
import request from 'supertest';
import { quoteImages, quoteRequests, subscribers } from '../src/db/schema';
import { ADMIN, createTestApp, makePng, TestApp, validQuote } from './helpers';

function submit(
  t: TestApp,
  fields: Record<string, string>,
  files: { name: string; data: Buffer; type: string }[] = [],
) {
  const req = request(t.app.getHttpServer()).post('/api/quotes');
  for (const [k, v] of Object.entries(fields)) req.field(k, v);
  for (const f of files) req.attach('images', f.data, { filename: f.name, contentType: f.type });
  return req;
}

describe('POST /api/quotes', () => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp()));
  afterAll(() => t.close());

  it('stores a request with pictures and returns a reference', async () => {
    const png = await makePng();
    const res = await submit(t, { ...validQuote(), cake: 'rose-gold-ombre' }, [
      { name: 'idea.png', data: png, type: 'image/png' },
    ]).expect(201);
    expect(res.body.reference).toMatch(/^CQ-\d{4}$/);

    const rows = await t.db.select({ n: count() }).from(quoteImages);
    expect(rows[0]!.n).toBe(1);
  });

  it('normalises the phone number and keeps the inspiration cake', async () => {
    const agent = request.agent(t.app.getHttpServer());
    await agent.post('/api/admin/auth/login').send(ADMIN).expect(200);
    const list = await agent.get('/api/admin/quotes').expect(200);
    const q = list.body.items[0];
    expect(q.phone).toBe('+254712345678');
    expect(q.cake).toEqual({ slug: 'rose-gold-ombre', title: 'Rose Gold Ombré' });
    expect(q.flavour).toBe('Vanilla');
  });

  it('never exposes customer pictures publicly, only to a signed-in admin', async () => {
    const agent = request.agent(t.app.getHttpServer());
    await agent.post('/api/admin/auth/login').send(ADMIN).expect(200);
    const q = (await agent.get('/api/admin/quotes').expect(200)).body.items[0];
    const url = q.images[0].url as string;

    await request(t.app.getHttpServer()).get(url).expect(401);
    await request(t.app.getHttpServer()).get('/media/quotes/1/anything.jpg').expect(404);
    const img = await agent.get(url).expect(200);
    expect(img.headers['content-type']).toBe('image/jpeg');
  });

  it('rejects a dishonest file even if it claims to be a PNG', async () => {
    const before = (await t.db.select({ n: count() }).from(quoteRequests))[0]!.n;
    const res = await submit(t, validQuote(), [
      { name: 'evil.png', data: Buffer.from('<script>alert(1)</script>'), type: 'image/png' },
    ]).expect(422);
    expect(res.body.errors.images).toMatch(/JPG, PNG or WebP/);
    expect((await t.db.select({ n: count() }).from(quoteRequests))[0]!.n).toBe(before);
  });

  it('enforces the size and count limits', async () => {
    const big = Buffer.alloc(5 * 1024 * 1024 + 10, 1);
    await submit(t, validQuote(), [{ name: 'big.png', data: big, type: 'image/png' }]).expect(413);
    const png = await makePng();
    const six = Array.from({ length: 6 }, (_, i) => ({
      name: `${i}.png`,
      data: png,
      type: 'image/png',
    }));
    await submit(t, validQuote(), six).expect(400);
  });

  it('returns field-level errors for bad input', async () => {
    const res = await submit(
      t,
      validQuote({ occasion: '', phone: '123', neededOn: '2020-01-01' }),
    ).expect(422);
    expect(Object.keys(res.body.errors).sort()).toEqual(['neededOn', 'occasion', 'phone']);
    const bad = await submit(t, validQuote({ flavour: 'does-not-exist' })).expect(422);
    expect(bad.body.errors.flavour).toBeDefined();
  });

  it('silently drops honeypot submissions', async () => {
    const before = (await t.db.select({ n: count() }).from(quoteRequests))[0]!.n;
    await submit(t, { ...validQuote(), website: 'http://spam.example' }).expect(201);
    expect((await t.db.select({ n: count() }).from(quoteRequests))[0]!.n).toBe(before);
  });
});

describe('POST /api/newsletter', () => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp()));
  afterAll(() => t.close());

  it('is idempotent and case-insensitive', async () => {
    const http = () => request(t.app.getHttpServer()).post('/api/newsletter');
    await http().send({ email: 'Amina@Example.com' }).expect(200, { ok: true });
    await http().send({ email: 'amina@example.com' }).expect(200, { ok: true });
    expect((await t.db.select({ n: count() }).from(subscribers))[0]!.n).toBe(1);
  });

  it('rejects invalid emails', async () => {
    const res = await request(t.app.getHttpServer())
      .post('/api/newsletter')
      .send({ email: 'nope' })
      .expect(422);
    expect(res.body.errors.email).toBeDefined();
  });
});
