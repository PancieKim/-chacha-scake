import type {
  AdminCakeDto,
  AdminFlavourDto,
  AdminCategoryDto,
  AdminQuoteDto,
  AdminQuoteListDto,
  AdminReviewDto,
  AdminSessionDto,
  AdminSubscriberDto,
  AdminSummaryDto,
  AdminUserDto,
  CatalogueDto,
  QuoteCreatedDto,
  QuoteStatus,
  ReviewStatus,
  ReviewsDto,
  SiteConfigDto,
} from '@chachas/shared';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Field-level messages from the server's validation (HTTP 422). */
    public errors: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { credentials: 'same-origin', ...init });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      res.status === 413
        ? 'One of the pictures is too large (5 MB maximum).'
        : (body?.message ?? 'Something went wrong.');
    throw new ApiError(
      res.status,
      Array.isArray(message) ? message.join(' ') : message,
      body?.errors ?? {},
    );
  }
  return body as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  reviews: () => request<ReviewsDto>('/api/reviews'),
  submitReview: (data: {
    name: string;
    rating: number;
    message: string;
    occasion?: string;
    website?: string;
  }) => request<{ ok: true }>('/api/reviews', json('POST', data)),
  site: () => request<SiteConfigDto>('/api/site'),
  catalogue: () => request<CatalogueDto>('/api/catalogue'),
  submitQuote: (form: FormData) =>
    request<QuoteCreatedDto>('/api/quotes', { method: 'POST', body: form }),
  subscribe: (email: string) => request<{ ok: true }>('/api/newsletter', json('POST', { email })),

  admin: {
    session: () => request<AdminSessionDto>('/api/admin/auth/session'),
    summary: () => request<AdminSummaryDto>('/api/admin/summary'),
    changePassword: (currentPassword: string, newPassword: string) =>
      request<AdminUserDto>(
        '/api/admin/auth/password',
        json('POST', { currentPassword, newPassword }),
      ),
    login: (email: string, password: string) =>
      request<AdminUserDto>('/api/admin/auth/login', json('POST', { email, password })),
    logout: () => request<void>('/api/admin/auth/logout', { method: 'POST' }),

    quotes: (status?: QuoteStatus, page = 1) =>
      request<AdminQuoteListDto>(
        `/api/admin/quotes?page=${page}${status ? `&status=${status}` : ''}`,
      ),
    deleteQuote: (id: number) => request<void>(`/api/admin/quotes/${id}`, { method: 'DELETE' }),
    quote: (id: number) => request<AdminQuoteDto>(`/api/admin/quotes/${id}`),
    updateQuote: (id: number, patch: { status?: QuoteStatus; adminNotes?: string }) =>
      request<AdminQuoteDto>(`/api/admin/quotes/${id}`, json('PATCH', patch)),

    categories: () => request<AdminCategoryDto[]>('/api/admin/categories'),
    createCategory: (data: { name: string; blurb: string }) =>
      request<AdminCategoryDto>('/api/admin/categories', json('POST', data)),
    updateCategory: (id: number, data: { name?: string; blurb?: string }) =>
      request<AdminCategoryDto>(`/api/admin/categories/${id}`, json('PATCH', data)),
    moveCategory: (id: number, direction: 'up' | 'down') =>
      request<AdminCategoryDto[]>(`/api/admin/categories/${id}/move`, json('POST', { direction })),
    deleteCategory: (id: number) =>
      request<void>(`/api/admin/categories/${id}`, { method: 'DELETE' }),
    cakes: () => request<AdminCakeDto[]>('/api/admin/cakes'),
    saveCake: (id: number | null, form: FormData) =>
      request<AdminCakeDto>(id ? `/api/admin/cakes/${id}` : '/api/admin/cakes', {
        method: id ? 'PATCH' : 'POST',
        body: form,
      }),
    deleteCake: (id: number) => request<void>(`/api/admin/cakes/${id}`, { method: 'DELETE' }),

    flavours: () => request<AdminFlavourDto[]>('/api/admin/flavours'),
    saveFlavour: (id: number | null, data: Partial<AdminFlavourDto>) =>
      request<AdminFlavourDto>(
        id ? `/api/admin/flavours/${id}` : '/api/admin/flavours',
        json(id ? 'PATCH' : 'POST', data),
      ),

    reviews: (status?: ReviewStatus) =>
      request<{ items: AdminReviewDto[]; pending: number }>(
        `/api/admin/reviews${status ? `?status=${status}` : ''}`,
      ),
    updateReview: (id: number, patch: { status?: ReviewStatus; featured?: boolean }) =>
      request<AdminReviewDto>(`/api/admin/reviews/${id}`, json('PATCH', patch)),
    deleteReview: (id: number) => request<void>(`/api/admin/reviews/${id}`, { method: 'DELETE' }),

    deleteSubscriber: (id: number) =>
      request<void>(`/api/admin/subscribers/${id}`, { method: 'DELETE' }),
    subscribers: () => request<AdminSubscriberDto[]>('/api/admin/subscribers'),
  },
};

/**
 * The public catalogue and reviews are cacheable for a minute, which is right for visitors. After
 * the owner edits something, refresh this browser's cached copy so the site shows the change at once.
 */
export async function refreshPublicData(): Promise<void> {
  await Promise.all(
    ['/api/catalogue', '/api/reviews'].map((u) =>
      fetch(u, { cache: 'reload' }).catch(() => undefined),
    ),
  );
}
