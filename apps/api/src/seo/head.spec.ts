import { renderHead } from './head';
import { buildPageMeta } from './pages';
import { esc, safeJson } from './html';
import { buildRobots, buildSitemap } from './sitemap';
import type { CatalogueDto } from '@chachas/shared';

const image = {
  src: '/media/a.jpg',
  thumbSrc: '/media/t.jpg',
  width: 10,
  height: 10,
  thumbWidth: 5,
  thumbHeight: 5,
  alt: 'a',
  objectPosition: '50% 40%',
};
const nasty = `"><script>alert(1)</script> & '`;
const catalogue: CatalogueDto = {
  categories: [{ slug: 'birthday', name: nasty, blurb: nasty, cakeCount: 1, cover: image }],
  cakes: [
    {
      slug: 'x',
      title: nasty,
      description: nasty,
      categorySlug: 'birthday',
      quoteOnly: false,
      image: { ...image, alt: nasty },
    },
  ],
  flavours: [{ slug: 'v', name: 'Vanilla', tagline: '', pricePerKg: 2400 }],
};
const ctx = { siteUrl: 'https://cakes.example', indexing: true };

describe('html escaping', () => {
  it('escapes the characters that break out of attributes and text', () => {
    expect(esc(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
  it('keeps "</script>" from ending a JSON-LD block', () => {
    expect(safeJson({ a: '</script><script>alert(1)' })).not.toContain('</script>');
  });
});

describe('renderHead with hostile catalogue text', () => {
  it('never lets admin-entered text inject markup into head, JSON-LD or noscript', () => {
    const cake = buildPageMeta({ kind: 'cake', slug: 'x' }, catalogue, ctx);
    const col = buildPageMeta({ kind: 'collection', slug: 'birthday' }, catalogue, ctx);
    for (const meta of [cake, col]) {
      const html = renderHead(meta, ctx) + meta.noscriptHtml;
      expect(html).not.toContain('<script>alert(1)');
      expect(html.match(/<script/g)?.length ?? 0).toBe(
        html.match(/<script type="application\/ld\+json">/g)?.length ?? 0,
      );
    }
  });
});

describe('sitemap', () => {
  it('escapes URLs and omits empty collections', () => {
    const xml = buildSitemap(
      { ...catalogue, categories: [{ ...catalogue.categories[0]!, cakeCount: 0 }] },
      ctx,
    );
    expect(xml).not.toContain('/collections/birthday');
    expect(xml).toContain('<loc>https://cakes.example/cakes/x</loc>');
  });
  it('blocks everything in preview mode', () => {
    expect(buildRobots({ ...ctx, indexing: false })).toBe('User-agent: *\nDisallow: /\n');
  });
});
