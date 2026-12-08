import { CAKE_STATUSES, type AdminCakeDto } from '@chachas/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, ApiError, refreshPublicData } from '../lib/api';

export function CakesPage() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ['admin', 'cakes'], queryFn: api.admin.cakes });
  const remove = useMutation({
    mutationFn: api.admin.deleteCake,
    onSuccess: async () => {
      await refreshPublicData();
      qc.invalidateQueries({ queryKey: ['admin', 'cakes'] });
      qc.invalidateQueries({ queryKey: ['catalogue'] });
    },
  });

  return (
    <>
      <div className="actions" style={{ justifyContent: 'space-between' }}>
        <h1>Cakes</h1>
        <Link className="btn r" to="/admin/cakes/new">
          Add a cake
        </Link>
      </div>
      {isPending && <p>Loading…</p>}
      <div className="grid">
        {data?.map((c) => (
          <div className="cake" key={c.id}>
            <img src={c.image.thumbSrc} alt={c.image.alt} loading="lazy" />
            <div>
              <strong>{c.title}</strong>
              <small>{c.categoryName}</small>
              <span>
                <span className={`badge ${c.status}`}>
                  {c.status === 'published' ? 'Published' : 'Draft'}
                </span>
              </span>
              <span className="actions">
                <Link className="btn s o" to={`/admin/cakes/${c.id}`}>
                  Edit
                </Link>
                <button
                  className="btn s o"
                  onClick={() =>
                    confirm(`Delete “${c.title}”? This cannot be undone.`) && remove.mutate(c.id)
                  }
                >
                  Delete
                </button>
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

interface Form {
  title: string;
  description: string;
  imageAlt: string;
  categorySlug: string;
  status: string;
  quoteOnly: boolean;
  useAsCover: boolean;
  objectPosition: string;
}
const BLANK: Form = {
  title: '',
  description: '',
  imageAlt: '',
  categorySlug: '',
  status: 'draft',
  quoteOnly: false,
  useAsCover: false,
  objectPosition: '50% 40%',
};

export function CakeEditPage() {
  const { id: idParam } = useParams();
  const id = idParam ? Number(idParam) : null;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const cakes = useQuery({ queryKey: ['admin', 'cakes'], queryFn: api.admin.cakes });
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: api.admin.categories });
  const existing: AdminCakeDto | undefined = cakes.data?.find((c) => c.id === id);

  const [form, setForm] = useState<Form>(BLANK);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (existing)
      setForm({
        title: existing.title,
        description: existing.description,
        imageAlt: existing.image.alt,
        categorySlug: existing.categorySlug,
        status: existing.status,
        quoteOnly: existing.quoteOnly,
        useAsCover: existing.isCover,
        objectPosition: existing.image.objectPosition,
      });
  }, [existing]);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const save = useMutation({
    mutationFn: (body: FormData) => api.admin.saveCake(id, body),
    onSuccess: async () => {
      await refreshPublicData();
      qc.invalidateQueries({ queryKey: ['admin', 'cakes'] });
      qc.invalidateQueries({ queryKey: ['catalogue'] });
      navigate('/admin/cakes');
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrors(err.errors);
        setMessage(err.message);
      } else setMessage('Could not save.');
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setMessage('');
    const body = new FormData();
    for (const [k, v] of Object.entries(form)) body.append(k, String(v));
    if (file) body.append('image', file);
    save.mutate(body);
  }

  const err = (k: string) => errors[k] && <p className="err">{errors[k]}</p>;
  const shown = preview ?? existing?.image.thumbSrc;

  return (
    <>
      <p>
        <Link to="/admin/cakes">‹ All cakes</Link>
      </p>
      <h1>{id ? 'Edit cake' : 'Add a cake'}</h1>
      <form className="panel" onSubmit={submit} style={{ maxWidth: 640 }}>
        <label>
          Photo{!id && ' (required)'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          {err('image')}
        </label>
        {shown && <img src={shown} alt="Preview" style={{ maxWidth: 200, borderRadius: 12 }} />}
        <label>
          Title
          <input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={80} />
          {err('title')}
        </label>
        <label>
          Description
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            maxLength={400}
          />
          {err('description')}
        </label>
        <label>
          Photo description for screen readers and Google Images
          <input
            value={form.imageAlt}
            onChange={(e) => set('imageAlt', e.target.value)}
            maxLength={200}
            placeholder="e.g. Two-tier white cake with gold leaf and pink roses"
          />
          {err('imageAlt')}
        </label>
        <label>
          Collection
          <select value={form.categorySlug} onChange={(e) => set('categorySlug', e.target.value)}>
            <option value="">Choose…</option>
            {categories.data?.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          {err('categorySlug')}
        </label>
        <label>
          Status
          <select value={form.status} onChange={(e) => set('status', e.target.value)}>
            {CAKE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'published' ? 'Published (visible to everyone)' : 'Draft (hidden)'}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={form.quoteOnly}
            onChange={(e) => set('quoteOnly', e.target.checked)}
          />
          Priced individually (no “from” price)
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={form.useAsCover}
            onChange={(e) => set('useAsCover', e.target.checked)}
          />
          Use as the collection’s cover photo
        </label>
        <label>
          Photo focus (which part stays visible when cropped)
          <input
            value={form.objectPosition}
            onChange={(e) => set('objectPosition', e.target.value)}
            placeholder="50% 40%"
          />
          {err('objectPosition')}
        </label>
        <p className="actions">
          <button className="btn r" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save cake'}
          </button>
          <span className="err" role="alert">
            {message}
          </span>
        </p>
      </form>
    </>
  );
}
