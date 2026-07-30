import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, User as UserIcon, Calendar, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
  }, [user]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold text-white">Profile</h1>
      <p className="mt-1 text-sm text-slate-500">Manage your analyst account.</p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-6 grid gap-6 md:grid-cols-3"
      >
        <div className="rounded-2xl border border-ink-500/60 bg-ink-700/60 p-6 text-center shadow-card">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-2xl font-bold text-ink-900">
            {(name || 'A').charAt(0).toUpperCase()}
          </div>
          <h3 className="mt-4 text-lg font-semibold text-white">{name || 'Analyst'}</h3>
          <p className="text-sm text-slate-500">{email}</p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ok-500/10 px-3 py-1 text-xs text-ok-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Active
          </div>
        </div>

        <div className="rounded-2xl border border-ink-500/60 bg-ink-700/60 p-6 shadow-card md:col-span-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Account details</h3>
          <div className="mt-4 space-y-4">
            <Row icon={UserIcon} label="Full name" value={name} />
            <Row icon={Mail} label="Email" value={email} />
            <Row
              icon={Calendar}
              label="Member since"
              value={user ? new Date(user.created_at).toLocaleDateString() : '—'}
            />
          </div>

          <h3 className="mt-8 text-sm font-semibold uppercase tracking-wider text-slate-400">Update profile</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs text-slate-400">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-ink-500/60 bg-ink-600/50 px-3.5 py-2.5 text-sm text-white focus:border-brand-500/60 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-slate-400">Email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-ink-500/60 bg-ink-600/50 px-3.5 py-2.5 text-sm text-white focus:border-brand-500/60 focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-5 flex gap-3">
            <button
              onClick={() => setSaved(true)}
              className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-ink-900 hover:bg-brand-400"
            >
              Save changes
            </button>
            <button className="inline-flex items-center gap-2 rounded-xl border border-ink-500/60 bg-ink-600/50 px-5 py-2.5 text-sm text-slate-200 hover:bg-ink-500/60">
              <KeyRound className="h-4 w-4" /> Change password
            </button>
            {saved && <span className="self-center text-sm text-ok-400">Saved.</span>}
          </div>
        </div>
      </motion.div>

      <div className="mt-6 flex justify-end">
        <button
          onClick={logout}
          className="rounded-xl border border-danger-500/30 bg-danger-500/10 px-5 py-2.5 text-sm font-medium text-danger-400 hover:bg-danger-500/20"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-ink-600/40 px-4 py-3">
      <Icon className="h-4 w-4 text-brand-400" />
      <div>
        <div className="text-xs text-slate-500">{label}</div>
        <div className="text-sm text-slate-200">{value}</div>
      </div>
    </div>
  );
}
