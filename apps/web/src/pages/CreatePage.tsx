import {
  ACCEPTED_IMAGE_TYPES,
  COLOURS,
  createQuoteRequestSchema,
  MAX_IMAGE_BYTES,
  MAX_QUOTE_IMAGES,
  OCCASIONS,
  OCCASION_BY_COLLECTION,
  SITE,
  todayInNairobi,
  whatsappLink,
} from '@chachas/shared';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, ApiError } from '../lib/api';
import { useCatalogue } from '../lib/queries';
import { useSeo } from '../lib/seo';

interface Values {
  occasion: string;
  tiers: number;
  flavour: string;
  colour: string;
  inscription: string;
  neededOn: string;
  phone: string;
  name: string;
}

const EMPTY: Values = {
  occasion: '',
  tiers: 1,
  flavour: '',
  colour: 'Blush',
  inscription: '',
  neededOn: '',
  phone: '',
  name: '',
};
const schema = createQuoteRequestSchema();

export function CreatePage() {
  useSeo(
    `Create your cake | ${SITE.name}`,
    `Design your cake step by step or upload a picture of one you love, and ${SITE.name} will reply with a personal quotation. No charge until you approve.`,
  );
  const { data } = useCatalogue();
  const [params] = useSearchParams();
  const [values, setValues] = useState<Values>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  const prefilled = useRef(false);

  const inspired = data?.cakes.find((c) => c.slug === params.get('cake'));
  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  // Pre-select what the customer was looking at (cake page -> "Request this cake").
  useEffect(() => {
    if (!data || prefilled.current) return;
    prefilled.current = true;
    const wanted = data.flavours.find((f) => f.slug === params.get('flavour'));
    setValues((v) => ({
      ...v,
      flavour: wanted?.slug ?? data.flavours[0]?.slug ?? '',
      occasion: inspired
        ? (OCCASION_BY_COLLECTION[inspired.categorySlug] ?? v.occasion)
        : v.occasion,
    }));
  }, [data, params, inspired]);

  const previews = useMemo(
    () => files.map((f) => ({ file: f, url: URL.createObjectURL(f) })),
    [files],
  );
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    let problem = '';
    const accepted = [...list].filter((f) => {
      const ok =
        (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(f.type) && f.size <= MAX_IMAGE_BYTES;
      if (!ok) problem = 'Only JPG, PNG or WebP pictures up to 5 MB are accepted.';
      return ok;
    });
    const next = [...files, ...accepted];
    if (next.length > MAX_QUOTE_IMAGES)
      problem = `Please choose up to ${MAX_QUOTE_IMAGES} pictures.`;
    setFiles(next.slice(0, MAX_QUOTE_IMAGES));
    setErrors((e) => ({ ...e, images: problem }));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');
    const parsed = schema.safeParse({ ...values, cake: inspired?.slug });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[issue.path.join('.')] ??= issue.message;
      setErrors(next);
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setErrors({});

    const body = new FormData();
    for (const [k, v] of Object.entries({ ...values, cake: inspired?.slug ?? '' }))
      body.append(k, String(v));
    body.append('website', String(new FormData(e.currentTarget).get('website') ?? '')); // honeypot
    files.forEach((f) => body.append('images', f));

    setBusy(true);
    try {
      const res = await api.submitQuote(body);
      setReference(res.reference);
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

  if (reference) {
    return (
      <main>
        <section>
          <div className="wrap" style={{ maxWidth: 560 }}>
            <div className="done" role="status">
              <span className="eye">Request sent</span>
              <h1 className="vt">Thank you!</h1>
              <p>
                {SITE.name} will review your idea and reply with a personal price. Your reference is
              </p>
              <p className="ref">{reference}</p>
              <p>
                No charge until you approve. Want a faster reply? Message us and quote your
                reference.
              </p>
              <div className="cta2" style={{ justifyContent: 'center' }}>
                <a
                  className="btn r"
                  href={whatsappLink(`Hello ${SITE.name}, I just sent cake request ${reference}.`)}
                  target="_blank"
                  rel="noopener"
                >
                  Message on WhatsApp
                </a>
                <Link className="btn o" to="/">
                  Back to the cakes
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const summary = `Your idea so far: ${values.tiers} tier${values.tiers > 1 ? 's' : ''}, ${
    data?.flavours.find((f) => f.slug === values.flavour)?.name ?? '…'
  }, ${values.colour}.`;
  const field = (name: string) => ({
    'aria-invalid': errors[name] ? (true as const) : undefined,
    'aria-describedby': errors[name] ? `e-${name}` : undefined,
  });
  const fieldError = (name: string) =>
    errors[name] && (
      <p className="err" id={`e-${name}`}>
        {errors[name]}
      </p>
    );

  return (
    <main>
      <section id="studio">
        <div className="wrap split">
          <div className="pt">
            <span className="eye">Create your cake</span>
            <h1 style={{ fontSize: 'clamp(1.8rem,4.6vw,2.7rem)' }}>
              Dream it. Sketch it. <em>Send it.</em>
            </h1>
            <p>
              Choose the look you have in mind, or upload a picture of a cake you love. {SITE.name}{' '}
              will review it and send you a quotation.
            </p>
            <p className="sum">{summary}</p>
            {inspired && <p className="sum">Inspired by “{inspired.title}”.</p>}
          </div>

          <form onSubmit={submit} noValidate>
            <div className="fld">
              <label>
                Occasion
                <select
                  value={values.occasion}
                  onChange={(e) => set('occasion', e.target.value)}
                  {...field('occasion')}
                >
                  <option value="">Choose…</option>
                  {OCCASIONS.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              {fieldError('occasion')}
            </div>

            <div role="group" aria-labelledby="tiers-l" style={{ display: 'grid', gap: 5 }}>
              <span id="tiers-l" style={{ fontSize: '.78rem', fontWeight: 600 }}>
                Tiers
              </span>
              <div className="seg">
                {[1, 2, 3].map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={values.tiers === t}
                    onClick={() => set('tiers', t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="fld">
              <label>
                Flavour
                <select
                  value={values.flavour}
                  onChange={(e) => set('flavour', e.target.value)}
                  {...field('flavour')}
                >
                  {data?.flavours.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
              {fieldError('flavour')}
            </div>

            <div role="group" aria-labelledby="col-l" style={{ display: 'grid', gap: 5 }}>
              <span id="col-l" style={{ fontSize: '.78rem', fontWeight: 600 }}>
                Main colour
              </span>
              <div className="sw">
                {COLOURS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    style={{ background: c.hex }}
                    aria-label={c.name}
                    aria-pressed={values.colour === c.name}
                    onClick={() => set('colour', c.name)}
                  />
                ))}
              </div>
            </div>

            <div className="fld">
              <label>
                Inscription (optional)
                <input
                  maxLength={60}
                  placeholder="e.g. Happy Birthday Amina"
                  value={values.inscription}
                  onChange={(e) => set('inscription', e.target.value)}
                  {...field('inscription')}
                />
              </label>
              {fieldError('inscription')}
            </div>

            <div className="fld">
              <label>
                Or upload pictures of the cake you love
                <div className="up">
                  <input
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES.join(',')}
                    multiple
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <div className="th">
                    {previews.map((p, i) => (
                      <figure key={p.url}>
                        <img src={p.url} alt={`Picture you chose: ${p.file.name}`} />
                        <button
                          type="button"
                          aria-label={`Remove ${p.file.name}`}
                          onClick={() => setFiles(files.filter((_, j) => j !== i))}
                        >
                          ×
                        </button>
                      </figure>
                    ))}
                  </div>
                  <small>Up to 5 pictures, JPG, PNG or WebP, 5 MB each</small>
                </div>
              </label>
              {fieldError('images')}
            </div>

            <div className="fld">
              <label>
                Date needed
                <input
                  type="date"
                  min={todayInNairobi()}
                  value={values.neededOn}
                  onChange={(e) => set('neededOn', e.target.value)}
                  {...field('neededOn')}
                />
              </label>
              {fieldError('neededOn')}
            </div>
            <div className="fld">
              <label>
                Phone number
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="0712 345 678"
                  value={values.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  {...field('phone')}
                />
              </label>
              {fieldError('phone')}
            </div>
            <div className="fld">
              <label>
                Your name (optional)
                <input
                  autoComplete="name"
                  maxLength={80}
                  value={values.name}
                  onChange={(e) => set('name', e.target.value)}
                  {...field('name')}
                />
              </label>
              {fieldError('name')}
            </div>

            {/* Honeypot: invisible to people, tempting to bots. */}
            <div className="hp" aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <p className="consent">
              We use these details only to reply to your request. See our{' '}
              <Link to="/privacy">privacy notice</Link>.
            </p>
            <button className="btn r" type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send my request'}
            </button>
            <p className="msg" role="status">
              {formError}
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}
