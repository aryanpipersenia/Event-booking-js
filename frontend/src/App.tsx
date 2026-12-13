import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { useAuth } from './context/AuthContext';
import { AdminEventsPage } from './pages/AdminEventsPage';
import { EventsPage } from './pages/EventsPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReactNode } from 'react';

function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, token, isLoading } = useAuth();
  if (isLoading) return <p className="text-sm text-stone-600">Checking your session…</p>;
  if (!user || !token) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'ADMIN') {
    return (
      <p role="alert" className="rounded-2xl bg-[#fdecec] px-4 py-3 text-sm text-[#8d2f2f]">
        This page is limited to admin accounts.
      </p>
    );
  }
  return children;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();
  if (user && token) return <Navigate to="/" replace />;
  return children;
}

export function App() {
  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8">
        <Routes>
          <Route
            path="/login"
            element={
              <GuestOnly>
                <LoginPage />
              </GuestOnly>
            }
          />
          <Route
            path="/register"
            element={
              <GuestOnly>
                <RegisterPage />
              </GuestOnly>
            }
          />
          <Route
            path="/"
            element={
              <RequireAuth>
                <EventsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/bookings"
            element={
              <RequireAuth>
                <MyBookingsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth admin>
                <AdminEventsPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
