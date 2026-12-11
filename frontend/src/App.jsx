import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AuthPage, { Logo } from './pages/AuthPage';
import EventsPage from './pages/EventsPage';
import MyBookingsPage from './pages/MyBookingsPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<RequireAuth />}>
        <Route element={<Shell />}>
          <Route index element={<EventsPage />} />
          <Route path="bookings" element={<MyBookingsPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="p-10 font-mono text-ink-soft">Checking your ticket…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function RequireAdmin() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}

function Shell() {
  const { user, isAdmin, signOut } = useAuth();
  const { pathname } = useLocation();
  const link = ({ isActive }) =>
    `rounded-full px-3.5 py-1.5 text-sm font-bold transition ${isActive ? 'bg-ink text-paper' : 'hover:bg-ink/10'}`;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <div className="flex flex-wrap items-center gap-1">
            <NavLink to="/" end className={link}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={link}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={link}>
                Box office
              </NavLink>
            )}
            <span className="mx-2 hidden h-6 w-px bg-ink/15 sm:block" />
            <span className="hidden text-sm text-ink-soft sm:inline">{user.name}</span>
            <button type="button" onClick={signOut} className="rounded-full px-3 py-1.5 text-sm font-bold text-stamp hover:bg-stamp/10">
              Sign out
            </button>
          </div>
        </nav>
      </header>
      {/* Re-keyed on navigation so each page fades in. */}
      <main key={pathname} className="fade-up mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
