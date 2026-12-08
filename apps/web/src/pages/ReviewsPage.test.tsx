import type { ReviewsDto } from '@chachas/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi, renderAt } from '../test/utils';
import { ReviewsPage } from './ReviewsPage';

afterEach(() => vi.unstubAllGlobals());

const WITH_REVIEWS: ReviewsDto = {
  count: 2,
  average: 4.5,
  items: [
    {
      id: 1,
      name: 'Amina',
      rating: 5,
      message: 'Beautiful cake, tasted divine.',
      occasion: 'Birthday',
      featured: true,
      createdAt: '2026-11-01T10:00:00Z',
    },
    {
      id: 2,
      name: 'Brian',
      rating: 4,
      message: '<img src=x onerror=alert(1)> on time!',
      occasion: null,
      featured: false,
      createdAt: '2026-11-02T10:00:00Z',
    },
  ],
};

describe('ReviewsPage', () => {
  it('is honest when there are no reviews yet', async () => {
    mockApi();
    renderAt(<ReviewsPage />, '/reviews');
    expect(await screen.findByText('Kind words will live here.')).toBeInTheDocument();
    expect(screen.queryByText(/out of 5 stars/)).not.toBeInTheDocument();
  });

  it('shows the average and every published review, escaping customer text', async () => {
    mockApi({ '/api/reviews': () => ({ body: WITH_REVIEWS }) });
    const { container } = renderAt(<ReviewsPage />, '/reviews');
    expect(await screen.findByText('4.5')).toBeInTheDocument();
    expect(screen.getByText(/from 2 reviews/)).toBeInTheDocument();
    expect(screen.getByText(/Beautiful cake/)).toBeInTheDocument();
    expect(container.querySelector('img[onerror]')).toBeNull(); // rendered as text, not HTML
    expect(screen.getByText(/onerror=alert\(1\)/)).toBeInTheDocument();
  });

  it('requires a rating and name, then confirms that the review awaits approval', async () => {
    const spy = mockApi({ 'POST /api/reviews': () => ({ status: 201, body: { ok: true } }) });
    renderAt(<ReviewsPage />, '/reviews');
    await screen.findByText('Kind words will live here.');

    await userEvent.click(screen.getByRole('button', { name: 'Send my review' }));
    expect(await screen.findByText('Choose a star rating.')).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalledWith(
      '/api/reviews',
      expect.objectContaining({ method: 'POST' }),
    );

    await userEvent.click(screen.getByRole('radio', { name: '5 stars' }));
    await userEvent.type(screen.getByLabelText('Your name'), 'Amina');
    await userEvent.type(screen.getByLabelText(/Your review/), 'Loved every bite of this cake.');
    await userEvent.click(screen.getByRole('button', { name: 'Send my review' }));

    expect(await screen.findByText(/once it has been approved/)).toBeInTheDocument();
    const post = spy.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect(JSON.parse(post[1]!.body as string)).toMatchObject({ name: 'Amina', rating: 5 });
  });
});
