import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ScrollText,
  Map as MapIcon,
  ShieldBan,
  Settings as SettingsIcon,
  LogOut,
  Bell,
  Menu,
  X,
  Activity,
  UserCircle,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';
import { fetchAttacks } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import type { AttackLog } from '@/types';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/attacks', label: 'Attack Logs', icon: ScrollText },
  { to: '/map', label: 'Attack Map', icon: MapIcon },
  { to: '/blocked', label: 'Blocked IPs', icon: ShieldBan },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [feed, setFeed] = useState<AttackLog[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [lastId, setLastId] = useState<number | null>(null);

  // Load initial feed + poll for new attacks every 5s
  useEffect(() => {
    fetchAttacks().then((rows) => {
      setFeed(rows.slice(0, 12));
      setLastId(rows[0]?.id ?? null);
    });
    const t = setInterval(async () => {
      const rows = await fetchAttacks();
      if (rows.length > 0 && rows[0].id !== lastId) {
        setFeed(rows.slice(0, 12));
        setLastId(rows[0].id);
      }
    }, 5000);
    return () => clearInterval(t);
  }, [lastId]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-ink-800 text-slate-200">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-ink-500/60 bg-ink-700/80 backdrop-blur-xl transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo />
          <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 px-3 py-4">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-brand-500/10 text-brand-300 ring-1 ring-brand-500/30'
                    : 'text-slate-400 hover:bg-ink-600/60 hover:text-slate-200'
                }`
              }
            >
              <item.icon className="h-4.5 w-4.5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 border-t border-ink-500/60 p-3">
          <button
            onClick={() => navigate('/profile')}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-ink-600/60"
          >
            <UserCircle className="h-5 w-5 text-brand-400" />
            <div className="text-left leading-tight">
              <div className="truncate text-sm font-medium text-white">{user?.name ?? 'Analyst'}</div>
              <div className="truncate text-xs text-slate-500">{user?.email}</div>
            </div>
          </button>
          <button
            onClick={handleLogout}
            className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-danger-400 hover:bg-danger-500/10"
          >
            <LogOut className="h-5 w-5" />
            Sign out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-ink-500/60 bg-ink-800/80 px-4 backdrop-blur-xl lg:px-8">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5 text-slate-300" />
          </button>
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Activity className="h-4 w-4 text-ok-400" />
            <span className="hidden sm:inline">Live honeypot monitoring</span>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-ok-500" />
            </span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative grid h-9 w-9 place-items-center rounded-lg border border-ink-500/60 bg-ink-700/60 text-slate-300 hover:text-white"
              >
                <Bell className="h-4.5 w-4.5" />
                {feed.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger-500 px-1 text-[10px] font-bold text-white">
                    {feed.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-12 z-30 w-80 rounded-xl border border-ink-500/60 bg-ink-700/95 shadow-card backdrop-blur-xl">
                  <div className="border-b border-ink-500/60 px-4 py-3 text-sm font-medium text-white">Recent attacks</div>
                  <div className="max-h-80 overflow-y-auto">
                    {feed.length === 0 && <div className="px-4 py-6 text-sm text-slate-500">No attacks yet.</div>}
                    {feed.map((a) => (
                      <div key={a.id} className="border-b border-ink-500/40 px-4 py-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-slate-200">{a.ip_address}</span>
                          <span className="text-slate-500">{timeAgo(a.created_at)}</span>
                        </div>
                        <div className="mt-0.5 text-slate-400">
                          {a.attack_type} · {a.country} · port {a.port}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
