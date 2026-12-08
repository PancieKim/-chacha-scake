import type { ReviewDto } from '@chachas/shared';
import { Stars } from './Stars';

const dateFmt = new Intl.DateTimeFormat('en-KE', { month: 'long', year: 'numeric' });

export function ReviewCard({ review }: { review: ReviewDto }) {
  return (
    <figure className={`rc${review.featured ? ' feat' : ''}`}>
      <Stars rating={review.rating} />
      <blockquote>“{review.message}”</blockquote>
      <figcaption>
        <b>{review.name}</b>
        {review.occasion ? ` · ${review.occasion}` : ''} ·{' '}
        {dateFmt.format(new Date(review.createdAt))}
      </figcaption>
    </figure>
  );
}
