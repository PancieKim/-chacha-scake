import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteLayout } from './components/SiteLayout';
import { CakePage } from './pages/CakePage';
import { CollectionPage } from './pages/CollectionPage';
import { CreatePage } from './pages/CreatePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ReviewsPage } from './pages/ReviewsPage';

// The admin area is a separate chunk, so shoppers never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'));

export function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="collections/:slug" element={<CollectionPage />} />
          <Route path="cakes/:slug" element={<CakePage />} />
          <Route path="create" element={<CreatePage />} />
          <Route path="reviews" element={<ReviewsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route
          path="admin/*"
          element={
            <Suspense fallback={<p style={{ padding: 24 }}>Loading…</p>}>
              <AdminApp />
            </Suspense>
          }
        />
      </Routes>
    </ErrorBoundary>
  );
}
