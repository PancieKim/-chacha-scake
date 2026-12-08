import { todayInNairobi } from '@chachas/shared';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi, renderAt } from '../test/utils';
import { CreatePage } from './CreatePage';

afterEach(() => vi.unstubAllGlobals());

describe('CreatePage', () => {
  it('shows friendly errors instead of sending an empty request', async () => {
    const spy = mockApi();
    renderAt(<CreatePage />, '/create');
    await screen.findByRole('option', { name: 'Vanilla' });

    await userEvent.click(screen.getByRole('button', { name: 'Send my request' }));

    expect(await screen.findByText('Choose an occasion.')).toBeInTheDocument();
    expect(screen.getByText('Add a phone number so we can reply.')).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalledWith('/api/quotes', expect.anything());
  });

  it('prefills the occasion and flavour from the cake the customer was viewing', async () => {
    mockApi();
    renderAt(<CreatePage />, '/create?cake=pink-cake&flavour=chocolate');
    expect(await screen.findByText('Inspired by “Pink Cake”.')).toBeInTheDocument();
    expect(screen.getByLabelText('Occasion')).toHaveValue('Birthday');
    expect(screen.getByLabelText('Flavour')).toHaveValue('chocolate');
  });

  it('submits the form and shows the reference number', async () => {
    const spy = mockApi({
      'POST /api/quotes': () => ({ status: 201, body: { reference: 'CQ-1042' } }),
    });
    renderAt(<CreatePage />, '/create');
    await screen.findByRole('option', { name: 'Vanilla' });

    await userEvent.selectOptions(screen.getByLabelText('Occasion'), 'Graduation');
    await userEvent.click(screen.getByRole('button', { name: '2' }));
    await userEvent.type(screen.getByLabelText('Phone number'), '0712 345 678');
    await userEvent.type(screen.getByLabelText('Date needed'), futureDate());
    await userEvent.click(screen.getByRole('button', { name: 'Send my request' }));

    expect(await screen.findByText('CQ-1042')).toBeInTheDocument();
    const call = spy.mock.calls.find(([url]) => url === '/api/quotes')!;
    const body = call[1]!.body as FormData;
    expect(body.get('occasion')).toBe('Graduation');
    expect(body.get('tiers')).toBe('2');
    expect(body.get('flavour')).toBe('vanilla');
    expect(body.get('website')).toBe(''); // honeypot stays empty for real people
  });

  it('shows server-side field errors next to the field', async () => {
    mockApi({
      'POST /api/quotes': () => ({
        status: 422,
        body: {
          message: 'Please check',
          errors: { phone: 'Enter a valid phone number, like 0712 345 678.' },
        },
      }),
    });
    renderAt(<CreatePage />, '/create');
    await screen.findByRole('option', { name: 'Vanilla' });
    await userEvent.selectOptions(screen.getByLabelText('Occasion'), 'Birthday');
    await userEvent.type(screen.getByLabelText('Phone number'), '0712345678');
    await userEvent.type(screen.getByLabelText('Date needed'), futureDate());
    await userEvent.click(screen.getByRole('button', { name: 'Send my request' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Phone number')).toHaveAttribute('aria-invalid', 'true'),
    );
  });
});

function futureDate() {
  const d = new Date(`${todayInNairobi()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 10);
  return d.toISOString().slice(0, 10);
}
