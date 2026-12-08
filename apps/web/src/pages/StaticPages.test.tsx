import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { mockApi, renderAt } from '../test/utils';
import { HomePage } from './HomePage';
import { PrivacyPage } from './PrivacyPage';

afterEach(() => vi.unstubAllGlobals());

describe('privacy notice', () => {
  it('says what is collected and how to get it deleted', () => {
    renderAt(<PrivacyPage />, '/privacy');
    expect(
      screen.getByRole('heading', { name: /look after your information/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Cake requests\./)).toBeInTheDocument();
    expect(screen.getByText(/never shown on the website/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /kimutaipancy@gmail.com/ })).toHaveAttribute(
      'href',
      expect.stringContaining('mailto:'),
    );
  });
});

describe('home enquiries', () => {
  it('uses working WhatsApp links with the message already written, and no placeholder copy', async () => {
    mockApi();
    renderAt(<HomePage />);
    await screen.findByRole('heading', { name: 'Birthday' });
    const links = screen.getAllByRole('link', {
      name: /Enquire on WhatsApp|Ask about express|Ask about training/,
    });
    expect(links).toHaveLength(6);
    for (const a of links) {
      const href = a.getAttribute('href')!;
      expect(href).toMatch(/^https:\/\/wa\.me\/254714662284\?text=/);
      expect(decodeURIComponent(href)).toContain("I'd like to ask about");
    }
    expect(screen.queryByText(/photos coming soon/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/will be shared by/i)).not.toBeInTheDocument();
  });

  it('shows the privacy reassurance under the newsletter form', async () => {
    mockApi();
    renderAt(<HomePage />);
    expect(await screen.findByText(/only email you about cakes and offers/i)).toBeInTheDocument();
  });
});

describe('error boundary', () => {
  it('shows a friendly page with a way to reach the business instead of a blank screen', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const Boom = () => {
      throw new Error('boom');
    };
    renderAt(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Sorry, that did not work.');
    expect(screen.getByRole('link', { name: /Message us on WhatsApp/ })).toHaveAttribute(
      'href',
      expect.stringContaining('wa.me'),
    );
    expect(screen.getByRole('button', { name: 'Reload the page' })).toBeInTheDocument();
    spy.mockRestore();
    void userEvent;
  });
});
