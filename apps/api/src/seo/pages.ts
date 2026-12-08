import { formatKes, SITE, type CakeDto, type CatalogueDto, type ReviewDto } from '@chachas/shared';
import { esc } from './html';

export interface SeoContext {
  siteUrl: string;
  indexing: boolean;
  googleVerification?: string;
  bingVerification?: string;
  /** Official profile URLs, so search engines connect the site to the social accounts. */
  sameAs?: string[];
  /** Town served; adds addressLocality / areaServed once the owner confirms it. */
  town?: string;
}

export interface PageMeta {
  status: 200 | 404;
  title: string;
  description: string;
  path: string;
  /** Whether the page deserves to be in search results (when indexing is on at all). */
  indexable: boolean;
  image?: { url: string; alt: string; width?: number; height?: number };
  preloadImage?: string;
  jsonLd: unknown[];
  /** Plain semantic HTML for crawlers and people without JavaScript. */
  noscriptHtml: string;
}

export type Route =
  | { kind: 'home' }
  | { kind: 'create' }
  | { kind: 'reviews' }
  | { kind: 'privacy' }
  | { kind: 'collection'; slug: string }
  | { kind: 'cake'; slug: string }
  | { kind: 'admin' }
  | { kind: 'unknown' };

export function matchRoute(pathname: string): Route {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (p === '/') return { kind: 'home' };
  if (p === '/create') return { kind: 'create' };
  if (p === '/reviews') return { kind: 'reviews' };
  if (p === '/privacy') return { kind: 'privacy' };
  if (p === '/admin' || p.startsWith('/admin/')) return { kind: 'admin' };
  let m = /^\/collections\/([a-z0-9-]+)$/.exec(p);
  if (m) return { kind: 'collection', slug: m[1]! };
  m = /^\/cakes\/([a-z0-9-]+)$/.exec(p);
  if (m) return { kind: 'cake', slug: m[1]! };
  return { kind: 'unknown' };
}

const abs = (ctx: SeoContext, path: string) => `${ctx.siteUrl}${path}`;
const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;

function bakeryJsonLd(ctx: SeoContext) {
  return [
    {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': abs(ctx, '/#website'),
          url: abs(ctx, '/'),
          name: SITE.name,
          inLanguage: SITE.language,
        },
        {
          '@type': 'Bakery',
          '@id': abs(ctx, '/#business'),
          name: SITE.name,
          // How people actually type the name into a search box (the "@" and apostrophe get dropped).
          alternateName: SITE.nameVariants,
          url: abs(ctx, '/'),
          description: SITE.defaultDescription,
          image: abs(ctx, SITE.ogImage),
          logo: abs(ctx, '/icon-512.png'),
          telephone: SITE.phoneE164,
          email: SITE.email,
          address: {
            '@type': 'PostalAddress',
            addressCountry: 'KE',
            ...(ctx.town ? { addressLocality: ctx.town } : {}),
          },
          areaServed: ctx.town
            ? { '@type': 'City', name: ctx.town }
            : { '@type': 'Country', name: 'Kenya' },
          currenciesAccepted: SITE.currency,
          ...(ctx.sameAs?.length ? { sameAs: ctx.sameAs } : {}),
          potentialAction: {
            '@type': 'OrderAction',
            target: abs(ctx, '/create'),
          },
        },
      ],
    },
  ];
}

const breadcrumbs = (ctx: SeoContext, trail: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((t, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: t.name,
    item: abs(ctx, t.path),
  })),
});

function productJsonLd(
  ctx: SeoContext,
  cake: CakeDto,
  categoryName: string,
  flavours: CatalogueDto['flavours'],
) {
  const prices = flavours.map((f) => f.pricePerKg);
  const product: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': abs(ctx, `/cakes/${cake.slug}#product`),
    name: cake.title,
    description: cake.description || `${cake.title} from ${SITE.name}.`,
    image: abs(ctx, cake.image.src),
    category: categoryName,
    brand: { '@type': 'Brand', name: SITE.name },
    url: abs(ctx, `/cakes/${cake.slug}`),
  };
  // Only advertise a price when there is one. Quote-only cakes are priced individually.
  if (!cake.quoteOnly && prices.length > 0) {
    product.offers = {
      '@type': 'AggregateOffer',
      priceCurrency: SITE.currency,
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: prices.length,
      url: abs(ctx, `/cakes/${cake.slug}`),
    };
  }
  return product;
}

