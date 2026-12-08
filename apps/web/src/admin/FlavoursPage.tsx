import { type AdminFlavourDto } from '@chachas/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, refreshPublicData } from '../lib/api';

export function FlavoursPage() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({
    queryKey: ['admin', 'flavours'],
    queryFn: api.admin.flavours,
  });
  const refresh = async () => {
    await refreshPublicData();
    qc.invalidateQueries({ queryKey: ['admin', 'flavours'] });
    qc.invalidateQueries({ queryKey: ['catalogue'] });
  };
  return (
    <>
      <h1>Flavours &amp; prices</h1>
      <p>
        Prices are “from” prices per 1 kg and show on the website straight away. Hide a flavour
        instead of deleting it.
      </p>
      {isPending && <p>Loading…</p>}
      <div className="panel" style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Flavour</th>
              <th>Tagline</th>
              <th>KES / kg</th>
              <th>Shown</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data?.map((f) => (
              <Row key={f.id} flavour={f} onSaved={refresh} />
            ))}
          </tbody>
        </table>
      </div>
      <NewFlavour onSaved={refresh} />
    </>
  );
}

function Row({ flavour, onSaved }: { flavour: AdminFlavourDto; onSaved: () => void }) {
  const [draft, setDraft] = useState(flavour);
  const dirty = JSON.stringify(draft) !== JSON.stringify(flavour);
  const save = useMutation({
    mutationFn: () =>
      api.admin.saveFlavour(flavour.id, {
        name: draft.name,
        tagline: draft.tagline,
        pricePerKg: draft.pricePerKg,
        active: draft.active,
      }),
    onSuccess: onSaved,
  });
  return (
    <tr>
      <td>
        <input
          aria-label="Name"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </td>
      <td>
        <input
          aria-label="Tagline"
          value={draft.tagline}
          onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
        />
      </td>
      <td>
        <input
          aria-label="Price per kg in KES"
          type="number"
          min={0}
          step={50}
          style={{ width: 110 }}
          value={draft.pricePerKg}
          onChange={(e) => setDraft({ ...draft, pricePerKg: Number(e.target.value) })}
        />
      </td>
      <td>
        <input
          aria-label="Shown on the website"
          type="checkbox"
          checked={draft.active}
          onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
        />
      </td>
      <td>
        <button className="btn s" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
          {save.isError ? 'Retry' : 'Save'}
        </button>
      </td>
    </tr>
  );
}

function NewFlavour({ onSaved }: { onSaved: () => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState(2500);
  const add = useMutation({
    mutationFn: () =>
      api.admin.saveFlavour(null, { name, pricePerKg: price, tagline: '', active: true }),
    onSuccess: () => {
      setName('');
      onSaved();
    },
  });
  return (
    <form
      className="panel actions"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <input
        aria-label="New flavour name"
        placeholder="New flavour, e.g. Lemon drizzle"
        value={name}
        onChange={(e) => setName(e.target.value)}
        style={{ maxWidth: 280 }}
      />
      <input
        aria-label="Price per kg"
        type="number"
        min={0}
        step={50}
        value={price}
        onChange={(e) => setPrice(Number(e.target.value))}
        style={{ width: 120 }}
      />
      <button className="btn s" disabled={name.trim().length < 2 || add.isPending}>
        Add flavour
      </button>
    </form>
  );
}
