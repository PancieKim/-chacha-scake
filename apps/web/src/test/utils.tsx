import type { CatalogueDto, ReviewsDto, SiteConfigDto } from '@chachas/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';

const image = {
  src: '/media/a.jpg',
  thumbSrc: '/media/t.jpg',
  width: 900,
  height: 1200,
  thumbWidth: 480,
  thumbHeight: 640,
  alt: 'A pink cake',
  objectPosition: '50% 40%',
};

export const CATALOGUE: CatalogueDto = {
  categories: [
    { slug: 'birthday', name: 'Birthday', blurb: 'Candles.', cakeCount: 1, cover: image },
    { slug: 'wedding', name: 'Wedding & Engagement', blurb: 'Vows.', cakeCount: 0, cover: null },
  ],
  cakes: [
    {
      slug: 'pink-cake',
      title: 'Pink Cake',
      description: 'So pink.',
      categorySlug: 'birthday',
      quoteOnly: false,
      image,
    },
  ],
  flavours: [
    { slug: 'vanilla', name: 'Vanilla', tagline: 'Classic', pricePerKg: 2400 },
    { slug: 'chocolate', name: 'Chocolate', tagline: 'Rich', pricePerKg: 2800 },
  ],
};

export const NO_REVIEWS: ReviewsDto = { items: [], count: 0, average: null };
export const SITE_PREVIEW: SiteConfigDto = { preview: true, town: null, social: [] };

type Handler = (init?: RequestInit) => { status?: number; body?: unknown };

/** Replaces fetch with an in-memory API. Returns the spy so tests can inspect calls. */
export function mockApi(overrides: Record<string, Handler> = {}) {
  const routes: Record<string, Handler> = {
    '/api/catalogue': () => ({ body: CATALOGUE }),
    '/api/reviews': () => ({ body: NO_REVIEWS }),
    '/api/site': () => ({ body: SITE_PREVIEW }),
    ...overrides,
  };
  const spy = vi.fn(async (url: string, init?: RequestInit) => {
    const handler = routes[`${init?.method ?? 'GET'} ${url}`] ?? routes[url];
    if (!handler) throw new Error(`Unmocked request: ${init?.method ?? 'GET'} ${url}`);
    const { status = 200, body } = handler(init);
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', spy);
  return spy;
}

export function renderAt(ui: ReactElement, path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}
