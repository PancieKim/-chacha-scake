import request from 'supertest';
import { createTestApp, TestApp } from './helpers';

describe('SEO shell: preview mode (default)', () => {
  let t: TestApp;
  beforeAll(async () => (t = await createTestApp()));
  afterAll(() => t.close());
  const get = (p: string) => request(t.app.getHttpServer()).get(p);

  it('hides everything from search engines', async () => {
    const home = await get('/').expect(200);
    expect(home.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(home.text).toContain('<meta name="robots" content="noindex,nofollow">');
    expect(home.text).not.toContain('rel="canonical"');
    expect(home.text).not.toContain('application/ld+json');
    expect((await get('/robots.txt').expect(200)).text).toBe('User-agent: *\nDisallow: /\n');
    await get('/sitemap.xml').expect(404);
  });

  it('still gives link previews a real title and image', async () => {
    const res = await get('/cakes/rose-gold-ombre').expect(200);
    expect(res.text).toContain('<title>Rose Gold Ombré | @chacha&#39;scakes</title>');
    expect(res.text).toContain(
      'property="og:image" content="http://localhost:3000/media/cakes/thumbs/',
    );
  });
});

describe('SEO shell: live mode', () => {
  let t: TestApp;
  beforeAll(
    async () =>
      (t = await createTestApp({ SITE_URL: 'https://cakes.example', SEO_INDEXING: 'true' })),
  );
  afterAll(() => t.close());
  const get = (p: string) => request(t.app.getHttpServer()).get(p);

  it('gives every cake its own title, description, canonical and Product data', async () => {
    const res = await get('/cakes/ruby-and-gold-leaf').expect(200);
    expect(res.headers['x-robots-tag']).toBeUndefined();
    expect(res.text).toContain('<title>Ruby &amp; Gold Leaf | @chacha&#39;scakes</title>');
    expect(res.text).toContain(
      '<link rel="canonical" href="https://cakes.example/cakes/ruby-and-gold-leaf">',
    );
    expect(res.text).toContain('content="index,follow,max-image-preview:large"');

    const ld = [...res.text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
      (m) => JSON.parse(m[1]!),
    );
    const product = ld.find((x) => x['@type'] === 'Product');
    expect(product).toMatchObject({ name: 'Ruby & Gold Leaf', brand: { name: "@chacha'scakes" } });
    expect(product.offers).toMatchObject({ priceCurrency: 'KES', lowPrice: 2400, highPrice: 2800 });
    expect(ld.find((x) => x['@type'] === 'BreadcrumbList').itemListElement).toHaveLength(3);
    expect(res.text).toContain('<noscript><h1>Ruby &amp; Gold Leaf</h1>');
  });

  it('does not advertise a price for quote-only cakes', async () => {
    const res = await get('/cakes/sculpted-sneaker').expect(200);
    const product = [...res.text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]!))
      .find((x) => x['@type'] === 'Product');
    expect(product.offers).toBeUndefined();
  });

  it('describes the business on the home page and preloads the hero photo', async () => {
    const res = await get('/').expect(200);
    expect(res.text).toContain('"@type":"Bakery"');
    expect(res.text).toContain('"telephone":"+254714662284"');
    expect(res.text).toContain('rel="preload" as="image" href="/images/hero-rose-gold-ombre.jpg"');
  });

  it('returns a real 404 (and noindex) for unknown pages, cakes and collections', async () => {
    for (const p of ['/nope', '/cakes/not-a-cake', '/collections/nothing']) {
      const res = await get(p).expect(404);
      expect(res.text).toContain('content="noindex,nofollow"');
    }
  });

  it('keeps empty collections out of search results but still renders them', async () => {
    const res = await get('/collections/wedding').expect(200);
    expect(res.text).toContain('content="noindex,nofollow"');
    expect(res.text).not.toContain('rel="canonical"');
  });

  it('keeps the admin area out of search results', async () => {
    const res = await get('/admin/quotes').expect(200);
    expect(res.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(res.text).toContain('content="noindex,nofollow"');
  });

  it('has an indexable privacy notice page', async () => {
    const res = await get('/privacy').expect(200);
    expect(res.text).toContain('<title>Privacy notice | @chacha&#39;scakes</title>');
    expect(res.text).toContain('<link rel="canonical" href="https://cakes.example/privacy">');
    expect((await get('/sitemap.xml')).text).toContain('<loc>https://cakes.example/privacy</loc>');
  });

  it('publishes a sitemap with every cake, its photo, and no empty collections', async () => {
    const xml = (await get('/sitemap.xml').expect(200)).text;
    expect(xml).toContain('<loc>https://cakes.example/</loc>');
    expect(xml).toContain('<loc>https://cakes.example/collections/birthday</loc>');
    expect(xml).not.toContain('/collections/wedding');
    expect(xml.match(/<loc>https:\/\/cakes\.example\/cakes\//g)).toHaveLength(12);
    expect(xml.match(/<image:loc>/g)).toHaveLength(12);
    const robots = (await get('/robots.txt').expect(200)).text;
    expect(robots).toContain('Sitemap: https://cakes.example/sitemap.xml');
    expect(robots).toContain('Disallow: /admin');
  });

  it('answers unknown API and media URLs with JSON/404, not HTML', async () => {
    const api = await get('/api/nope').expect(404);
    expect(api.headers['content-type']).toContain('json');
    await get('/media/cakes/missing.jpg').expect(404);
    await get('/index.html').expect(301);
  });
});

describe('config safety', () => {
  it('refuses to go live over plain http', async () => {
    await expect(
      createTestApp({ SEO_INDEXING: 'true', SITE_URL: 'http://cakes.example' }),
    ).rejects.toThrow(/https/);
  });
});

describe('SEO shell: discoverability extras', () => {
  let t: TestApp;
  beforeAll(
    async () =>
      (t = await createTestApp({
        SITE_URL: 'https://cakes.example',
        SEO_INDEXING: 'true',
        GOOGLE_SITE_VERIFICATION: 'abcDEF1234567890_-xyz',
        BING_SITE_VERIFICATION: 'BING1234567890abcdef',
        SOCIAL_LINKS:
          'https://www.instagram.com/chachascakes, http://insecure.example, https://www.facebook.com/chachascakes',
        BUSINESS_TOWN: 'Nairobi',
      })),
  );
  afterAll(() => t.close());
  const get = (p: string) => request(t.app.getHttpServer()).get(p);

  it('adds Google and Bing ownership tags', async () => {
    const res = await get('/').expect(200);
    expect(res.text).toContain(
      '<meta name="google-site-verification" content="abcDEF1234567890_-xyz">',
    );
    expect(res.text).toContain('<meta name="msvalidate.01" content="BING1234567890abcdef">');
  });

  it('describes the business under every spelling people search for', async () => {
    const res = await get('/').expect(200);
    const ld = JSON.parse(
      /<script type="application\/ld\+json">(.*?)<\/script>/.exec(res.text)![1]!,
    );
    const bakery = ld['@graph'].find((n: { '@type': string }) => n['@type'] === 'Bakery');
    expect(bakery.alternateName).toEqual(
      expect.arrayContaining(["chacha's cakes", 'chachas cakes', 'chacha cakes']),
    );
    expect(bakery.sameAs).toEqual([
      'https://www.instagram.com/chachascakes',
      'https://www.facebook.com/chachascakes',
    ]);
    expect(bakery.address).toEqual({
      '@type': 'PostalAddress',
      addressCountry: 'KE',
      addressLocality: 'Nairobi',
    });
    expect(bakery.areaServed).toEqual({ '@type': 'City', name: 'Nairobi' });
  });

  it('redirects trailing slashes to the single canonical URL, keeping the query', async () => {
    const res = await get('/cakes/lady-in-red/?utm_source=ig').expect(301);
    expect(res.headers.location).toBe('/cakes/lady-in-red?utm_source=ig');
  });

  it('compresses HTML responses', async () => {
    const res = await get('/').set('Accept-Encoding', 'gzip').expect(200);
    expect(res.headers['content-encoding']).toBe('gzip');
  });

  it('rejects a malformed verification token at startup', async () => {
    await expect(createTestApp({ GOOGLE_SITE_VERIFICATION: '<script>' })).rejects.toThrow(
      /GOOGLE_SITE_VERIFICATION/,
    );
  });
});