/** Pure: turns a route plus catalogue data into everything the <head> and <noscript> need. */
export function buildPageMeta(
  route: Route,
  cat: CatalogueDto,
  ctx: SeoContext,
  reviews: ReviewDto[] = [],
): PageMeta {
  const ogDefault = { url: abs(ctx, SITE.ogImage), alt: SITE.ogImageAlt, width: 1200, height: 630 };

  switch (route.kind) {
    case 'home': {
      const hero = '/images/hero-rose-gold-ombre.jpg';
      return {
        status: 200,
        title: SITE.defaultTitle,
        description: SITE.defaultDescription,
        path: '/',
        indexable: true,
        image: ogDefault,
        preloadImage: hero,
        jsonLd: bakeryJsonLd(ctx),
        noscriptHtml: `<h1>${esc(SITE.name)}</h1><p>${esc(SITE.defaultDescription)}</p><p>${esc(SITE.nameVariants[0] ?? SITE.name)}: custom cakes${ctx.town ? ` in ${esc(ctx.town)}` : ' in Kenya'}.</p>
<nav aria-label="Collections"><ul>${cat.categories
          .filter((c) => c.cakeCount > 0)
          .map((c) => `<li>${link(`/collections/${c.slug}`, c.name)}</li>`)
          .join('')}</ul></nav>
<p>${link(`https://wa.me/${SITE.whatsapp}`, `WhatsApp ${SITE.phoneDisplay}`)} · ${link(`mailto:${SITE.email}`, SITE.email)}</p>`,
      };
    }

    case 'create':
      return {
        status: 200,
        title: `Create your cake | ${SITE.name}`,
        description: `Design your cake step by step or upload a picture of one you love, and ${SITE.name} will reply with a personal quotation. No charge until you approve.`,
        path: '/create',
        indexable: true,
        image: ogDefault,
        jsonLd: [
          breadcrumbs(ctx, [
            { name: 'Home', path: '/' },
            { name: 'Create your cake', path: '/create' },
          ]),
        ],
        noscriptHtml: `<h1>Create your cake</h1><p>Message us on ${link(`https://wa.me/${SITE.whatsapp}`, `WhatsApp ${SITE.phoneDisplay}`)} to request a quotation.</p>`,
      };

    case 'reviews':
      return {
        status: 200,
        title: `Reviews and testimonials | ${SITE.name}`,
        description: `Read what customers say about cakes from ${SITE.name}, or share your own experience.`,
        path: '/reviews',
        indexable: true,
        image: ogDefault,
        jsonLd: [
          breadcrumbs(ctx, [
            { name: 'Home', path: '/' },
            { name: 'Reviews', path: '/reviews' },
          ]),
        ],
        noscriptHtml: `<h1>Reviews and testimonials</h1>${
          reviews.length
            ? `<ul>${reviews.map((r) => `<li>${'★'.repeat(r.rating)} ${esc(r.message)} (${esc(r.name)})</li>`).join('')}</ul>`
            : '<p>Reviews will appear here once customers have shared them.</p>'
        }`,
      };

    case 'privacy':
      return {
        status: 200,
        title: `Privacy notice | ${SITE.name}`,
        description: `How ${SITE.name} collects, uses and protects your personal information, and how to ask for it to be corrected or deleted.`,
        path: '/privacy',
        indexable: true,
        image: ogDefault,
        jsonLd: [],
        noscriptHtml: `<h1>Privacy notice</h1><p>${esc(SITE.name)} collects only what is needed to answer your requests. To ask about, correct or delete your information, contact ${link(`mailto:${SITE.email}`, SITE.email)} or WhatsApp ${esc(SITE.phoneDisplay)}.</p>`,
      };

    case 'collection': {
      const c = cat.categories.find((x) => x.slug === route.slug);
      if (!c) return notFound(ctx);
      const cakes = cat.cakes.filter((k) => k.categorySlug === c.slug);
      const path = `/collections/${c.slug}`;
      return {
        status: 200,
        title: `${c.name} cakes | ${SITE.name}`,
        description: `${c.name} cakes from ${SITE.name}. ${c.blurb}`,
        path,
        // A collection with no photos yet is a thin page; keep it out of search results.
        indexable: cakes.length > 0,
        image: c.cover
          ? {
              url: abs(ctx, c.cover.thumbSrc),
              alt: c.cover.alt,
              width: c.cover.thumbWidth,
              height: c.cover.thumbHeight,
            }
          : ogDefault,
        jsonLd: [
          breadcrumbs(ctx, [
            { name: 'Home', path: '/' },
            { name: c.name, path },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: cakes.map((k, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: abs(ctx, `/cakes/${k.slug}`),
              name: k.title,
            })),
          },
        ],
        noscriptHtml: `<h1>${esc(c.name)}</h1><p>${esc(c.blurb)}</p><ul>${cakes
          .map((k) => `<li>${link(`/cakes/${k.slug}`, k.title)}</li>`)
          .join('')}</ul>`,
      };
    }

    case 'cake': {
      const cake = cat.cakes.find((k) => k.slug === route.slug);
      if (!cake) return notFound(ctx);
      const category = cat.categories.find((c) => c.slug === cake.categorySlug);
      const path = `/cakes/${cake.slug}`;
      const lowest = cat.flavours.length
        ? Math.min(...cat.flavours.map((f) => f.pricePerKg))
        : null;
      const priceText =
        cake.quoteOnly || lowest == null
          ? 'Priced individually.'
          : `From ${formatKes(lowest)} per kg.`;
      return {
        status: 200,
        title: `${cake.title} | ${SITE.name}`,
        description: `${cake.title}: ${cake.description} ${priceText}`.trim(),
        path,
        indexable: true,
        image: {
          url: abs(ctx, cake.image.thumbSrc),
          alt: cake.image.alt,
          width: cake.image.thumbWidth,
          height: cake.image.thumbHeight,
        },
        jsonLd: [
          breadcrumbs(ctx, [
            { name: 'Home', path: '/' },
            ...(category ? [{ name: category.name, path: `/collections/${category.slug}` }] : []),
            { name: cake.title, path },
          ]),
          productJsonLd(ctx, cake, category?.name ?? 'Cakes', cat.flavours),
        ],
        noscriptHtml: `<h1>${esc(cake.title)}</h1><p>${esc(cake.description)}</p><p><img src="${esc(cake.image.thumbSrc)}" alt="${esc(cake.image.alt)}" width="${cake.image.thumbWidth}" height="${cake.image.thumbHeight}"></p><p>${esc(priceText)}</p><p>${link(`https://wa.me/${SITE.whatsapp}`, 'Order on WhatsApp')}</p>`,
      };
    }

    case 'admin':
      return {
        status: 200,
        title: `Admin | ${SITE.name}`,
        description: 'Private admin area.',
        path: '/admin',
        indexable: false,
        jsonLd: [],
        noscriptHtml: '<p>The admin area needs JavaScript.</p>',
      };

    default:
      return notFound(ctx);
  }
}

function notFound(ctx: SeoContext): PageMeta {
  return {
    status: 404,
    title: `Page not found | ${SITE.name}`,
    description: 'That page does not exist. Browse our cakes or message us on WhatsApp.',
    path: '/',
    indexable: false,
    image: { url: abs(ctx, SITE.ogImage), alt: SITE.ogImageAlt },
    jsonLd: [],
    noscriptHtml: `<h1>Page not found</h1><p>${link('/', `Back to ${SITE.name}`)}</p>`,
  };
}
