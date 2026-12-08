import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi, renderAt } from '../test/utils';
import { AccountPage } from './AccountPage';
import { CollectionsPage } from './CollectionsPage';

afterEach(() => vi.unstubAllGlobals());

const SESSION = {
  '/api/admin/auth/session': () => ({ body: { user: { id: 1, email: 'owner@example.com' } } }),
};

describe('account page', () => {
  it('checks the new password locally, then changes it and explains what happened', async () => {
    const spy = mockApi({
      ...SESSION,
      'POST /api/admin/auth/password': () => ({ body: { id: 1, email: 'owner@example.com' } }),
    });
    renderAt(<AccountPage />);
    expect(await screen.findByText('owner@example.com')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Current password'), 'old-password-123');
    await userEvent.type(screen.getByLabelText(/New password/), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('Use at least 12 characters.')).toBeInTheDocument();
    expect(spy.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);

    await userEvent.clear(screen.getByLabelText(/New password/));
    await userEvent.type(screen.getByLabelText(/New password/), 'a-much-longer-passphrase');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText(/signed out/i)).toBeInTheDocument();
  });

  it('shows the server message when the current password is wrong', async () => {
    mockApi({
      ...SESSION,
      'POST /api/admin/auth/password': () => ({
        status: 401,
        body: { message: 'Your current password is not right.' },
      }),
    });
    renderAt(<AccountPage />);
    await screen.findByText('owner@example.com');
    await userEvent.type(screen.getByLabelText('Current password'), 'wrong-password-1');
    await userEvent.type(screen.getByLabelText(/New password/), 'a-much-longer-passphrase');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('Your current password is not right.')).toBeInTheDocument();
  });
});

describe('collections page', () => {
  const cats = [
    { id: 1, slug: 'birthday', name: 'Birthday', blurb: 'Candles.', sortOrder: 1, cakeCount: 3 },
    { id: 2, slug: 'wedding', name: 'Wedding', blurb: 'Vows.', sortOrder: 2, cakeCount: 0 },
  ];

  it('lists collections in order, disables impossible moves, and renames one', async () => {
    const spy = mockApi({
      ...SESSION,
      '/api/admin/categories': () => ({ body: cats }),
      'PATCH /api/admin/categories/2': () => ({ body: { ...cats[1], name: 'Weddings' } }),
    });
    renderAt(<CollectionsPage />);
    expect(await screen.findByDisplayValue('Birthday')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move Birthday up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Wedding down' })).toBeDisabled();
    expect(screen.getByText(/3 cakes/)).toBeInTheDocument();

    const name = screen.getByDisplayValue('Wedding');
    await userEvent.clear(name);
    await userEvent.type(name, 'Weddings');
    await userEvent.click(screen.getAllByRole('button', { name: 'Save' })[1]!);
    await waitFor(() => {
      const patch = spy.mock.calls.find(
        ([url, init]) => url === '/api/admin/categories/2' && init?.method === 'PATCH',
      );
      expect(JSON.parse(patch![1]!.body as string)).toMatchObject({ name: 'Weddings' });
    });
  });

  it('shows why a collection cannot be deleted while it has cakes', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    mockApi({
      ...SESSION,
      '/api/admin/categories': () => ({ body: cats }),
      'DELETE /api/admin/categories/1': () => ({
        status: 409,
        body: { message: 'This collection still has cakes in it. Move or delete them first.' },
      }),
    });
    renderAt(<CollectionsPage />);
    await screen.findByDisplayValue('Birthday');
    await userEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]!);
    expect(await screen.findByText(/still has cakes/)).toBeInTheDocument();
  });
});
