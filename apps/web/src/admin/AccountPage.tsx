import { passwordChangeSchema } from '@chachas/shared';
import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';

export function AccountPage() {
  const { data } = useQuery({ queryKey: ['admin', 'session'], queryFn: api.admin.session });
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setDone(false);
    const parsed = passwordChangeSchema.safeParse({ currentPassword: current, newPassword: next });
    if (!parsed.success) {
      const out: Record<string, string> = {};
      for (const i of parsed.error.issues) out[i.path.join('.')] ??= i.message;
      return setErrors(out);
    }
    setErrors({});
    setBusy(true);
    try {
      await api.admin.changePassword(current, next);
      setCurrent('');
      setNext('');
      setDone(true);
    } catch (err) {
      setErrors(
        err instanceof ApiError
          ? {
              ...err.errors,
              ...(Object.keys(err.errors).length ? {} : { currentPassword: err.message }),
            }
          : { currentPassword: 'Could not change the password.' },
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Account</h1>
      <p>
        Signed in as <strong>{data?.user?.email}</strong>.
      </p>
      <form className="panel" style={{ maxWidth: 480 }} onSubmit={submit} noValidate>
        <h3>Change your password</h3>
        <div className="fld">
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              aria-invalid={errors.currentPassword ? true : undefined}
            />
          </label>
          {errors.currentPassword && <p className="err">{errors.currentPassword}</p>}
        </div>
        <div className="fld">
          <label>
            New password (12 or more characters)
            <input
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              aria-invalid={errors.newPassword ? true : undefined}
            />
          </label>
          {errors.newPassword && <p className="err">{errors.newPassword}</p>}
        </div>
        <p className="actions">
          <button className="btn r" disabled={busy}>
            {busy ? 'Saving…' : 'Change password'}
          </button>
          {done && (
            <span className="msg" role="status">
              Password changed. Any other signed-in device has been signed out.
            </span>
          )}
        </p>
      </form>
    </>
  );
}
