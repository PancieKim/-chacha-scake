import './admin.css';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router';
import { api, ApiError } from '../lib/api';
import { useSeo } from '../lib/seo';
import { AccountPage } from './AccountPage';
import { CakeEditPage, CakesPage } from './CakesPages';
import { CollectionsPage } from './CollectionsPage';
import { FlavoursPage } from './FlavoursPage';
import { QuoteDetailPage, QuotesPage } from './QuotesPages';
import { ReviewsAdminPage } from './ReviewsAdminPage';
import { SubscribersPage } from './SubscribersPage';

export default function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<AdminLayout />}>
        <Route index element={<QuotesPage />} />
        <Route path="quotes/:id" element={<QuoteDetailPage />} />
        <Route path="cakes" element={<CakesPage />} />
        <Route path="cakes/new" element={<CakeEditPage />} />
        <Route path="cakes/:id" element={<CakeEditPage />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route path="reviews" element={<ReviewsAdminPage />} />
        <Route path="flavours" element={<FlavoursPage />} />
        <Route path="subscribers" element={<SubscribersPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}

function Count({ n }: { n: number | undefined }) {
  return n ? (
    <span className="badge" style={{ marginLeft: 6 }} aria-label={`${n} waiting`}>
      {n}
    </span>
  ) : null;
}

function AdminLayout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const session = useQuery({
    queryKey: ['admin', 'session'],
    queryFn: api.admin.session,
    retry: false,
  });
  const signedIn = !!session.data?.user;
  const summary = useQuery({
    queryKey: ['admin', 'summary'],
    queryFn: api.admin.summary,
    enabled: signedIn,
    refetchInterval: 60_000,
  });

  const logout = useMutation({
    mutationFn: api.admin.logout,
    onSuccess: () => {
      qc.clear();
      navigate('/admin/login');
    },
  });

  if (session.isPending) return <p style={{ padding: 24 }}>Loading…</p>;
  if (!signedIn) return <Navigate to="/admin/login" replace />;

  return (
    <div className="adm">
      <header>
        <div className="wrap bar">
          <strong style={{ fontFamily: 'Cormorant Garamond', fontSize: '1.3rem' }}>Admin</strong>
          <nav aria-label="Admin">
            <NavLink to="/admin" end>
              Requests
              <Count n={summary.data?.newQuotes} />
            </NavLink>
            <NavLink to="/admin/cakes">Cakes</NavLink>
            <NavLink to="/admin/collections">Collections</NavLink>
            <NavLink to="/admin/reviews">
              Reviews
              <Count n={summary.data?.pendingReviews} />
            </NavLink>
            <NavLink to="/admin/flavours">Flavours &amp; prices</NavLink>
            <NavLink to="/admin/subscribers">Subscribers</NavLink>
            <NavLink to="/admin/account">Account</NavLink>
          </nav>
          <Link to="/" className="btn s o">
            View site
          </Link>
          <button className="btn s" onClick={() => logout.mutate()}>
            Sign out
          </button>
        </div>
      </header>
      <main>
        <div className="wrap">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function LoginPage() {
  useSeo('Sign in | Admin');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await api.admin.login(email, password);
      qc.setQueryData(['admin', 'session'], { user });
      navigate('/admin');
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 429
          ? 'Too many attempts. Wait a minute and try again.'
          : err instanceof ApiError
            ? err.message
            : 'Could not sign in.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="adm">
      <form className="login panel" onSubmit={submit}>
        <h1>Sign in</h1>
        <label>
          Email
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <button className="btn" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="msg" role="alert">
          {error}
        </p>
      </form>
    </div>
  );
}
