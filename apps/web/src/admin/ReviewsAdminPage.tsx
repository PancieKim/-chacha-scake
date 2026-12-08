import { REVIEW_STATUSES, REVIEW_STATUS_LABELS, type ReviewStatus } from '@chachas/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { Stars } from '../components/Stars';
import { api, refreshPublicData } from '../lib/api';

export function ReviewsAdminPage() {
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const status = REVIEW_STATUSES.find((s) => s === params.get('status'));
  const { data, isPending } = useQuery({
    queryKey: ['admin', 'reviews', status],
    queryFn: () => api.admin.reviews(status),
  });

  const refresh = async () => {
    await refreshPublicData();
    qc.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    qc.invalidateQueries({ queryKey: ['reviews'] });
    qc.invalidateQueries({ queryKey: ['admin', 'summary'] });
  };
  const update = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: number;
      patch: { status?: ReviewStatus; featured?: boolean };
    }) => api.admin.updateReview(id, patch),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: api.admin.deleteReview, onSuccess: refresh });

  return (
    <>
      <h1>Reviews</h1>
      <p>New reviews wait here. Nothing appears on the website until you publish it.</p>
      <div className="tabs">
        <Link className="tab" aria-current={!status} to="/admin/reviews">
          All
        </Link>
        {REVIEW_STATUSES.map((s) => (
          <Link
            key={s}
            className="tab"
            aria-current={status === s}
            to={`/admin/reviews?status=${s}`}
          >
            {REVIEW_STATUS_LABELS[s]}
            {s === 'pending' && data ? ` (${data.pending})` : ''}
          </Link>
        ))}
      </div>
      {isPending && <p>Loading…</p>}
      {data?.items.length === 0 && <p>Nothing here yet.</p>}
      <div className="list">
        {data?.items.map((r) => (
          <div className="panel" key={r.id}>
            <p className="actions">
              <Stars rating={r.rating} />
              <strong>{r.name}</strong>
              {r.occasion && <small>{r.occasion}</small>}
              <span
                className={`badge ${r.status === 'approved' ? 'published' : r.status === 'rejected' ? 'closed' : ''}`}
              >
                {REVIEW_STATUS_LABELS[r.status]}
              </span>
              {r.featured && <span className="badge quoted">Featured</span>}
            </p>
            {/* Rendered as text by React, so customer-written content can never inject markup. */}
            <p>{r.message}</p>
            <p className="actions">
              {r.status !== 'approved' && (
                <button
                  className="btn s r"
                  onClick={() => update.mutate({ id: r.id, patch: { status: 'approved' } })}
                >
                  Publish
                </button>
              )}
              {r.status !== 'rejected' && (
                <button
                  className="btn s o"
                  onClick={() => update.mutate({ id: r.id, patch: { status: 'rejected' } })}
                >
                  Hide
                </button>
              )}
              {r.status === 'approved' && (
                <button
                  className="btn s o"
                  onClick={() => update.mutate({ id: r.id, patch: { featured: !r.featured } })}
                >
                  {r.featured ? 'Remove from featured' : 'Feature on top'}
                </button>
              )}
              <button
                className="btn s o"
                onClick={() => confirm('Delete this review for good?') && remove.mutate(r.id)}
              >
                Delete
              </button>
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
