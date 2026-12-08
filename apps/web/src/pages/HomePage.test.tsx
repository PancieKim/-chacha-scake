import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Footer } from '../components/Footer';
import { mockApi, renderAt, SITE_PREVIEW } from '../test/utils';
import { HomePage } from './HomePage';

afterEach(() => vi.unstubAllGlobals());

describe('HomePage', () => {
  it('renders collections from the API and marks empty ones as coming soon', async () => {
    mockApi();
    renderAt(<HomePage />);
    expect(await screen.findByRole('heading', { name: 'Birthday' })).toBeInTheDocument();
    expect(screen.getByText('1 cake')).toBeInTheDocument();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    expect(screen.getByText('From KES 2,400 / 1 kg')).toBeInTheDocument();
  });

  it('invites the first review instead of inventing testimonials', async () => {
    mockApi();
    renderAt(<HomePage />);
    expect(await screen.findByText('Be the first to review')).toBeInTheDocument();
  });

  it('no longer shows a portrait of the founder', async () => {
    mockApi();
    renderAt(<HomePage />);
    await screen.findByText(/The sweet story behind/);
    expect(screen.queryByAltText(/portrait/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/The baker behind/)).not.toBeInTheDocument();
  });
});

describe('Footer social handles', () => {
  it('shows the handles as given, as plain text until real profile URLs are configured', async () => {
    mockApi();
    renderAt(<Footer />);
    expect(await screen.findByText('Instagram: kim pancie')).toBeInTheDocument();
    expect(screen.getByText('Facebook: pancie kim')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /kim pancie/ })).not.toBeInTheDocument();
  });

  it('links a handle once its real URL is configured', async () => {
    mockApi({
      '/api/site': () => ({
        body: { ...SITE_PREVIEW, preview: false, social: ['https://www.instagram.com/kimpancie'] },
      }),
    });
    renderAt(<Footer />);
    const link = await screen.findByRole('link', { name: 'Instagram: kim pancie' });
    expect(link).toHaveAttribute('href', 'https://www.instagram.com/kimpancie');
    expect(screen.getByText('Facebook: pancie kim').tagName).toBe('SPAN');
    expect(screen.queryByText(/Design preview/)).not.toBeInTheDocument(); // live site: no preview notice
  });
});
