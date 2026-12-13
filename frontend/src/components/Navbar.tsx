import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function linkClass(isActive: boolean): string {
  return `rounded-full px-3 py-1.5 text-sm font-semibold ${
    isActive ? 'bg-[#1e4d3a] text-[#f8f3ea]' : 'text-[#1f1a14] hover:bg-white'
  }`;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="border-b border-[#e4dccf] bg-[#fbf7f1]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <NavLink to="/" className="font-serif text-2xl text-[#1f1a14]">
          EventBook
        </NavLink>
        <nav className="flex flex-wrap items-center gap-2" aria-label="Primary">
          {user ? (
            <>
              <NavLink to="/" end className={({ isActive }) => linkClass(isActive)}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={({ isActive }) => linkClass(isActive)}>
                My bookings
              </NavLink>
              {user.role === 'ADMIN' && (
                <NavLink to="/admin" className={({ isActive }) => linkClass(isActive)}>
                  Admin
                </NavLink>
              )}
              <span className="px-2 text-sm text-stone-600">{user.name}</span>
              <button
                type="button"
                className="rounded-full px-3 py-1.5 text-sm font-semibold text-[#8d2f2f] hover:bg-white"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => linkClass(isActive)}>
                Sign in
              </NavLink>
              <NavLink to="/register" className={({ isActive }) => linkClass(isActive)}>
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
