import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function SubscribersPage() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({
    queryKey: ['admin', 'subscribers'],
    queryFn: api.admin.subscribers,
  });
  const remove = useMutation({
    mutationFn: api.admin.deleteSubscriber,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'subscribers'] });
      qc.invalidateQueries({ queryKey: ['admin', 'summary'] });
    },
  });
  return (
    <>
      <div className="actions" style={{ justifyContent: 'space-between' }}>
        <h1>Subscribers</h1>
        <a className="btn s o" href="/api/admin/subscribers/export.csv" download>
          Download CSV
        </a>
      </div>
      <p>Remove an address when someone asks to be taken off the list.</p>
      {isPending && <p>Loading…</p>}
      {data?.length === 0 && <p>No subscribers yet.</p>}
      <div className="list">
        {data?.map((s) => (
          <div className="row" key={s.id}>
            <span>{s.email}</span>
            <span className="actions">
              <small>{new Date(s.createdAt).toLocaleDateString('en-KE')}</small>
              <button
                className="btn s o"
                onClick={() => confirm(`Remove ${s.email}?`) && remove.mutate(s.id)}
              >
                Remove
              </button>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
