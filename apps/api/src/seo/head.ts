import { SITE } from '@chachas/shared';
import { esc, safeJson } from './html';
import type { PageMeta, SeoContext } from './pages';

/** Renders the per-page <head> tags that the static index.html leaves out. */
export function renderHead(meta: PageMeta, ctx: SeoContext): string {
  const live = ctx.indexing && meta.indexable;
  const robots = live ? 'index,follow,max-image-preview:large' : 'noindex,nofollow';
  const url = `${ctx.siteUrl}${meta.path}`;
  const tags: string[] = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    `<meta name="robots" content="${robots}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(SITE.name)}">`,
    `<meta property="og:locale" content="${SITE.locale}">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    `<meta property="og:description" content="${esc(meta.description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ];

  // Verification tags work in preview mode too, so ownership can be proven before launch.
  if (ctx.googleVerification) {
    tags.push(`<meta name="google-site-verification" content="${esc(ctx.googleVerification)}">`);
  }
  if (ctx.bingVerification)
    tags.push(`<meta name="msvalidate.01" content="${esc(ctx.bingVerification)}">`);

  if (meta.image) {
    tags.push(`<meta property="og:image" content="${esc(meta.image.url)}">`);
    if (meta.image.width)
      tags.push(`<meta property="og:image:width" content="${meta.image.width}">`);
    if (meta.image.height)
      tags.push(`<meta property="og:image:height" content="${meta.image.height}">`);
    tags.push(`<meta property="og:image:alt" content="${esc(meta.image.alt)}">`);
  }

  // Canonical URLs and structured data are only asserted for a live, indexable site, so a preview
  // address can never claim to be the real one.
  if (live) {
    tags.push(`<link rel="canonical" href="${esc(url)}">`);
    for (const ld of meta.jsonLd)
      tags.push(`<script type="application/ld+json">${safeJson(ld)}</script>`);
  }
  if (meta.preloadImage) {
    tags.push(
      `<link rel="preload" as="image" href="${esc(meta.preloadImage)}" fetchpriority="high">`,
    );
  }
  return tags.join('\n');
}

export const HEAD_PLACEHOLDER = '<!--app-head-->';
export const NOSCRIPT_PLACEHOLDER = '<!--app-noscript-->';

export function injectIntoTemplate(template: string, meta: PageMeta, ctx: SeoContext): string {
  return template
    .replace(HEAD_PLACEHOLDER, () => renderHead(meta, ctx))
    .replace(NOSCRIPT_PLACEHOLDER, () => `<noscript>${meta.noscriptHtml}</noscript>`);
}
