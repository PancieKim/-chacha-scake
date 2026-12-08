import { Link } from 'react-router';
import { useReviews } from '../lib/queries';
import { ReviewCard } from './ReviewCard';
import { Stars } from './Stars';

/** Home-page testimonials: real, approved reviews only. With none yet, it invites the first one. */
export function Testimonials() {
  const { data } = useReviews();
  const top = data?.items.slice(0, 3) ?? [];

  return (
    <section id="testimonials" style={{ background: 'var(--blush2)' }}>
      <div className="wrap">
        <div className="head">
          <span className="eye">Testimonials</span>
          <h2>
            Kind words from <em>happy customers.</em>
          </h2>
        </div>
        {data && data.count > 0 ? (
          <>
            <p className="rsum">
              <b>{data.average?.toFixed(1)}</b>
              <Stars rating={data.average ?? 0} />
              <span>
                from {data.count} review{data.count === 1 ? '' : 's'}
              </span>
            </p>
            <div className="rv">
              {top.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
            <p className="more">
              <Link to="/reviews">Read all reviews</Link> ·{' '}
              <Link to="/reviews#write">Share your own</Link>
            </p>
          </>
        ) : (
          <div className="empty">
            <h3>Kind words will live here.</h3>
            <p>Real reviews appear once customers have shared them. Had a cake from us?</p>
            <Link className="btn s" to="/reviews#write">
              Be the first to review
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
