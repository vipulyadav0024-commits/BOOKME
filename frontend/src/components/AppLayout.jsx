import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Banknote,
  CalendarCheck2,
  CalendarClock,
  ChevronsUpDown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { cn, initials } from '../lib/format';

const NAV = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/bookings', label: 'Bookings', icon: CalendarCheck2 },
  { to: '/app/services', label: 'Services', icon: Sparkles },
  { to: '/app/availability', label: 'Availability', icon: CalendarClock },
  { to: '/app/payments', label: 'Payments', icon: Banknote },
  { to: '/app/profile', label: 'Brand & profile', icon: Palette },
];

function NavItems({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition',
              isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            )
          }
        >
          <Icon size={19} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function ProfileChip({ user, onLogout }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-sm font-bold text-white">
          {initials(user?.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{user?.name}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
        </div>
      </div>
      <button onClick={onLogout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2 text-[13px] font-semibold text-rose-600 hover:bg-rose-50">
        <LogOut size={15} /> Log out
      </button>
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const publicLink = user?.slug ? `/book/${user.slug}` : null;

  return (
    <div className="min-h-screen bg-canvas lg:pl-72">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col gap-6 border-r border-slate-200/80 bg-white/80 p-5 backdrop-blur lg:flex">
        <Logo to="/app" className="px-2 pt-1" />
        <div className="flex-1 overflow-y-auto">
          <p className="mb-2 px-3.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Workspace</p>
          <NavItems />
        </div>
        {publicLink && (
          <a
            href={publicLink}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center justify-between rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 p-4 text-white shadow-pop"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-200">Your booking page</p>
              <p className="mt-0.5 truncate text-sm font-bold">/book/{user.slug}</p>
            </div>
            <ExternalLink size={18} className="shrink-0 opacity-80 transition group-hover:translate-x-0.5" />
          </a>
        )}
        <ProfileChip user={user} onLogout={handleLogout} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur lg:hidden">
        <Logo to="/app" />
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-xl p-2 text-slate-600 hover:bg-slate-100">
          <Menu size={22} />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs animate-fade-up flex-col gap-6 bg-white p-5">
            <div className="flex items-center justify-between">
              <Logo to="/app" />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavItems onNavigate={() => setOpen(false)} />
              {publicLink && (
                <a href={publicLink} target="_blank" rel="noreferrer" className="mt-5 flex items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-3 text-sm font-semibold text-brand-700">
                  <ChevronsUpDown size={16} className="rotate-90" /> Open booking page
                </a>
              )}
            </div>
            <ProfileChip user={user} onLogout={handleLogout} />
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-10 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}
