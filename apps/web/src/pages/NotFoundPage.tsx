import { Link } from 'react-router';
import { useSeo } from '../lib/seo';

export function NotFoundPage() {
  useSeo("Page not found | @chacha'scakes");
  return (
    <main className="wrap notfound">
      <span className="eye">Error 404</span>
      <h1 className="vt">That page is not on the menu.</h1>
      <p>The link may be old, or the cake may have sold out of the catalogue.</p>
      <Link className="btn" to="/">
        Back to the cakes
      </Link>
    </main>
  );
}
