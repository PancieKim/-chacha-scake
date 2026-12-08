import { newsletterSchema } from '@chachas/shared';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../lib/api';

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = newsletterSchema.safeParse({ email });
    if (!parsed.success) return setMsg(parsed.error.issues[0]!.message);
    setBusy(true);
    try {
      await api.subscribe(parsed.data.email);
      setEmail('');
      setMsg('You are on the list. Sweet!');
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Could not subscribe. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} noValidate style={{ gridTemplateColumns: '1fr auto', gap: 8 }}>
        <input
          type="email"
          placeholder="Your email"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
        <button className="btn" type="submit" disabled={busy}>
          Subscribe
        </button>
      </form>
      <p className="consent">
        We will only email you about cakes and offers. Ask us to remove you at any time. See our{' '}
        <Link to="/privacy">privacy notice</Link>.
      </p>
      <p className="msg" role="status">
        {msg}
      </p>
    </>
  );
}
