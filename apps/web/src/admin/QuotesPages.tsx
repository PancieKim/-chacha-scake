import {
  QUOTE_STATUSES,
  QUOTE_STATUS_LABELS,
  SITE,
  toWhatsappNumber,
  whatsappLink,
  type QuoteStatus,
} from '@chachas/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { api } from '../lib/api';

const dateFmt = new Intl.DateTimeFormat('en-KE', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: SITE.timeZone,
});
const dayFmt = (d: string) =>
  new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(new Date(`${d}T00:00:00`));

export function QuotesPage() {
  const [params] = useSearchParams();
  const status = QUOTE_STATUSES.find((s) => s === params.get('status'));
  const { data, isPending, isError } = useQuery({
    queryKey: ['admin', 'quotes', status],
    queryFn: () => api.admin.quotes(status),
    refetchInterval: 60_000,
  });

  return (
    <>
      <h1>Cake requests</h1>
      <div className="tabs">
        <Link className="tab" aria-current={!status} to="/admin">
          All
        </Link>
        {QUOTE_STATUSES.map((s) => (
          <Link key={s} className="tab" aria-current={status === s} to={`/admin?status=${s}`}>
            {QUOTE_STATUS_LABELS[s]} ({data?.counts[s] ?? 0})
          </Link>
        ))}
      </div>
      {isPending && <p>Loading…</p>}
      {isError && <p role="alert">Could not load requests.</p>}
      {data && data.items.length === 0 && (
        <p>No requests here yet. They appear as soon as a customer sends one.</p>
      )}
      <div className="list">
        {data?.items.map((q) => (
          <Link key={q.id} className="row" to={`/admin/quotes/${q.id}`}>
            <span>
              <strong>{q.reference}</strong> · {q.name || q.phone} · {q.occasion}
            </span>
            <span className={`badge ${q.status}`}>{QUOTE_STATUS_LABELS[q.status]}</span>
            <small>
              Needed {dayFmt(q.neededOn)} · {q.tiers} tier{q.tiers > 1 ? 's' : ''}, {q.flavour} ·{' '}
              {q.images.length} picture{q.images.length === 1 ? '' : 's'}
            </small>
            <small>{dateFmt.format(new Date(q.createdAt))}</small>
          </Link>
        ))}
      </div>
    </>
  );
}

export function QuoteDetailPage() {
  const id = Number(useParams().id);
  const qc = useQueryClient();
  const {
    data: q,
    isPending,
    isError,
  } = useQuery({ queryKey: ['admin', 'quote', id], queryFn: () => api.admin.quote(id) });
  const [notes, setNotes] = useState('');
  useEffect(() => {
    if (q) setNotes(q.adminNotes);
  }, [q]);

  const save = useMutation({
    mutationFn: (patch: { status?: QuoteStatus; adminNotes?: string }) =>
      api.admin.updateQuote(id, patch),
    onSuccess: (updated) => {
      qc.setQueryData(['admin', 'quote', id], updated);
      qc.invalidateQueries({ queryKey: ['admin', 'quotes'] });
      qc.invalidateQueries({ queryKey: ['admin', 'summary'] });
    },
  });
  const navigate = useNavigate();
  const remove = useMutation({
    mutationFn: () => api.admin.deleteQuote(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'quotes'] });
      qc.invalidateQueries({ queryKey: ['admin', 'summary'] });
      navigate('/admin');
    },
  });

  if (isPending) return <p>Loading…</p>;
  if (isError || !q)
    return (
      <p role="alert">
        Request not found. <Link to="/admin">Back to requests</Link>
      </p>
    );

  const reply = whatsappLink(
    `Hello${q.name ? ' ' + q.name : ''}, this is ${SITE.name} about your cake request ${q.reference}.`,
    toWhatsappNumber(q.phone),
  );

  return (
    <>
      <p>
        <Link to="/admin">‹ All requests</Link>
      </p>
      <h1>
        {q.reference} <span className={`badge ${q.status}`}>{QUOTE_STATUS_LABELS[q.status]}</span>
      </h1>
      <div className="panel">
        <dl>
          <dt>Customer</dt>
          <dd>
            {q.name || 'No name given'} · <a href={`tel:${q.phone}`}>{q.phone}</a>
          </dd>
          <dt>Occasion</dt>
          <dd>{q.occasion}</dd>
          <dt>Needed on</dt>
          <dd>{dayFmt(q.neededOn)}</dd>
          <dt>Design</dt>
          <dd>
            {q.tiers} tier{q.tiers > 1 ? 's' : ''}, {q.flavour}, {q.colour}
          </dd>
          <dt>Inscription</dt>
          <dd>{q.inscription || 'None'}</dd>
          {q.cake && (
            <>
              <dt>Inspired by</dt>
              <dd>
                <Link to={`/cakes/${q.cake.slug}`} target="_blank">
                  {q.cake.title}
                </Link>
              </dd>
            </>
          )}
          <dt>Received</dt>
          <dd>{dateFmt.format(new Date(q.createdAt))}</dd>
        </dl>
        <p className="actions" style={{ marginTop: 16 }}>
          <a className="btn r" href={reply} target="_blank" rel="noopener">
            Reply on WhatsApp
          </a>
          <a className="btn o" href={`tel:${q.phone}`}>
            Call
          </a>
        </p>
      </div>
      {q.images.length > 0 && (
        <div className="panel">
          <h3>Pictures from the customer</h3>
          <div className="pics">
            {q.images.map((i) => (
              <a key={i.id} href={i.url} target="_blank" rel="noopener">
                <img src={i.url} alt={`Reference ${i.id}`} width={140} height={140} />
              </a>
            ))}
          </div>
        </div>
      )}
      <div className="panel">
        <label>
          Status
          <select
            value={q.status}
            onChange={(e) => save.mutate({ status: e.target.value as QuoteStatus })}
          >
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {QUOTE_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label style={{ marginTop: 12 }}>
          Private notes (the customer never sees these)
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Quoted KES 5,500 for 2 tiers, deposit expected Friday"
          />
        </label>
        <p className="actions" style={{ marginTop: 12 }}>
          <button
            className="btn s"
            disabled={save.isPending || notes === q.adminNotes}
            onClick={() => save.mutate({ adminNotes: notes })}
          >
            Save notes
          </button>
          {save.isError && (
            <span className="err" role="alert">
              Could not save. Try again.
            </span>
          )}
          {save.isSuccess && notes === q.adminNotes && <span className="msg">Saved.</span>}
        </p>
      </div>
      <p>
        <button
          className="btn s o"
          disabled={remove.isPending}
          onClick={() =>
            confirm(
              `Delete request ${q.reference} and its pictures for good? This cannot be undone.`,
            ) && remove.mutate()
          }
        >
          Delete this request
        </button>
        <small style={{ marginLeft: 10 }}>
          Use this when a customer asks for their information to be erased.
        </small>
      </p>
    </>
  );
}
