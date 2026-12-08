import type { CatalogueDto } from '@chachas/shared';
import { esc } from './html';
import type { SeoContext } from './pages';

/** sitemap.xml including image entries, so Google Images can find the cake photos. */
export function buildSitemap(cat: CatalogueDto, ctx: SeoContext): string {
  const abs = (p: string) => esc(`${ctx.siteUrl}${p}`);
  const urls: string[] = [
    `  <url><loc>${abs('/')}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
    `  <url><loc>${abs('/create')}</loc><priority>0.7</priority></url>`,
    `  <url><loc>${abs('/reviews')}</loc><priority>0.5</priority></url>`,
    `  <url><loc>${abs('/privacy')}</loc><priority>0.2</priority></url>`,
  ];
  for (const c of cat.categories.filter((x) => x.cakeCount > 0)) {
    urls.push(`  <url><loc>${abs(`/collections/${c.slug}`)}</loc><priority>0.8</priority></url>`);
  }
  for (const k of cat.cakes) {
    urls.push(
      `  <url><loc>${abs(`/cakes/${k.slug}`)}</loc><priority>0.6</priority>` +
        `<image:image><image:loc>${abs(k.image.src)}</image:loc></image:image></url>`,
    );
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
}

export function buildRobots(ctx: SeoContext): string {
  if (!ctx.indexing) return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${ctx.siteUrl}/sitemap.xml\n`;
}
