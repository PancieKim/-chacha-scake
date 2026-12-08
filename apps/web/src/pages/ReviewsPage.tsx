import { OCCASIONS, reviewSchema, SITE } from '@chachas/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { useState, type FormEvent } from 'react';
import { ReviewCard } from '../components/ReviewCard';
import { Stars } from '../components/Stars';
import { api, ApiError } from '../lib/api';
import { useReviews } from '../lib/queries';
import { useSeo } from '../lib/seo';
import { LoadError } from './HomePage';

export function ReviewsPage() {
  useSeo(
    `Reviews and testimonials | ${SITE.name}`,
    `Read what customers say about cakes from ${SITE.name}, or share your own experience.`,
  );
  const { data, isLoading, isError, refetch } = useReviews();

  return (
    <main>
      <section>
        <div className="wrap">
          <div className="head">
            <span className="eye">Reviews</span>
            <h1 className="vt">
              What customers <em>say.</em>
            </h1>
          </div>
          {isError ? (
            <LoadError onRetry={refetch} />
          ) : isLoading ? (
            <div className="skel" style={{ height: 200 }} />
          ) : data && data.count > 0 ? (
            <>
              <p className="rsum">
                <b>{data.average?.toFixed(1)}</b>
                <Stars rating={data.average ?? 0} />
                <span>
                  from {data.count} review{data.count === 1 ? '' : 's'}
                </span>
              </p>
              <div className="rv">
                {data.items.map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </div>
            </>
          ) : (
            <div className="empty">
              <h3>Kind words will live here.</h3>
              <p>
                No reviews have been published yet. Had a cake from us? Be the first to share your
                experience below.
              </p>
            </div>
          )}
        </div>
      </section>

      <section id="write" style={{ background: 'var(--blush2)' }}>
        <div className="wrap">
          <div className="head">
            <span className="eye">Your turn</span>
            <h2>
              Share your <em>experience.</em>
            </h2>
            <p>Reviews are checked by {SITE.name} before they appear.</p>
          </div>
          <ReviewForm />
        </div>
      </section>
    </main>
  );
}

function ReviewForm() {
  const qc = useQueryClient();
  const [v, setV] = useState({ name: '', rating: 0, message: '', occasion: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');
    const parsed = reviewSchema.safeParse({ ...v, occasion: v.occasion || undefined });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const i of parsed.error.issues) next[i.path.join('.')] ??= i.message;
      return setErrors(next);
    }
    setErrors({});
    setBusy(true);
    try {
      await api.submitReview({
        ...parsed.data,
        website: String(new FormData(e.currentTarget).get('website') ?? ''),
      });
      setSent(true);
      qc.invalidateQueries({ queryKey: ['reviews'] });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.errors);
        setFormError(
          Object.keys(err.errors).length ? 'Please check the highlighted fields.' : err.message,
        );
      } else setFormError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="done rform" role="status">
        <h3>Thank you!</h3>
        <p>
          Your review is on its way to {SITE.name}. It will appear here once it has been approved.
        </p>
      </div>
    );
  }

  const bad = (k: string) => ({ 'aria-invalid': errors[k] ? (true as const) : undefined });
  const msg = (k: string) => errors[k] && <p className="err">{errors[k]}</p>;

  return (
    <form className="rform" onSubmit={submit} noValidate>
      <fieldset className="star-in">
        <legend>Your rating</legend>
        <div className="row">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= v.rating ? 'on' : ''}>
              <input
                type="radio"
                name="rating"
                value={n}
                className="vh"
                checked={v.rating === n}
                onChange={() => setV({ ...v, rating: n })}
              />
              <span aria-hidden="true">★</span>
              <span className="vh">
                {n} star{n > 1 ? 's' : ''}
              </span>
            </label>
          ))}
        </div>
        {msg('rating')}
      </fieldset>

      <div className="fld">
        <label>
          Your name
          <input
            autoComplete="name"
            maxLength={60}
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
            {...bad('name')}
          />
        </label>
        {msg('name')}
      </div>
      <label>
        What was the occasion? (optional)
        <select value={v.occasion} onChange={(e) => setV({ ...v, occasion: e.target.value })}>
          <option value="">Choose…</option>
          {OCCASIONS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <div className="fld">
        <label>
          Your review
          <textarea
            rows={5}
            maxLength={800}
            value={v.message}
            onChange={(e) => setV({ ...v, message: e.target.value })}
            {...bad('message')}
          />
          <small>{v.message.length}/800</small>
        </label>
        {msg('message')}
      </div>
      <div className="hp" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="consent">
        Your name and review are shown on this website once approved. See our{' '}
        <Link to="/privacy">privacy notice</Link>.
      </p>
      <button className="btn r" type="submit" disabled={busy}>
        {busy ? 'Sending…' : 'Send my review'}
      </button>
      <p className="msg" role="status">
        {formError}
      </p>
    </form>
  );
}
