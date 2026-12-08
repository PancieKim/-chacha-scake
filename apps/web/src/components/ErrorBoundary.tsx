import { SITE, whatsappLink } from '@chachas/shared';
import { Component, type ErrorInfo, type ReactNode } from 'react';

/** If a screen ever crashes, show a calm message with a way to reach us instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected error:', error, info.componentStack);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="wrap notfound" role="alert">
        <span className="eye">Something went wrong</span>
        <h1 className="vt">Sorry, that did not work.</h1>
        <p>Please reload the page. If it keeps happening, message us and we will sort it out.</p>
        <p>
          <button className="btn" onClick={() => window.location.reload()}>
            Reload the page
          </button>{' '}
          <a
            className="btn o"
            href={whatsappLink(`Hello ${SITE.name}, the website is not working for me.`)}
            target="_blank"
            rel="noopener"
          >
            Message us on WhatsApp
          </a>
        </p>
      </main>
    );
  }
}
