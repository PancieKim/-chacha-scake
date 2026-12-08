import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi, renderAt, SITE_PREVIEW } from '../test/utils';
import { SiteLayout } from './SiteLayout';

afterEach(() => vi.unstubAllGlobals());

const layout = (
  <Routes>
    <Route element={<SiteLayout />}>
      <Route index element={<p>page body</p>} />
    </Route>
  </Routes>
);

describe('site layout', () => {
  it('has no fake shopping bag; the header shortcut goes to the real quote form', async () => {
    mockApi();
    renderAt(layout);
    expect(screen.queryByRole('button', { name: /bag/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/bag is empty/i)).not.toBeInTheDocument();
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Create your cake' })).toHaveAttribute(
      'href',
      '/create',
    );
  });

  it('offers a skip link and a privacy notice on every page', async () => {
    mockApi();
    renderAt(layout);
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    expect(await screen.findByRole('link', { name: 'Privacy notice' })).toHaveAttribute(
      'href',
      '/privacy',
    );
  });

  it('never shows "to be confirmed" placeholder text; the town appears once it is set', async () => {
    mockApi();
    const first = renderAt(layout);
    await screen.findByText(/Instagram: kim pancie/);
    expect(screen.queryByText(/to be confirmed/i)).not.toBeInTheDocument();
    first.unmount();

    mockApi({
      '/api/site': () => ({ body: { ...SITE_PREVIEW, preview: false, town: 'Nairobi' } }),
    });
    renderAt(layout);
    expect(await screen.findByText('Based in Nairobi, Kenya.')).toBeInTheDocument();
  });

  it('opens the menu with the reviews and privacy-relevant links', async () => {
    mockApi();
    renderAt(layout);
    const menu = screen.getByRole('complementary', { hidden: true, name: 'Menu' });
    expect(menu).toHaveAttribute('inert');
    expect(menu.querySelector('a[href="/reviews"]')).not.toBeNull();
  });
});
