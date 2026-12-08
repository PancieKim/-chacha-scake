import type { AdminCategoryDto } from '@chachas/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, ApiError, refreshPublicData } from '../lib/api';

export function CollectionsPage() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: api.admin.categories,
  });
  const refresh = async () => {
    await refreshPublicData();
    qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
    qc.invalidateQueries({ queryKey: ['catalogue'] });
  };
  const move = useMutation({
    mutationFn: ({ id, direction }: { id: number; direction: 'up' | 'down' }) =>
      api.admin.moveCategory(id, direction),
    onSuccess: refresh,
  });

  return (
    <>
      <h1>Collections</h1>
      <p>
        Collections group your cakes on the website (Birthday, Wedding…). The order here is the
        order customers see. A collection with no cakes shows “Coming soon” and stays out of Google
        until it has one.
      </p>
      {isPending && <p>Loading…</p>}
      <div className="list">
        {data?.map((c, i) => (
          <CollectionRow
            key={c.id}
            collection={c}
            canMoveUp={i > 0}
            canMoveDown={i < data.length - 1}
            onMove={(direction) => move.mutate({ id: c.id, direction })}
            onChanged={refresh}
          />
        ))}
      </div>
      <NewCollection onSaved={refresh} />
    </>
  );
}

function CollectionRow({
  collection,
  canMoveUp,
  canMoveDown,
  onMove,
  onChanged,
}: {
  collection: AdminCategoryDto;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (d: 'up' | 'down') => void;
  onChanged: () => void;
}) {
  const [name, setName] = useState(collection.name);
  const [blurb, setBlurb] = useState(collection.blurb);
  const [error, setError] = useState('');
  const dirty = name !== collection.name || blurb !== collection.blurb;

  const save = useMutation({
    mutationFn: () => api.admin.updateCategory(collection.id, { name, blurb }),
    onSuccess: () => {
      setError('');
      onChanged();
    },
    onError: (e) =>
      setError(
        e instanceof ApiError ? (Object.values(e.errors)[0] ?? e.message) : 'Could not save.',
      ),
  });
  const remove = useMutation({
    mutationFn: () => api.admin.deleteCategory(collection.id),
    onSuccess: onChanged,
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not delete.'),
  });

  return (
    <div className="panel">
      <div className="actions">
        <label style={{ flex: '1 1 220px' }}>
          Name
          <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <label style={{ flex: '2 1 320px' }}>
          Short description
          <input value={blurb} maxLength={200} onChange={(e) => setBlurb(e.target.value)} />
        </label>
      </div>
      <p className="actions" style={{ marginTop: 12 }}>
        <small>
          {collection.cakeCount} cake{collection.cakeCount === 1 ? '' : 's'} · address /collections/
          {collection.slug}
        </small>
        <button
          className="btn s o"
          aria-label={`Move ${collection.name} up`}
          disabled={!canMoveUp}
          onClick={() => onMove('up')}
        >
          ↑
        </button>
        <button
          className="btn s o"
          aria-label={`Move ${collection.name} down`}
          disabled={!canMoveDown}
          onClick={() => onMove('down')}
        >
          ↓
        </button>
        <button className="btn s" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
          Save
        </button>
        <button
          className="btn s o"
          onClick={() => confirm(`Delete the “${collection.name}” collection?`) && remove.mutate()}
        >
          Delete
        </button>
        {error && (
          <span className="err" role="alert">
            {error}
          </span>
        )}
      </p>
    </div>
  );
}

function NewCollection({ onSaved }: { onSaved: () => void }) {
  const [name, setName] = useState('');
  const [blurb, setBlurb] = useState('');
  const [error, setError] = useState('');
  const add = useMutation({
    mutationFn: () => api.admin.createCategory({ name, blurb }),
    onSuccess: () => {
      setName('');
      setBlurb('');
      setError('');
      onSaved();
    },
    onError: (e) =>
      setError(
        e instanceof ApiError ? (Object.values(e.errors)[0] ?? e.message) : 'Could not add.',
      ),
  });
  return (
    <form
      className="panel"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <h3>Add a collection</h3>
      <div className="actions">
        <label style={{ flex: '1 1 220px' }}>
          Name
          <input
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Cupcakes"
          />
        </label>
        <label style={{ flex: '2 1 320px' }}>
          Short description
          <input value={blurb} maxLength={200} onChange={(e) => setBlurb(e.target.value)} />
        </label>
      </div>
      <p className="actions" style={{ marginTop: 12 }}>
        <button className="btn s r" disabled={name.trim().length < 2 || add.isPending}>
          Add collection
        </button>
        {error && (
          <span className="err" role="alert">
            {error}
          </span>
        )}
      </p>
    </form>
  );
}
